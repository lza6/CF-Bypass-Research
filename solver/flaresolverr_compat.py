"""FlareSolverr `/v1` 服务端兼容层（B-P1-1）。

为什么有这一层：
  · 主项目对外是 `/solve` JSON + YesCaptcha 兼容层；FlareSolverr 协议是采集/下载
    生态（Prowlarr 等）的事实标准，兼容后现有客户端零改动接入。
  · 只做「协议适配 + 一次性回放」：求解走既有 router/solver（SSRF 守卫、缓存、
    令牌桶、审计等治理全部复用），本模块不碰求解本身。

契约来源：GoAndBypassCloudflare `flareresolverr.go`（MIT，只借协议文案表，不搬代码）。
  · 成功信封：{"status":"ok","message":…,"version":…,"session":…,"solution":{…},
              "startTimestamp":…,"endTimestamp":…}
  · 错误信封：HTTP 500，{"status":"error","message":"Error: …",…}（客户端只看信封，
    不看 HTTP 码 —— 所以业务错误一律 500）
  · 命令：sessions.create / sessions.list / sessions.destroy / request.get / request.post
    （request.post 必需 postData：回放按 application/x-www-form-urlencoded 原样发出）
  · 会话语义对齐 FlareSolverr 上游：`request.get` 带不存在的 session 会**隐式新建**
    （`solver/backends.py` 对上游 `SESSIONS_STORAGE.get` 的行为有注释佐证）；
    `sessions.destroy` 不存在 → `The session doesn't exist.`

与参考实现刻意不同的点（参考自己的 3 个缺陷，不照抄）：
  · 会话表一把锁（get 与 update 不分离加锁 → 同 session 并发不丢 cookie）
  · 会话表随 Solver 初始化即建好（没有 nil-lazy-init 的竞态）
  · `session_ttl_minutes` 读取时过期（对齐上游读时 TTL 语义）

纯 stdlib、零依赖。
"""

from __future__ import annotations

import threading
import time
import uuid
from urllib.parse import quote, urlsplit

# ── 命令字（与 FlareSolverr /v1 的 cmd 字段一致）────────────────────
CMD_SESSIONS_CREATE = "sessions.create"
CMD_SESSIONS_LIST = "sessions.list"
CMD_SESSIONS_DESTROY = "sessions.destroy"
CMD_REQUEST_GET = "request.get"
CMD_REQUEST_POST = "request.post"

#: FlareSolverr 的 maxTimeout 默认值（毫秒）。上游默认 60000。
DEFAULT_MAX_TIMEOUT_MS = 60_000

#: 一次性回放（solution.response）的读取上限（字节）。超出部分截断。
#: 不是缓存——回放只是一次请求路径上的转发（项目规格「不存页面内容」的边界内）。
MAX_REPLAY_BYTES = 5 * 1024 * 1024

#: 信封里的 version 字段（客户端只把它当字符串回显/记录，不参与逻辑）。
FLARE_VERSION = "cf-bypass-research"

#: 会话表条目上限（纯内存 dict；失控客户端刷 sessions.create 不至于把进程内存打爆）。
MAX_SESSIONS = 512


class FlareError(Exception):
    """兼容层业务错误 → HTTP 500 + status:"error" 信封（message 自动加 `Error: ` 前缀）。"""


def envelope_ok(message: str, *, start_ms: int, session: str = "",
                solution: dict | None = None) -> dict:
    """成功信封（字段集与 FlareSolverr 对齐）。"""
    out = {
        "status": "ok",
        "message": message,
        "startTimestamp": start_ms,
        "endTimestamp": int(time.time() * 1000),
        "version": FLARE_VERSION,
    }
    if session:
        out["session"] = session
    if solution is not None:
        out["solution"] = solution
    return out


def envelope_error(message: str, *, start_ms: int) -> dict:
    """错误信封：message 统一 `Error: ` 前缀（FlareSolverr 客户端的识别约定）。"""
    return {
        "status": "error",
        "message": message if message.startswith("Error:") else "Error: " + message,
        "startTimestamp": start_ms,
        "endTimestamp": int(time.time() * 1000),
        "version": FLARE_VERSION,
    }


def proxy_to_str(proxy) -> str:
    """FlareSolverr 的 proxy 入参（str 或 {"url","username","password"}）→ URL 字符串。

    凭据按 RFC 3986 percent-encode：用户名/密码里的 @ : / # 不会打断 authority。
    """
    if not proxy:
        return ""
    if isinstance(proxy, str):
        return proxy.strip()
    if isinstance(proxy, dict):
        url = str(proxy.get("url") or "").strip()
        if not url:
            return ""
        user = str(proxy.get("username") or "")
        pwd = str(proxy.get("password") or "")
        # 只在 authority 段（netloc）查是否已有 userinfo：@ 出现在查询串/路径里不算
        try:
            has_userinfo = "@" in urlsplit(url).netloc
        except ValueError:
            has_userinfo = True
        if user and "://" in url and not has_userinfo:
            scheme, _, rest = url.partition("://")
            return f"{scheme}://{quote(user, safe='')}:{quote(pwd, safe='')}@{rest}"
        return url
    return ""


def timeout_seconds(payload: dict, default: float) -> float:
    """`maxTimeout`（毫秒）→ 秒；缺省/非法 → default（仍会经 clamp_timeout 夹取）。"""
    raw = payload.get("maxTimeout")
    if raw is None:
        return default
    try:
        ms = float(raw)
    except (TypeError, ValueError):
        return default
    if ms <= 0:
        return default
    return ms / 1000.0


def _cookie_path_matches(req_path: str, cookie_path: str) -> bool:
    """RFC 6265 §5.1.4 path-match：cookie path 是请求路径的段前缀。"""
    if not cookie_path.startswith("/"):
        return False
    if req_path == cookie_path:
        return True
    if not req_path.startswith(cookie_path):
        return False
    return cookie_path.endswith("/") or req_path[len(cookie_path)] == "/"


def bind_cookie_domains(cookie_list, host: str) -> list[dict]:
    """把没有 domain 的 cookie 绑定到本次目标 host（host-only）：只回发给该 host，连子域也不发。"""
    host = (host or "").lower()
    out = []
    for c in cookie_list or []:
        if isinstance(c, dict) and not c.get("domain"):
            c = {**c, "domain": host, "host_only": True}
        out.append(c)
    return out


def cookie_header_for(cookie_list, host: str, *, include_domainless: bool = False,
                      scheme: str = "", path: str = "") -> str:
    """结构化 cookie_list 按域过滤成 Cookie 请求头（gocfsolve `CookieHeaderFor` 的等价物）。

    `include_domainless`：没有 domain 的 cookie 按 host-only 处理——默认**不发**（只认
    明确归属该 host 的 cookie）；只在「同一 host 的首跳」这类确知归属的调用点显式传 True。
    `scheme` / `path`：给了就按 RFC 6265 作用域过滤——`secure` cookie 只走 https，
    `path` 不匹配的 cookie 不发（cookie path 是请求路径的段前缀）。
    已过期的 cookie（`expires` 为正 epoch 秒且 < 现在）不发；`expires == -1` 是会话 cookie，照发。
    """
    host = (host or "").lower().rstrip(".")
    now = time.time()
    out = []
    for c in cookie_list or []:
        if not isinstance(c, dict):
            continue
        name = c.get("name") or ""
        if not name:
            continue
        dom = str(c.get("domain") or "").lstrip(".").lower()
        if dom:
            if c.get("host_only"):
                # host-only cookie（无 Domain 属性 / 被绑定）：只回发给该 host，不发子域
                if host != dom:
                    continue
            elif host and not (host == dom or host.endswith("." + dom)):
                continue
        elif not include_domainless:
            continue
        if scheme and scheme.lower() != "https" and c.get("secure"):
            continue
        if path and not _cookie_path_matches(path, str(c.get("path") or "/")):
            continue
        expires = c.get("expires")
        if isinstance(expires, (int, float)) and not isinstance(expires, bool) \
                and 0 < expires < now:
            continue
        out.append(f"{name}={c.get('value', '')}")
    return "; ".join(out)


def solution_cookies(cookie_list) -> list[dict]:
    """结构化 cookie_list → FlareSolverr `solution.cookies` 的 camelCase 形状。"""
    out = []
    for c in cookie_list or []:
        if not isinstance(c, dict):
            continue
        out.append(
            {
                "name": c.get("name", ""),
                "value": c.get("value", ""),
                "domain": c.get("domain", ""),
                "path": c.get("path", "/"),
                "expires": c.get("expires", -1),
                "httpOnly": bool(c.get("http_only", False)),
                "secure": bool(c.get("secure", False)),
                "sameSite": c.get("same_site", ""),
            }
        )
    return out


def _cookie_key(c: dict) -> tuple:
    """cookie 身份键：(name, 规范域, path)。

    域去前导点并小写 —— 求解来的 cookie_list 可能带 ".x.com"，Set-Cookie 解析出的
    不带：两者是同一 canonical domain（RFC 6265 §5.3 step 11 的替换/删除就是按
    (name, canonical domain, path) 精确匹配；delete 不带 Domain/Path 时按 host 与
    default-path 规范化，与存储条目同一把尺）。
    """
    dom = str(c.get("domain") or "").lstrip(".").lower()
    return (c.get("name", ""), dom, c.get("path") or "/")


def merge_cookie_lists(base, extra) -> list[dict]:
    """合并两组 cookie_list：同 (name, 规范域, path) 覆盖，其余保留。

    带 `delete` 标记的条目（Set-Cookie 的 Max-Age<=0 / 过期 Expires）不加入结果，
    而是移除同键的旧条目（RFC 6265 §5.3 删除语义）。
    """
    merged: dict[tuple, dict] = {}
    for c in list(base or []) + list(extra or []):
        if not isinstance(c, dict):
            continue
        key = _cookie_key(c)
        if c.get("delete"):
            merged.pop(key, None)
        else:
            merged[key] = c
    return list(merged.values())


def _default_cookie_path(request_path: str) -> str:
    """RFC 6265 §5.1.4 default-path：请求路径去掉最后一段。"""
    if not request_path or not request_path.startswith("/"):
        return "/"
    cut = request_path.rfind("/")
    if cut <= 0:
        return "/"
    return request_path[:cut] or "/"


def cookies_from_set_cookie(set_cookie_headers, host: str, request_path: str = "/") -> list[dict]:
    """回放响应的 Set-Cookie 头 → cookie_list 形状（会话与 `solution.cookies` 用）。

    FlareSolverr 的浏览器会话会把响应下发的 cookie 留在会话里（登录流靠它走下一步）。
    没有 Domain 的按 host-only 处理（domain 记为响应 host）；Max-Age 优先、其次
    Expires（HTTP-date）换算 epoch 秒，-1 = 会话 cookie；解析不了的条目跳过。
    `Max-Age<=0` 或过期 `Expires` 的条目带 `delete: True` 标记：`merge_cookie_lists`
    据此移除同 (name, domain, path) 的旧条目而不加入新条目（RFC 6265 §5.3 删除语义）。
    """
    from email.utils import parsedate_to_datetime
    from http.cookies import CookieError, SimpleCookie

    out: list[dict] = []
    host = (host or "").lower()
    now = time.time()
    for raw in set_cookie_headers or []:
        if not isinstance(raw, str):
            continue
        try:
            jar = SimpleCookie()
            jar.load(raw)
        except CookieError:
            continue
        for name, morsel in jar.items():
            expires = -1.0
            delete = False
            max_age = None
            ma_raw = morsel["max-age"]
            if ma_raw is not None and ma_raw != "":   # 判空不看 truthiness（0 也是合法值）
                try:
                    max_age = float(ma_raw)
                except (TypeError, ValueError):
                    max_age = None             # 非法 Max-Age 忽略，回落 Expires（RFC 6265 §5.2.2）
            if max_age is not None:
                expires = now + max_age
                delete = max_age <= 0
            elif morsel["expires"]:
                try:
                    expires = parsedate_to_datetime(morsel["expires"]).timestamp()
                    delete = expires <= now
                except (TypeError, ValueError, OverflowError, OSError):
                    expires = -1.0
            # Domain 必须 domain-match 响应 host（浏览器同规则）：不匹配/缺省 → host-only。
            dom = (morsel["domain"] or "").lstrip(".").lower()
            host_only = not dom or not host or not (host == dom or host.endswith("." + dom))
            entry = {
                "name": name,
                "value": morsel.value,
                "domain": host if host_only else dom,
                "host_only": host_only,
                "path": morsel["path"] or _default_cookie_path(request_path),
                "expires": expires,
                "http_only": bool(morsel["httponly"]),
                "secure": bool(morsel["secure"]),
                "same_site": morsel["samesite"] or "",
            }
            if delete:
                entry["delete"] = True
            out.append(entry)
    return out


class FlareSessionStore:
    """FlareSolverr 会话表：仅进程内内存（上游语义：重启即失）。

    一把锁保护全部读写：cookie 写入是合并（(name, domain, path) 相同才覆盖；同名不同
    path 是两枚 cookie，不能互相覆盖），同 session 的并发请求不会把对方的 cookie 冲掉（参考实现 get/updateCookies
    分离加锁导致丢更新）。过期（TTL）是读时判定：create/destroy/list/ensure
    都把过期条目当作不存在，并在锁内顺手清掉。
    容量上限 MAX_SESSIONS：满时淘汰**最久未用的空会话**（无 cookie/UA、无代理、无在途
    请求；简单 LRU：每次 create/ensure/update 刷新 last_used 序号）。带 proxy 的会话
    不淘汰（淘汰后同名再建会以 proxy="" 重建、静默改走直连）；已存凭证的会话不淘汰
    （等于静默登出）；无可淘汰仍报 `Too many sessions`。
    在途保护走「租约」：`ensure_created` 返回 (快照, created, token) 并在锁内把该实例
    的 active 计数 +1，结束配 `release(name, token)`；`update`/`release`/`discard_if_empty`
    都带可选 token —— 同名会话 destroy 后重建是新实例（新 token），旧请求的后续操作
    因 token 失配成为 no-op，不会误伤新实例。`ensure` 只读（不占租约）。
    """

    def __init__(self) -> None:
        self._lock = threading.Lock()
        self._sessions: dict[str, dict] = {}
        self._seq = 0                      # 单调递增的 LRU 时钟（不依赖墙上时间，无并列）
        self._tok = 0                      # 会话实例代号：同名 destroy 后重建 = 新 token

    def _purge_locked(self, now: float) -> None:
        # 在途（active>0）的会话不 purge：请求可能跑得比 TTL 长（maxTimeout 最长 120s，
        # ttl 可设 1 分钟），过期判定等它 release 之后再做 —— 与 _evict_lru_locked 同一不变量
        dead = [n for n, s in self._sessions.items()
                if s["expires_at"] and now > s["expires_at"] and not s.get("active", 0)]
        for n in dead:
            del self._sessions[n]

    def _touch_locked(self, s: dict) -> None:
        self._seq += 1
        s["last_used"] = self._seq

    def _new_session_locked(self, proxy: str, implicit: bool = False) -> dict:
        # implicit = request.get/ensure 隐式新建（对齐上游 SESSIONS_STORAGE.get），失败可回滚；
        # 显式 sessions.create 的会话不标 implicit（客户端建的空会话不因一次失败请求被删）
        self._tok += 1
        return {"proxy": proxy or "", "cookies": [], "user_agent": "", "expires_at": 0.0,
                "_token": self._tok, "_implicit": implicit}

    def _evict_lru_locked(self) -> bool:
        """淘汰最久未用的**空**会话（无 cookie/UA、无代理、无在途请求）；没有候选返回 False。

        带 proxy 的会话淘汰后同名再建会以 proxy="" 重建（静默改走直连）——不淘汰；
        在途（active>0）的会话淘汰会让那次请求的 update 落空——不淘汰；
        已存凭证的会话淘汰等于静默登出——不淘汰（无可淘汰时调用方报 Too many sessions）。
        """
        candidates = [(n, s) for n, s in self._sessions.items()
                      if not s.get("proxy") and not s.get("active", 0)
                      and not s.get("cookies") and not s.get("user_agent")]
        if not candidates:
            return False
        oldest = min(candidates, key=lambda kv: kv[1].get("last_used", 0))[0]
        del self._sessions[oldest]
        return True

    def create(self, name: str = "", proxy: str = "") -> tuple[str, bool]:
        """返回 (session_id, created)。同名已存在 → (名字, False)。空名 → 生成 uuid。

        满员时先淘汰最久未用的空会话（简单 LRU）；无可淘汰 → FlareError。
        """
        with self._lock:
            self._purge_locked(time.time())
            sid = (name or "").strip() or str(uuid.uuid4())
            if sid in self._sessions:
                return sid, False
            if len(self._sessions) >= MAX_SESSIONS and not self._evict_lru_locked():
                raise FlareError(f"Too many sessions (max {MAX_SESSIONS})")
            s = self._new_session_locked(proxy)
            self._touch_locked(s)
            self._sessions[sid] = s
            return sid, True

    def destroy(self, name: str) -> bool:
        """移除会话（含在途的：客户端明确要求删除）。在途请求后续的 update/release/
        discard 因实例 token 失配而成为 no-op，不会误伤同名重建的新会话。"""
        with self._lock:
            self._purge_locked(time.time())
            return self._sessions.pop(name, None) is not None

    def _same_instance_locked(self, name: str, token):
        """按 (name, token) 锁定会话实例：token 给了而当前实例不同（destroy→重建）→ None。"""
        s = self._sessions.get(name)
        if s is None:
            return None
        if token is not None and s.get("_token") != token:
            return None
        return s

    def discard_if_empty(self, name: str, token=None) -> bool:
        """只删除仍为空的**隐式新建**会话（失败回滚用），返回是否删除。

        token 给了就必须与当前会话实例一致（防 destroy→重建 后旧请求误删新实例）。
        显式 sessions.create 的会话不删；已有 cookie / UA、带 proxy（出口粘性）、
        有在途请求（并发 join 了同一实例）的会话也都不动。
        """
        with self._lock:
            s = self._same_instance_locked(name, token)
            if (s is None or not s.get("_implicit") or s.get("cookies") or s.get("user_agent")
                    or s.get("proxy") or s.get("active", 0) > 0):
                return False
            del self._sessions[name]
            return True

    def names(self) -> list[str]:
        """未过期的会话名（排序，稳定输出）。"""
        with self._lock:
            self._purge_locked(time.time())
            return sorted(self._sessions)

    def ensure(self, name: str, ttl_minutes: float = 0.0, proxy: str = "") -> dict:
        """取会话快照；不存在/已过期 → 隐式新建（对齐上游 `SESSIONS_STORAGE.get`）。

        只读语义：**不占在途租约**（没有租约就谈不上泄漏）。请求路径要「在途保护 +
        失败回滚」请用 ensure_created。`ttl_minutes > 0` 顺带刷新过期时间；`proxy` 只在
        新建时写入。满员时先淘汰空会话；无可淘汰 → FlareError。
        """
        snap, _created, _token = self._ensure_locked(name, ttl_minutes, proxy, lease=False)
        return snap

    def ensure_created(self, name: str, ttl_minutes: float = 0.0,
                       proxy: str = "") -> tuple[dict, bool, int]:
        """同 ensure，并在同一把锁内原子地给出 (快照, 是否本次新建, 会话实例 token)。

        租约计数 +1，结束必须配 release(name, token)。token 让 release/discard/update
        只作用于自己那个实例（destroy 后同名重建的新实例不会被旧请求的 finally 误伤）；
        隐式新建的会话带 `_implicit` 标记 —— 未拿到凭证就失败的请求用 discard_if_empty
        回滚它（显式 create 的、带 proxy 的、并发 join 的都不删）。
        """
        return self._ensure_locked(name, ttl_minutes, proxy, lease=True)

    def _ensure_locked(self, name: str, ttl_minutes: float, proxy: str,
                       lease: bool) -> tuple[dict, bool, int]:
        with self._lock:
            now = time.time()
            self._purge_locked(now)
            s = self._sessions.get(name)
            created = False
            if s is None:
                if len(self._sessions) >= MAX_SESSIONS and not self._evict_lru_locked():
                    raise FlareError(f"Too many sessions (max {MAX_SESSIONS})")
                s = self._new_session_locked(proxy, implicit=True)
                self._sessions[name] = s
                created = True
            self._touch_locked(s)
            if lease:
                s["active"] = s.get("active", 0) + 1
            if ttl_minutes and ttl_minutes > 0:
                s["expires_at"] = now + ttl_minutes * 60.0
            token = s["_token"]
            snap = dict(s)
            snap.pop("last_used", None)
            snap.pop("active", None)
            snap.pop("_token", None)
            snap.pop("_implicit", None)
            return snap, created, token

    def release(self, name: str, token=None) -> None:
        """与 ensure_created 配对：请求结束（成功或失败）后释放一次租约。

        token 失配（同名会话已被 destroy/重建）→ no-op；多 release 只会 clamp 到 0。
        """
        with self._lock:
            s = self._same_instance_locked(name, token)
            if s is not None:
                s["active"] = max(0, s.get("active", 0) - 1)

    def update(self, name: str, cookies, user_agent: str = "", token=None) -> None:
        """合并写回会话 cookie（(name, domain, path) 相同的覆盖，其余保留；与 ensure 同一把锁）。

        token 给了就必须与当前实例一致 —— destroy→同名重建后旧请求的写回落空、不污染新实例。
        """
        with self._lock:
            s = self._same_instance_locked(name, token)
            if s is None:
                return
            s["cookies"] = merge_cookie_lists(s.get("cookies"), cookies)
            if user_agent:
                s["user_agent"] = user_agent
            self._touch_locked(s)

    def clear(self) -> None:
        with self._lock:
            self._sessions.clear()
