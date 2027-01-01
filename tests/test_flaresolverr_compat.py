"""FlareSolverr `/v1` 兼容层测试（B-P1-1）。

三层：
  1. **纯函数**：会话表、信封、proxy 解析、超时换算、cookie 头、solution.cookies 形状；
  2. **HTTP 契约**：鉴权（Bearer / 独立 x-auth-token）、三个 sessions 命令、
     request.get（含一次性回放——同 UA 同 cookie 打到本地目标站）、错误信封文案；
  3. **治理复用**：SSRF 守卫生效（私网目标被拒）、请求后会话 cookie 落表。

回放的目标站是本地 `ThreadingHTTPServer`（离线、零外网）。`allow_private_hosts=True`
的夹具跳过 SSRF 守卫——专门另起一个严格夹具验证守卫本身。
"""

from __future__ import annotations

import http.server
import json
import sys
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "solver"))

import flaresolverr_compat as fsc  # noqa: E402
from flaresolverr_compat import FlareSessionStore  # noqa: E402
import service  # noqa: E402
from test_service import FakeBrowser, factory_returning, wait_until, UA  # noqa: E402,F401


# ─────────────────────────────────────── 1. 纯函数


def test_session_store_create_auto_name_and_duplicate():
    store = FlareSessionStore()
    sid, created = store.create("")
    assert sid and created, "空名应生成 uuid"
    again, created2 = store.create(sid)
    assert again == sid and created2 is False, "同名已存在 → 不新建"
    named, created3 = store.create("alpha")
    assert named == "alpha" and created3 is True
    assert store.names() == sorted([sid, "alpha"])
    store.clear()
    assert store.names() == []


def test_session_store_ensure_implicitly_creates_like_upstream():
    """request.get 带不存在的 session → 隐式新建（对齐 FlareSolverr SESSIONS_STORAGE.get）。"""
    store = FlareSessionStore()
    sess = store.ensure("ghost")
    assert sess["proxy"] == "" and sess["cookies"] == []
    assert store.names() == ["ghost"]


def test_session_store_ttl_expires_on_read():
    store = FlareSessionStore()
    store.create("ttl")
    _, _, tok = store.ensure_created("ttl", ttl_minutes=0.0001)   # 6ms 后过期（带租约）
    time.sleep(0.05)
    assert store.names() == ["ttl"], "在途（租约未 release）的会话不 purge —— TTL 等它收尾"
    store.release("ttl", token=tok)
    assert store.names() == [], "过期且空闲 → 读时清掉"
    sess = store.ensure("ttl")                 # 过期后再 ensure → 新会话（空）
    assert sess["cookies"] == []


def test_session_store_update_does_not_resurrect_dead_session():
    store = FlareSessionStore()
    store.update("nope", [{"name": "a"}])     # 不存在的会话 → 静默忽略
    assert store.names() == []


def test_session_store_update_merges_cookies():
    """连续两次写同一会话：不同 cookie 保留，同 (name, domain, path) 覆盖，不是整表替换。"""
    store = FlareSessionStore()
    store.create("m")
    store.update("m", [{"name": "a", "value": "1", "domain": "x.com"}])
    store.update("m", [{"name": "b", "value": "2", "domain": "x.com"},
                       {"name": "a", "value": "9", "domain": "x.com"}])
    got = {(c["name"], c["domain"]): c["value"] for c in store.ensure("m")["cookies"]}
    assert got == {("a", "x.com"): "9", ("b", "x.com"): "2"}
    # 同名不同 path 是两枚 cookie：合并键含 path，不许互相覆盖
    store.update("m", [{"name": "sid", "value": "root", "domain": "x.com", "path": "/"},
                       {"name": "sid", "value": "app", "domain": "x.com", "path": "/app"}])
    sids = {c.get("path", "/"): c["value"] for c in store.ensure("m")["cookies"]
            if c["name"] == "sid"}
    assert sids == {"/": "root", "/app": "app"}
    # Max-Age<=0 / 过期 Expires 的 Set-Cookie 是删除（RFC 6265 §5.3 step 11：同
    # (name, 规范域, path) 精确匹配）。先显式种一枚旧 b，再删。
    store.update("m", [{"name": "b", "value": "old", "domain": "x.com", "path": "/"}])
    tomb = fsc.cookies_from_set_cookie(["b=; Max-Age=0"], "x.com", "/")
    assert tomb and tomb[0].get("delete") is True, "Max-Age<=0 打 delete 标记"
    store.update("m", tomb)
    left = {(c["name"], c.get("path", "/")) for c in store.ensure("m")["cookies"]}
    assert ("b", "/") not in left, "Max-Age<=0 必须删掉旧 cookie（不只是不插入新条目）"
    assert any(c["name"] == "a" for c in store.ensure("m")["cookies"]), "其它 cookie 不受影响"
    assert fsc.merge_cookie_lists(
        [{"name": "a", "value": "1", "domain": "x.com"}],
        fsc.cookies_from_set_cookie(["a=; Expires=Wed, 21 Oct 2015 07:28:00 GMT"], "x.com", "/"),
    ) == [], "过期 Expires 的 Set-Cookie 同样是删除"
    # 规范域：求解来的 ".x.com"（带前导点）与 Set-Cookie 解析的 "x.com" 是同一 cookie
    assert fsc.merge_cookie_lists(
        [{"name": "cf_clearance", "value": "v", "domain": ".x.com", "path": "/"}],
        fsc.cookies_from_set_cookie(["cf_clearance=; Max-Age=0"], "x.com", "/"),
    ) == [], "delete 的规范域键必须能删掉带前导点的旧条目"
    # discard_if_empty / 租约：只删仍空的隐式新建会话（无在途请求、无 proxy、且是本实例）
    _, _, tok_f = store.ensure_created("fresh")
    store.release("fresh", token=tok_f)
    assert store.discard_if_empty("fresh") is True and "fresh" not in store.names()
    assert store.discard_if_empty("fresh") is False, "不存在的会话返回 False"
    store.create("explicit")                  # 显式 create 的空会话：失败请求不回滚它
    assert store.discard_if_empty("explicit") is False, "显式 create 的会话不可被回滚删除"
    assert "explicit" in store.names()
    store.destroy("explicit")
    _, _, tok_px = store.ensure_created("pxsess", proxy="http://px:1")
    store.release("pxsess", token=tok_px)
    assert store.discard_if_empty("pxsess") is False, "带 proxy 的隐式会话不删（出口粘性）"
    assert store.ensure("pxsess")["proxy"] == "http://px:1" and "_implicit" not in store.ensure("pxsess")
    store.destroy("pxsess")
    store.create("withcookie")                # 无在途但有 cookie → cookie 条件单独生效
    store.update("withcookie", [{"name": "c", "value": "1", "domain": "x.com"}])
    assert store.discard_if_empty("withcookie") is False, "已有 cookie（无在途）也不可被回滚删除"
    assert "withcookie" in store.names()
    _, _, tok1 = store.ensure_created("racer")
    _, _, tok2 = store.ensure_created("racer")   # 两个在途请求 join 同一空会话（同实例同 token）
    assert tok1 == tok2
    assert store.discard_if_empty("racer") is False, "有在途请求的空会话不可被回滚删"
    store.release("racer", token=tok1)
    assert store.discard_if_empty("racer") is False, "还剩一个在途请求"
    store.release("racer", token=tok2)
    assert store.discard_if_empty("racer", token=tok1) is True
    # 多余 release（会话已删）不污染后续同名新会话：旧 token 的操作在新实例上是 no-op
    store.release("racer", token=tok1)
    _, _, tok3 = store.ensure_created("racer")
    assert tok3 != tok1, "同名重建 = 新实例（新 token）"
    store.release("racer", token=tok1)        # 旧 token 的 release 不影响新实例
    assert store.discard_if_empty("racer", token=tok1) is False, "旧 token 不能删新实例"
    assert store.discard_if_empty("racer", token=tok3) is False, "新实例在途（旧 release 未清它的计数）"
    store.release("racer", token=tok3)
    assert store.discard_if_empty("racer", token=tok3) is True
    # destroy 后在途请求的 update/release 是 no-op（不写进同名重建的新会话）
    _, _, tok4 = store.ensure_created("dest")
    assert store.destroy("dest") is True
    _, _, tok5 = store.ensure_created("dest")     # 立即重建 = 新实例
    store.update("dest", [{"name": "x", "value": "1", "domain": "x.com"}], token=tok4)
    assert store.ensure("dest")["cookies"] == [], "旧实例的 update 不得写进新实例"
    store.release("dest", token=tok4)             # 旧 token release 不动新实例的 active
    assert store.discard_if_empty("dest", token=tok5) is False, "新实例仍在途"
    store.release("dest", token=tok5)
    assert store.discard_if_empty("dest", token=tok5) is True
    assert "m" in store.names()


def test_session_store_expired_reads_as_absent_everywhere():
    """TTL 过期后：create 视为新建（不再报 already exists），旧 proxy 不残留。"""
    store = FlareSessionStore()
    store.create("e", proxy="http://old:1")
    _, _, tok_e = store.ensure_created("e", ttl_minutes=0.0001)
    store.release("e", token=tok_e)            # 租约收尾（不在途）后 TTL 才能过期清理
    time.sleep(0.05)
    assert store.destroy("e") is False, "过期会话对 destroy 也不存在"
    store.create("e", proxy="http://new:1")
    sid, created = store.create("e")
    assert sid == "e" and created is False
    assert store.ensure("e")["proxy"] == "http://new:1"


def test_session_store_caps_session_count():
    store = FlareSessionStore()
    for i in range(fsc.MAX_SESSIONS):
        store.create(f"s{i}")
    # 满员后 create/ensure 淘汰最久未用会话（D-6 简单 LRU），不是报错
    store.ensure("s0")                       # 摸一下 s0（不占租约）→ 刷新 last_used
    sid, created = store.create("one-more")
    assert sid == "one-more" and created
    names = store.names()
    assert len(names) == fsc.MAX_SESSIONS, "容量上限保持"
    assert "s1" not in names and "s0" in names and "one-more" in names, \
        "淘汰最久未用（s1），刚 ensure 过的 s0 保留"
    assert store.ensure("implicit-new")["cookies"] == []
    assert "implicit-new" in store.names() and "s2" not in store.names(), \
        "隐式新建同样走 LRU 淘汰"
    assert store.ensure("s0")["cookies"] == [], "已存在的会话不受上限影响"
    assert "last_used" not in store.ensure("s0"), "LRU 序号是内部字段，不进快照"
    # 带 proxy 的会话不淘汰（淘汰后同名重建会以 proxy="" 重建、静默改走直连）
    pstore = FlareSessionStore()
    pstore.create("proxied", proxy="http://127.0.0.1:8888")
    for i in range(fsc.MAX_SESSIONS - 1):
        pstore.create(f"n{i}")
    pstore.create("overflow")                  # 满员 → 淘汰最久未用的无代理会话 n0
    assert "proxied" in pstore.names() and "n0" not in pstore.names()
    for name in [x for x in pstore.names() if x != "proxied"]:
        pstore.destroy(name)
    for i in range(fsc.MAX_SESSIONS - 1):
        pstore.create(f"pp{i}", proxy="http://127.0.0.1:8888")
    with pytest.raises(fsc.FlareError, match="Too many sessions"):
        pstore.create("proxied-2")
    with pytest.raises(fsc.FlareError, match="Too many sessions"):
        pstore.ensure("proxy-implicit")
    # 在途（ensure_created 未 release）的会话同样不淘汰：全是带 proxy/在途会话时回到 Too many sessions
    astore = FlareSessionStore()
    for i in range(fsc.MAX_SESSIONS):
        astore.ensure_created(f"a{i}")         # active=1，不 release
    with pytest.raises(fsc.FlareError, match="Too many sessions"):
        astore.create("another")
    for i in range(fsc.MAX_SESSIONS):
        astore.release(f"a{i}")
    assert astore.create("another")[1] is True, "释放后即可淘汰"
    # 已存凭证的会话不淘汰（淘汰=静默登出）；只有空会话可被 LRU 淘汰
    cstore = FlareSessionStore()
    cstore.create("cred")
    cstore.update("cred", [{"name": "cf_clearance", "value": "v", "domain": "x.com"}])
    for i in range(fsc.MAX_SESSIONS - 1):
        cstore.create(f"e{i}")
    cstore.create("evicts-empty")              # 满员 → 淘汰空会话 e0，cred 保留
    assert "cred" in cstore.names() and "e0" not in cstore.names()
    for name in [x for x in cstore.names() if x != "cred"]:
        cstore.destroy(name)
    for i in range(fsc.MAX_SESSIONS - 1):
        cstore.create(f"c{i}")
        cstore.update(f"c{i}", [{"name": "k", "value": "v", "domain": "x.com"}])
    with pytest.raises(fsc.FlareError, match="Too many sessions"):
        cstore.create("no-room")               # 全有凭证 → 无候选可淘汰


def test_session_store_ensure_proxy_only_on_create():
    """隐式新建的会话继承请求级 proxy；已存在的会话不被后来的请求 proxy 覆盖。"""
    store = FlareSessionStore()
    assert store.ensure("p", proxy="http://first:1")["proxy"] == "http://first:1"
    assert store.ensure("p", proxy="http://second:1")["proxy"] == "http://first:1"


def test_envelope_shapes():
    ok = fsc.envelope_ok("Challenge solved!", start_ms=1, session="s",
                         solution={"url": "u"})
    assert ok["status"] == "ok" and ok["message"] == "Challenge solved!"
    assert ok["session"] == "s" and ok["solution"] == {"url": "u"}
    assert ok["version"] == fsc.FLARE_VERSION and ok["startTimestamp"] == 1
    err = fsc.envelope_error("boom", start_ms=2)
    assert err["status"] == "error" and err["message"] == "Error: boom"
    assert fsc.envelope_error("Error: already", start_ms=2)["message"] == "Error: already"


def test_proxy_to_str_variants():
    assert fsc.proxy_to_str("") == ""
    assert fsc.proxy_to_str("http://h:1") == "http://h:1"
    assert fsc.proxy_to_str({"url": "http://h:1", "username": "u", "password": "p"}) == "http://u:p@h:1"
    assert fsc.proxy_to_str({"url": "http://u:p@h:1"}) == "http://u:p@h:1"
    assert fsc.proxy_to_str({"url": ""}) == ""
    assert fsc.proxy_to_str({"url": "http://h:1", "username": "a@corp", "password": "p@ss:w/1"}) \
        == "http://a%40corp:p%40ss%3Aw%2F1@h:1", "凭据必须 percent-encode，@ : / 不打断 authority"
    assert fsc.proxy_to_str({"url": "http://proxy:8080?x=a@b", "username": "u", "password": "p"}) \
        == "http://u:p@proxy:8080?x=a@b", "query 里的 @ 不是 userinfo，不许吞凭据"
    assert fsc.proxy_to_str({"url": "http://[bad", "username": "u", "password": "p"}) == "http://[bad", \
        "畸形 URL（urlsplit 抛错）不注入凭据"
    assert fsc.proxy_to_str(123) == ""


def test_timeout_seconds():
    assert fsc.timeout_seconds({"maxTimeout": 30000}, 45.0) == 30.0
    assert fsc.timeout_seconds({}, 45.0) == 45.0
    assert fsc.timeout_seconds({"maxTimeout": "bad"}, 45.0) == 45.0
    assert fsc.timeout_seconds({"maxTimeout": -1}, 45.0) == 45.0


def test_cookie_header_filters_by_domain():
    cookies = [
        {"name": "a", "value": "1", "domain": ".example.com"},
        {"name": "b", "value": "2", "domain": "other.com"},
        {"name": "c", "value": "3", "domain": ""},
    ]
    # host-only（无 domain）的 cookie 默认不发：不知道它属于哪个 host，宁可不带；
    # 只有确知归属的调用点（同 host 首跳）显式 include_domainless=True 才带
    assert fsc.cookie_header_for(cookies, "www.example.com") == "a=1"
    assert fsc.cookie_header_for(cookies, "example.com") == "a=1"
    assert fsc.cookie_header_for(cookies, "other.com") == "b=2"
    assert fsc.cookie_header_for(cookies, "other.com", include_domainless=True) == "b=2; c=3"
    assert fsc.cookie_header_for(cookies, "www.example.com", include_domainless=True) == "a=1; c=3"
    # 绑定 host 后（bind_cookie_domains）无 domain 的 cookie 变成该 host 的 domain cookie
    bound = fsc.bind_cookie_domains(cookies, "www.example.com")
    assert bound[2]["domain"] == "www.example.com"
    assert fsc.cookie_header_for(bound, "other.com") == "b=2", "绑定后不跨 host 外带"
    # host-only cookie 只回发同 host，不发子域（后缀匹配只对 domain cookie 生效）
    ho = [{"name": "h", "value": "1", "domain": "example.com", "host_only": True}]
    assert fsc.cookie_header_for(ho, "sub.example.com") == ""
    assert fsc.cookie_header_for(ho, "example.com") == "h=1"
    # scheme/path 作用域（RFC 6265）：secure 只走 https；cookie path 是请求路径的段前缀
    scoped = [
        {"name": "s", "value": "1", "domain": "example.com", "secure": True, "path": "/"},
        {"name": "p", "value": "2", "domain": "example.com", "path": "/app"},
    ]
    assert fsc.cookie_header_for(scoped, "example.com", scheme="http", path="/") == ""
    assert fsc.cookie_header_for(scoped, "example.com", scheme="https", path="/") == "s=1"
    assert fsc.cookie_header_for(scoped, "example.com", scheme="http", path="/app") == "p=2"
    assert fsc.cookie_header_for(scoped, "example.com", scheme="https", path="/app/x") == "s=1; p=2"
    assert fsc.cookie_header_for(scoped, "example.com", scheme="https", path="/application") == "s=1"
    # 非 dict / 空名条目跳过；cookie path 不以 / 开头（非法）→ 不发
    assert fsc.cookie_header_for(
        [None, {"name": "", "value": "x", "domain": "example.com"},
         {"name": "ok", "value": "1", "domain": "example.com"}], "example.com") == "ok=1"
    assert fsc.cookie_header_for(
        [{"name": "r", "value": "0", "domain": "example.com", "path": "relative"}],
        "example.com", scheme="https", path="/") == ""
    assert fsc.cookie_header_for(cookies, "www.example.com", include_domainless=False) == "a=1"
    # 过期 cookie 不发（expires 为正 epoch 秒且已过期）；-1 会话 cookie 与未过期的照发
    exp = [
        {"name": "old", "value": "1", "domain": "example.com", "expires": time.time() - 10},
        {"name": "live", "value": "2", "domain": "example.com", "expires": time.time() + 60},
        {"name": "sess", "value": "3", "domain": "example.com", "expires": -1},
    ]
    assert fsc.cookie_header_for(exp, "example.com") == "live=2; sess=3"


def test_solution_cookies_are_camelcase():
    out = fsc.solution_cookies([
        {"name": "cf_clearance", "value": "v", "domain": ".x.com", "path": "/",
         "expires": 123.0, "http_only": True, "secure": True, "same_site": "None"},
    ])
    assert out == [{
        "name": "cf_clearance", "value": "v", "domain": ".x.com", "path": "/",
        "expires": 123.0, "httpOnly": True, "secure": True, "sameSite": "None",
    }]
    assert fsc.solution_cookies([None]) == []
    # Set-Cookie 解析（回放响应）：Max-Age 优先、Expires HTTP-date、非法值归 -1、
    # 无 Path 走 default-path；非字符串与 CookieError 的畸形头整条跳过
    jar = fsc.cookies_from_set_cookie([
        "sid=abc; Path=/app; HttpOnly; Secure; SameSite=Lax",
        "a=1; Max-Age=60",
        "b=2; Expires=Wed, 21 Oct 2015 07:28:00 GMT",
        "c=3; Max-Age=oops; Expires=not-a-date",
        "d=4; $Foo=bar",
        None,
    ], "Example.COM", "/a/b/page")
    by = {c["name"]: c for c in jar}
    assert set(by) == {"sid", "a", "b", "c"}, "畸形头（CookieError/非字符串）跳过"
    assert by["sid"]["domain"] == "example.com" and by["sid"]["path"] == "/app"
    assert by["sid"]["http_only"] is True and by["sid"]["secure"] is True
    assert by["sid"]["same_site"] == "Lax"
    assert abs(by["a"]["expires"] - (time.time() + 60)) < 5, "Max-Age 换算 epoch 秒"
    assert by["a"]["path"] == "/a/b", "无 Path → RFC 6265 default-path（请求路径去末段）"
    assert by["b"]["expires"] == 1445412480.0, "Expires HTTP-date → epoch 秒"
    assert by["b"].get("delete") is True, "过期 Expires 的 Set-Cookie 是删除语义"
    assert "delete" not in by["a"] and "delete" not in by["sid"], "未过期的条目不带 delete 键"
    assert by["c"]["expires"] == -1, "Max-Age/Expires 都非法 → 会话 cookie"
    # 非法 Max-Age 忽略、回落 Expires（RFC 6265 §5.2.2）：过期 Expires → 删除语义
    fb = fsc.cookies_from_set_cookie(
        ["e=5; Max-Age=oops; Expires=Wed, 21 Oct 2015 07:28:00 GMT"], "x.com", "/")
    assert fb and fb[0].get("delete") is True, "Max-Age 解析失败必须回落 Expires"
    # 不匹配响应 host 的 Domain 被拒（浏览器同规则）→ 按 host-only；合法 Domain 保留为 domain cookie
    evil = fsc.cookies_from_set_cookie(["sid=evil; Domain=victim.com"], "attacker.example", "/")
    assert evil[0]["domain"] == "attacker.example" and evil[0]["host_only"] is True
    domd = fsc.cookies_from_set_cookie(["sid=ok; Domain=example.com"], "www.example.com", "/")
    assert domd[0]["domain"] == "example.com" and domd[0]["host_only"] is False


# ─────────────────────────────────────── 2. HTTP 契约（夹具）


# 测试客户端打 127.0.0.1：不等环境代理（HTTP_PROXY 在 CI 上可能没配 NO_PROXY=127.0.0.1）
_LOCAL_OPENER = urllib.request.build_opener(urllib.request.ProxyHandler({}))


def _post_v1(base: str, payload, *, token: str | None = None, x_auth: str | None = None):
    data = payload if isinstance(payload, bytes) else json.dumps(payload).encode()
    req = urllib.request.Request(f"{base}/v1", data=data, method="POST")
    req.add_header("Content-Type", "application/json")
    if token:
        req.add_header("Authorization", f"Bearer {token}")
    if x_auth:
        req.add_header("x-auth-token", x_auth)
    try:
        with _LOCAL_OPENER.open(req, timeout=10) as r:
            return r.status, json.loads(r.read().decode())
    except urllib.error.HTTPError as e:
        return e.code, json.loads(e.read().decode())


class _FakeRouter:
    """只实现 /v1 用到的 `solve(url, timeout, force, want, proxy)`：记下入参并返回固定结果。"""

    def __init__(self, result: dict):
        self.result = result
        self.calls: list[dict] = []

    def solve(self, url, timeout=None, force=False, want="", proxy=""):
        self.calls.append({"url": url, "timeout": timeout, "force": force,
                           "want": want, "proxy": proxy})
        return dict(self.result)


@pytest.fixture
def target_site():
    """本地目标站：模拟「过了盾之后的正常页面」。记下回放请求的 header。"""
    seen: list[dict] = []

    class _H(http.server.BaseHTTPRequestHandler):
        def do_GET(self):  # noqa: N802
            seen.append({k.lower(): v for k, v in self.headers.items()})
            if self.path == "/redirect-ftp":
                self.send_response(302)
                self.send_header("Location", "ftp://example.com/file")
                self.send_header("Content-Length", "0")
                self.end_headers()
                return
            if self.path.startswith("/redirect-to?"):
                dest = urllib.parse.parse_qs(self.path.split("?", 1)[1]).get("url", [""])[0]
                self.send_response(302)
                self.send_header("Location", dest)
                self.send_header("Content-Length", "0")
                self.end_headers()
                return
            if self.path.startswith("/redirect-with-cookie?"):
                # 3xx 响应上的 Set-Cookie：浏览器会带到下一跳
                dest = urllib.parse.parse_qs(self.path.split("?", 1)[1]).get("url", [""])[0]
                self.send_response(302)
                self.send_header("Location", dest)
                self.send_header("Set-Cookie", "hoplogin=yes; Path=/")
                self.send_header("Content-Length", "0")
                self.end_headers()
                return
            if self.path.startswith("/status-404"):
                body = b"<html>not found</html>"
                self.send_response(404)
                self.send_header("Content-Type", "text/html")
                self.send_header("Set-Cookie", "__cf_bm=fixture-bm; Path=/")
                self.send_header("Content-Length", str(len(body)))
                self.end_headers()
                self.wfile.write(body)
                return
            if self.path.startswith("/logout-cookie"):
                # 删除语义：Max-Age=0 的 Set-Cookie（sess 是 fixture 里的 host-only cookie）
                body = b"<html>bye</html>"
                self.send_response(200)
                self.send_header("Content-Type", "text/html")
                self.send_header("Set-Cookie", "sess=; Max-Age=0; Path=/")
                self.send_header("Content-Length", str(len(body)))
                self.end_headers()
                self.wfile.write(body)
                return
            body = b"<html><body>hello protected page</body></html>"
            self.send_response(200)
            self.send_header("Content-Type", "text/html")
            # __cf_bm 让探测（route=auto 同套决策）判为「有 Cloudflare 防护」→ 走求解分支
            self.send_header("Set-Cookie", "__cf_bm=fixture-bm; Path=/")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)

        def log_message(self, *a):  # noqa: D401
            pass

    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), _H)
    threading.Thread(target=srv.serve_forever, kwargs={"poll_interval": 0.05}, daemon=True).start()
    try:
        yield f"http://127.0.0.1:{srv.server_address[1]}", seen
    finally:
        srv.shutdown()
        srv.server_close()


@pytest.fixture
def post_target():
    """request.post 的本地目标站：do_POST 记 body/headers；`/moved307` 保方法跳、`/moved302` 改 GET。

    do_GET 带 __cf_bm（同 target_site）→ 探测判「有防护」→ 走求解分支，回放才打到 do_POST。
    """
    posts: list[dict] = []
    gets: list[str] = []

    class _H(http.server.BaseHTTPRequestHandler):
        def do_GET(self):  # noqa: N802
            gets.append(self.path)
            body = b"<html>post target get page</html>"
            self.send_response(200)
            self.send_header("Content-Type", "text/html")
            self.send_header("Set-Cookie", "__cf_bm=fixture-bm; Path=/")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)

        def do_POST(self):  # noqa: N802
            n = int(self.headers.get("Content-Length") or 0)
            payload = self.rfile.read(n).decode("utf-8", "replace")
            posts.append({"path": self.path, "body": payload,
                          "headers": {k.lower(): v for k, v in self.headers.items()}})
            if self.path in ("/moved301", "/moved302", "/moved303"):
                self.send_response(int(self.path[-3:]))
                self.send_header("Location", "/after302")
                self.send_header("Content-Length", "0")
                self.end_headers()
                return
            if self.path == "/denied":
                self.send_response(403)
                self.send_header("Content-Length", "0")
                self.end_headers()
                return
            if self.path == "/moved307":
                self.send_response(307)
                self.send_header("Location", "/posted")
                self.send_header("Content-Length", "0")
                self.end_headers()
                return
            if self.path == "/moved308":
                self.send_response(308)
                self.send_header("Location", "/posted")
                self.send_header("Content-Length", "0")
                self.end_headers()
                return
            body = f"<html>posted:{payload}</html>".encode()
            self.send_response(200)
            self.send_header("Content-Type", "text/html")
            self.send_header("Set-Cookie", "posted_cookie=1; Path=/")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)

        def log_message(self, *a):  # noqa: D401
            pass

    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), _H)
    threading.Thread(target=srv.serve_forever, kwargs={"poll_interval": 0.05}, daemon=True).start()
    try:
        yield f"http://127.0.0.1:{srv.server_address[1]}", posts, gets
    finally:
        srv.shutdown()
        srv.server_close()


def _make_server(*, allow_private_hosts: bool):
    # 回放目标 127.0.0.1（本地 http）→ cookie 的 domain 也要匹配这个 host；
    # 本地站是 http，可回放的 cookie 置 secure=False（secure 的另放一枚验证不随 http 外发）
    cookies = [
        {"name": "cf_clearance", "value": "CLEARANCE_VALUE", "domain": "127.0.0.1",
         "path": "/", "expires": time.time() + 1800, "httpOnly": True,
         "secure": False, "sameSite": "None"},
        {"name": "__cf_bm", "value": "bm", "domain": "127.0.0.1", "path": "/",
         "expires": -1, "httpOnly": True, "secure": False, "sameSite": "None"},
        # 无 domain 的 cookie（host-only）：首跳带上，跨 host 重定向必须丢掉
        {"name": "sess", "value": "hostonly", "domain": "", "path": "/",
         "expires": -1, "httpOnly": False, "secure": False, "sameSite": ""},
        # secure cookie：http 回放不许带（RFC 6265），https 才带
        {"name": "sess_secure", "value": "s1", "domain": "127.0.0.1", "path": "/",
         "expires": -1, "httpOnly": True, "secure": True, "sameSite": "None"},
    ]
    browser = FakeBrowser(cookie_supplier=lambda: [dict(c) for c in cookies])
    solver = service.Solver(browser_factory=factory_returning(browser),
                            allow_private_hosts=allow_private_hosts)
    assert wait_until(lambda: solver.health()[0] == 200)
    return solver


@pytest.fixture
def flare_server():
    """allow_private_hosts=True 的服务 + 假浏览器（回放可打本地目标站）。"""
    solver = _make_server(allow_private_hosts=True)
    saved = {k: getattr(service.Handler, k, "<unset>") for k in
             ("solver", "token", "router", "flaresolverr_token")}
    service.Handler.solver = solver
    service.Handler.token = "test-token"
    service.Handler.router = None
    service.Handler.flaresolverr_token = ""
    srv = service.Server(("127.0.0.1", 0), service.Handler)
    th = threading.Thread(target=srv.serve_forever, kwargs={"poll_interval": 0.05}, daemon=True)
    th.start()
    try:
        yield f"http://127.0.0.1:{srv.server_address[1]}", solver
    finally:
        srv.shutdown()
        srv.server_close()
        solver.close()
        for k, v in saved.items():
            if v == "<unset>":
                try:
                    delattr(service.Handler, k)
                except AttributeError:
                    pass
            else:
                setattr(service.Handler, k, v)


def test_v1_requires_auth(flare_server):
    base, _ = flare_server
    status, body = _post_v1(base, {"cmd": "sessions.list"})
    assert status == 401
    assert body["error_code"] == "unauthorized"


def test_v1_bearer_still_works(flare_server):
    base, _ = flare_server
    status, body = _post_v1(base, {"cmd": "sessions.list"}, token="test-token")
    assert status == 200 and body["status"] == "ok"
    status, _ = _post_v1(base, {"cmd": "sessions.list"}, token="wrong-token")
    assert status == 401, "错误 Bearer 必须 401"


def test_v1_flaresolverr_token_x_auth_token(flare_server):
    base, _ = flare_server
    service.Handler.flaresolverr_token = "ft-secret"
    status, body = _post_v1(base, {"cmd": "sessions.list"}, x_auth="ft-secret")
    assert status == 200 and body["status"] == "ok", "独立 token 走 x-auth-token 头"
    status, _ = _post_v1(base, {"cmd": "sessions.list"}, x_auth="wrong")
    assert status == 401
    status, _ = _post_v1(base, {"cmd": "sessions.list"})
    assert status == 401
    status, _ = _post_v1(base, {"cmd": "sessions.list"}, token="test-token")
    assert status == 200, "Bearer 主 token 在配置独立 token 后仍可用"


def test_sessions_create_list_destroy(flare_server, monkeypatch):
    base, solver = flare_server
    st, body = _post_v1(base, {"cmd": "sessions.create", "session": "s1"}, token="test-token")
    assert st == 200 and body["status"] == "ok" and body["session"] == "s1"
    assert body["message"] == "Session created successfully."
    st, body = _post_v1(base, {"cmd": "sessions.create", "session": "s1"}, token="test-token")
    assert st == 200 and body["message"] == "Session already exists."
    st, body = _post_v1(base, {"cmd": "sessions.list"}, token="test-token")
    assert "s1" in body["sessions"]
    st, body = _post_v1(base, {"cmd": "sessions.destroy", "session": "s1"}, token="test-token")
    assert st == 200 and body["message"] == "The session has been removed."
    st, body = _post_v1(base, {"cmd": "sessions.destroy", "session": "s1"}, token="test-token")
    assert st == 500 and body["status"] == "error"
    assert body["message"] == "Error: The session doesn't exist."
    # 未预期异常：/v1 信封 message 固定 "Internal error"（异常详情只进服务端日志）
    def boom():
        raise RuntimeError("boom-list")

    monkeypatch.setattr(solver.flare_sessions, "names", boom)
    st, body = _post_v1(base, {"cmd": "sessions.list"}, token="test-token")
    assert st == 500 and body["status"] == "error"
    assert body["message"] == f"Error: {service.INTERNAL_ERROR_COPY}"
    assert "RuntimeError" not in body["message"]
    assert "boom-list" not in json.dumps(body, ensure_ascii=False), "异常 detail 不得出现在信封里"


def test_sessions_create_generates_name_when_omitted(flare_server):
    base, _ = flare_server
    st, body = _post_v1(base, {"cmd": "sessions.create"}, token="test-token")
    assert st == 200 and body["session"], "没给 session 名 → 生成一个"
    assert len(body["session"]) >= 8


def test_request_get_success_replays_with_same_ua_and_cookie(flare_server, target_site):
    base, _ = flare_server
    target, seen = target_site
    st, body = _post_v1(base, {"cmd": "request.get", "url": target}, token="test-token")
    assert st == 200, body
    assert body["status"] == "ok"
    assert body["message"] == "Challenge solved!"
    sol = body["solution"]
    assert sol["url"] == target and sol["status"] == 200
    assert "hello protected page" in sol["response"]
    assert sol["userAgent"] == UA
    names = [c["name"] for c in sol["cookies"]]
    assert "cf_clearance" in names
    assert all(set(c) == {"name", "value", "domain", "path", "expires", "httpOnly",
                          "secure", "sameSite"} for c in sol["cookies"]), \
        "solution.cookies 只暴露 camelCase 公共字段（内部 delete 标记不得外泄）"
    cl = next(c for c in sol["cookies"] if c["name"] == "cf_clearance")
    assert cl["httpOnly"] is True and cl["value"] == "CLEARANCE_VALUE"
    # 回放真的带着同 UA 同 cookie 打到目标站
    assert seen and seen[-1]["user-agent"] == UA
    assert "cf_clearance=CLEARANCE_VALUE" in seen[-1].get("cookie", "")
    assert "sess_secure" not in seen[-1].get("cookie", ""), "secure cookie 不得随 http 回放外发"
    # 回放响应的 Set-Cookie 合并回来（FlareSolverr 浏览器会话语义）：同键覆盖旧值
    bm = next(c for c in sol["cookies"] if c["name"] == "__cf_bm")
    assert bm["value"] == "fixture-bm", "响应 Set-Cookie 应进 solution.cookies 并覆盖同键旧值"
    assert bm["domain"] == "127.0.0.1"
    # 3xx 响应上的 Set-Cookie：带到下一跳，并进 solution.cookies
    final = target + "/"
    st, body = _post_v1(base, {"cmd": "request.get",
                               "url": target + "/redirect-with-cookie?url="
                                      + urllib.parse.quote(final, safe="")},
                        token="test-token")
    assert st == 200 and body["status"] == "ok", body
    assert "hoplogin=yes" in seen[-1].get("cookie", ""), "3xx 的 Set-Cookie 应带到下一跳"
    hop = next(c for c in body["solution"]["cookies"] if c["name"] == "hoplogin")
    assert hop["value"] == "yes" and hop["path"] == "/"


def test_request_get_redirect_hop_guard_rejects_non_http(flare_server, target_site):
    """回放的每一跳都过 guard_hop：非 http(s) 跳转被拒（500 error 信封）。"""
    base, _ = flare_server
    target, _ = target_site
    st, body = _post_v1(base, {"cmd": "request.get", "url": target + "/redirect-ftp"},
                        token="test-token")
    assert st == 500 and body["status"] == "error"
    assert "非 http(s)" in body["message"]


def test_request_get_return_only_cookies_skips_replay(flare_server, target_site):
    base, _ = flare_server
    target, seen = target_site
    n = len(seen)
    st, body = _post_v1(base, {"cmd": "request.get", "url": target,
                               "returnOnlyCookies": True}, token="test-token")
    assert st == 200 and body["status"] == "ok"
    assert body["solution"]["response"] == "" and body["solution"]["headers"] == {}
    assert len(seen) == n + 1, "returnOnlyCookies=true 不发起回放（无 proxy 仍探测 1 次以判无盾）"
    assert any(c["name"] == "cf_clearance" for c in body["solution"]["cookies"])
    # 严格解析（P2-1）：JSON true / 数字 1 / 字符串 "true"|"1" 算真（数字 1 与 "1" 沿用旧
    # 真值行为）；"false"/"0" 及其它形状一律假 —— 旧 bool() 会把字符串 "false" 当 true
    # 静默跳过回放（本测试钉死两侧：真值仍跳过、假值仍回放）
    st, body = _post_v1(base, {"cmd": "request.get", "url": target,
                               "returnOnlyCookies": "false"}, token="test-token")
    assert st == 200 and body["status"] == "ok"
    assert "hello protected page" in body["solution"]["response"], '"false" 字符串必须仍回放'
    assert len(seen) == n + 2, '"false" 走完整链路（探测 1 + 回放 1）'
    st, body = _post_v1(base, {"cmd": "request.get", "url": target,
                               "returnOnlyCookies": " TRUE "}, token="test-token")
    assert st == 200 and body["solution"]["response"] == ""
    assert len(seen) == n + 2, '"true" 字符串不算新增（探测走缓存，不发起回放）'
    st, body = _post_v1(base, {"cmd": "request.get", "url": target,
                               "returnOnlyCookies": 1}, token="test-token")
    assert st == 200 and body["solution"]["response"] == "", "数字 1 沿用旧真值行为（跳过回放）"
    assert len(seen) == n + 2
    st, body = _post_v1(base, {"cmd": "request.get", "url": target,
                               "returnOnlyCookies": "1"}, token="test-token")
    assert st == 200 and body["solution"]["response"] == "", '字符串 "1" 同样算真'
    assert len(seen) == n + 2
    st, body = _post_v1(base, {"cmd": "request.get", "url": target,
                               "returnOnlyCookies": "0"}, token="test-token")
    assert st == 200 and "hello protected page" in body["solution"]["response"]
    assert len(seen) == n + 3, '"0" 字符串不算真（探测走缓存，只多 1 次回放）'
    st, body = _post_v1(base, {"cmd": "request.get", "url": target,
                               "returnOnlyCookies": 0}, token="test-token")
    assert st == 200 and "hello protected page" in body["solution"]["response"]
    assert len(seen) == n + 4, "数字 0 不算真"


def test_request_get_timeout_maps_to_flaresolverr_message(flare_server, target_site, monkeypatch):
    """求解 TIMEOUT → 信封文案逐字对齐 FlareSolverr；maxTimeout 秒数被夹到 [5, 300]。"""
    base, solver = flare_server
    seen: dict = {}
    # returnOnlyCookies 也探测（无 proxy 时）：这里把探测置为瞬时，专测 maxTimeout 夹取；
    # 探测耗时的扣减由本测试后半段（slow_probe）单独断言
    monkeypatch.setattr(service.Handler, "_probe_for_route", lambda self, url, timeout: None)

    def boom(*a, **k):
        seen.update(k)
        raise service.SolveError(service.ErrorCode.TIMEOUT, "求解超时", stage="solve")

    monkeypatch.setattr(solver, "solve", boom)
    st, body = _post_v1(base, {"cmd": "request.get", "url": "http://127.0.0.1:1/",
                               "maxTimeout": 1000, "returnOnlyCookies": True},
                        token="test-token")
    assert st == 500 and body["status"] == "error"
    assert 4.9 <= seen["timeout"] <= 5.0, \
        "maxTimeout=1000ms 被夹到下限 5s 后传给求解（无 proxy 时先探测，探测耗时已扣）"
    # FlareSolverr 实际信封：`Error: ` 前缀 + 上游的 `Error solving the challenge. Timeout after N seconds.`
    assert body["message"] == "Error: Error solving the challenge. Timeout after 5 seconds."
    # 上限同样要夹：600s 请求被夹到 300s，不许把 worker 占满 10 分钟
    st, body = _post_v1(base, {"cmd": "request.get", "url": "http://127.0.0.1:1/",
                               "maxTimeout": 600000, "returnOnlyCookies": True},
                        token="test-token")
    assert st == 500 and body["status"] == "error"
    assert 299.9 <= seen["timeout"] <= 300.0, "maxTimeout=600000ms 被夹到上限 300s 后传给求解"
    assert body["message"] == "Error: Error solving the challenge. Timeout after 300 seconds."
    # maxTimeout 是整次 request.get 的总预算：探测花掉的时间要从求解预算里扣下来，
    # 不是探测与求解各拿一份满额（探测受 8s 上限，5s 预算里它最多吃掉 5s）。
    def slow_probe(_self, url, timeout):
        time.sleep(1.0)
        return None

    monkeypatch.setattr(service.Handler, "_probe_for_route", slow_probe)
    router = _FakeRouter({"user_agent": UA, "cookie_list": []})
    monkeypatch.setattr(service.Handler, "router", router)
    target, _ = target_site
    st, body = _post_v1(base, {"cmd": "request.get", "url": target,
                               "maxTimeout": 5000}, token="test-token")
    assert st == 200 and body["status"] == "ok", body
    assert router.calls and 0 < router.calls[0]["timeout"] < 5.0, \
        "探测耗时（1s）应从 5s 总预算里扣除再传给求解，而不是各拿满额"

    # 求解成功但总预算已在回放前用尽 → FlareSolverr 超时错误信封（不伪装成 200 空页）；
    # 带 session 时凭证已落会话，不丢
    class _ExhaustingRouter:
        def solve(self, *a, **k):
            time.sleep(4.5)
            return {"user_agent": UA, "cookie_list": [
                {"name": "cf_clearance", "value": "CLEARANCE_VALUE",
                 "domain": "127.0.0.1", "path": "/"}]}

    monkeypatch.setattr(service.Handler, "router", _ExhaustingRouter())
    st, body = _post_v1(base, {"cmd": "request.get", "url": target,
                               "session": "exhausted", "maxTimeout": 5000},
                        token="test-token")
    assert st == 500 and body["status"] == "error", body
    assert body["message"] == "Error: Error solving the challenge. Timeout after 5 seconds."
    assert "exhausted" in solver.flare_sessions.names()
    snap = solver.flare_sessions.ensure("exhausted")
    assert any(c.get("name") == "cf_clearance" for c in snap["cookies"]), \
        "超时信封不丢已解出的凭证（带 session 时已落会话）"
    # 重定向链逐跳复检 deadline：302 到达时预算已过 → 直接 TIMEOUT，不再发下一跳。
    # 假钟只替换服务内的时钟缝 service._mono；以「首跳是否已到达目标站」（seen 记了一笔）
    # 作为过期开关，不对 _mono 的调用次数做任何假设。
    import types
    _, seen = target_site
    hop_before = len(seen)
    real_monotonic = time.monotonic

    def fake_monotonic():
        return real_monotonic() + (10_000.0 if len(seen) > hop_before else 0.0)

    monkeypatch.setattr(service, "_mono", fake_monotonic)
    t0 = time.perf_counter()
    hop = target + "/redirect-to?url=" + urllib.parse.quote(target + "/", safe="")
    with pytest.raises(service.SolveError) as ei:
        service.Handler._flare_replay(types.SimpleNamespace(solver=solver), hop, [], "", 5.0)
    assert ei.value.code is service.ErrorCode.TIMEOUT, "redirect 链逐跳复检 deadline"
    assert len(seen) == hop_before + 1, "首跳已到达目标站（302 已收到）：超时来自逐跳复检"
    assert time.perf_counter() - t0 < 2.0, "复检即刻触发，不是 5s 的 socket 超时"


def test_request_get_proxy_goes_through_router_and_replay(flare_server, target_site, monkeypatch):
    """请求级 proxy：求解经 router 透传；回放走同一代理出口（不得直连目标站）。"""
    base, _ = flare_server
    target, seen = target_site
    proxied: list[dict] = []

    class _Proxy(http.server.BaseHTTPRequestHandler):
        def do_GET(self):  # noqa: N802 —— 代理收到的是绝对 URI
            proxied.append({"path": self.path,
                            "headers": {k.lower(): v for k, v in self.headers.items()}})
            body = b"<html>proxied page</html>"
            self.send_response(200)
            self.send_header("Content-Type", "text/html")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)

        def log_message(self, *a):
            pass

    psrv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), _Proxy)
    threading.Thread(target=psrv.serve_forever, kwargs={"poll_interval": 0.05}, daemon=True).start()
    proxy_url = f"http://127.0.0.1:{psrv.server_address[1]}"
    cookies = [{"name": "cf_clearance", "value": "CLEARANCE_VALUE", "domain": "127.0.0.1",
                "path": "/", "expires": -1, "http_only": True, "secure": False, "same_site": "None"}]
    router = _FakeRouter({"user_agent": UA, "cookie_list": cookies})
    monkeypatch.setattr(service.Handler, "router", router)
    try:
        before = len(seen)
        st, body = _post_v1(base, {"cmd": "request.get", "url": target + "/via-proxy",
                                   "proxy": proxy_url}, token="test-token")
        assert st == 200 and body["status"] == "ok", body
        assert router.calls and router.calls[0]["proxy"] == proxy_url, "求解必须带同一 proxy"
        assert body["solution"]["response"] == "<html>proxied page</html>"
        assert proxied and proxied[0]["path"] == target + "/via-proxy", "回放应发到代理（绝对 URI）"
        assert proxied[0]["headers"].get("cookie") == "cf_clearance=CLEARANCE_VALUE"
        assert len(seen) == before, "显式 proxy 下回放不得直连目标站（含 no_proxy/代理例外绕行）"

        # 会话里存的 proxy：request.get 不带 proxy 时沿用
        st, body = _post_v1(base, {"cmd": "sessions.create", "session": "sp", "proxy": proxy_url},
                            token="test-token")
        assert st == 200 and body["status"] == "ok"
        router.calls.clear()
        st, body = _post_v1(base, {"cmd": "request.get", "url": target + "/via-session-proxy",
                                   "session": "sp", "returnOnlyCookies": True}, token="test-token")
        assert st == 200 and body["status"] == "ok", body
        assert router.calls and router.calls[0]["proxy"] == proxy_url, "会话 proxy 应传给求解"
        # returnOnlyCookies 跳过回放，验证不到回放段：再来一次要回放的请求，
        # 回放同样必须走会话代理的出口（不得直连目标站）
        before_replay = len(seen)
        proxied.clear()
        router.calls.clear()
        st, body = _post_v1(base, {"cmd": "request.get",
                                   "url": target + "/via-session-proxy-replay",
                                   "session": "sp"}, token="test-token")
        assert st == 200 and body["status"] == "ok", body
        assert router.calls and router.calls[0]["proxy"] == proxy_url, "会话 proxy 应传给求解"
        assert proxied and proxied[-1]["path"] == target + "/via-session-proxy-replay", \
            "会话 proxy 的回放也走代理（绝对 URI）"
        assert len(seen) == before_replay, "会话 proxy 的回放不得直连目标站"
    finally:
        psrv.shutdown()
        psrv.server_close()


def test_request_get_proxy_validation_and_replay_scheme(flare_server, monkeypatch):
    """proxy 校验同 /solve（scheme 白名单）；socks5/https 代理只求解：要回放时求解前就拒。"""
    base, _ = flare_server
    st, body = _post_v1(base, {"cmd": "request.get", "url": "http://127.0.0.1:1/",
                               "proxy": "ftp://h:1", "returnOnlyCookies": True}, token="test-token")
    assert st == 500 and body["status"] == "error" and "proxy scheme 不支持" in body["message"]

    cookies = [{"name": "cf_clearance", "value": "v", "domain": "127.0.0.1", "path": "/"}]
    router = _FakeRouter({"user_agent": UA, "cookie_list": cookies})
    monkeypatch.setattr(service.Handler, "router", router)
    for bad_proxy in ("socks5://127.0.0.1:1080", "https://127.0.0.1:443"):
        st, body = _post_v1(base, {"cmd": "request.get", "url": "http://127.0.0.1:1/",
                                   "proxy": bad_proxy}, token="test-token")
        assert st == 500 and body["status"] == "error" and "回放仅支持 http:// 代理" in body["message"]
    assert router.calls == [], "回放不支持的代理在求解前就拒绝，不白解一次"

    # 只要凭证（returnOnlyCookies）时 socks5 可用于求解
    st, body = _post_v1(base, {"cmd": "request.get", "url": "http://127.0.0.1:1/",
                               "proxy": "socks5://127.0.0.1:1080",
                               "returnOnlyCookies": True}, token="test-token")
    assert st == 200 and body["status"] == "ok", body
    assert router.calls[0]["proxy"] == "socks5://127.0.0.1:1080", "求解阶段 socks5 原样透传"


def test_request_get_bad_proxy_leaves_no_ghost_session(flare_server, monkeypatch):
    """非法 proxy 在 ensure 之前被拒：不留下半成品会话。"""
    base, solver = flare_server
    st, body = _post_v1(base, {"cmd": "request.get", "url": "http://127.0.0.1:1/",
                               "session": "ghost", "proxy": "ftp://h:1",
                               "returnOnlyCookies": True}, token="test-token")
    assert st == 500 and body["status"] == "error"
    assert "ghost" not in solver.flare_sessions.names(), "非法 proxy 不应留下空会话"
    # 隐式新建的会话在拿到任何凭证之前失败（求解抛错）→ 回滚，不留空壳 ghost session
    solve_calls: list[int] = []

    def boom(*a, **k):
        solve_calls.append(1)
        raise service.SolveError(service.ErrorCode.TIMEOUT, "求解超时", stage="solve")

    monkeypatch.setattr(solver, "solve", boom)
    monkeypatch.setattr(service.Handler, "_probe_for_route", lambda self, url, timeout: None)
    st, body = _post_v1(base, {"cmd": "request.get", "url": "http://127.0.0.1:1/",
                               "session": "ghost2", "maxTimeout": 5000}, token="test-token")
    assert solve_calls, "请求应走到 solve（不是提前在探测/校验处失败）"
    assert st == 500 and body["status"] == "error"
    assert "ghost2" not in solver.flare_sessions.names(), "失败请求不得残留隐式空会话"
    # 显式 sessions.create 的空会话：请求失败也不回滚（那是客户端建的状态，不是隐式 ghost）
    solver.flare_sessions.create("explicit")
    st, body = _post_v1(base, {"cmd": "request.get", "url": "http://127.0.0.1:1/",
                               "session": "explicit", "maxTimeout": 5000}, token="test-token")
    assert st == 500
    assert "explicit" in solver.flare_sessions.names(), "显式 create 的空会话不因失败请求被回滚"
    solver.flare_sessions.destroy("explicit")
    # 带 proxy 的隐式会话失败后保留：proxy 是出口粘性状态 —— 删了它，重试不带 proxy 会静默改走直连
    st, body = _post_v1(base, {"cmd": "request.get", "url": "http://127.0.0.1:1/",
                               "session": "pxghost", "proxy": "http://127.0.0.1:10809",
                               "returnOnlyCookies": True}, token="test-token")
    assert st == 500
    assert solver.flare_sessions.ensure("pxghost")["proxy"] == "http://127.0.0.1:10809", \
        "带 proxy 的隐式会话失败回滚必须保留（否则重试会静默改走直连）"
    solver.flare_sessions.destroy("pxghost")


def test_request_get_implicit_session_inherits_request_proxy(flare_server, monkeypatch):
    """request.get 隐式新建的会话继承本次请求的 proxy，下次不带 proxy 也走同一出口。"""
    base, _ = flare_server
    router = _FakeRouter({"user_agent": UA,
                          "cookie_list": [{"name": "cf_clearance", "value": "v",
                                           "domain": "127.0.0.1", "path": "/"}]})
    monkeypatch.setattr(service.Handler, "router", router)
    px = "http://127.0.0.1:9999"
    st, body = _post_v1(base, {"cmd": "request.get", "url": "http://127.0.0.1:1/",
                               "session": "px1", "proxy": px,
                               "returnOnlyCookies": True}, token="test-token")
    assert st == 200 and body["status"] == "ok", body
    router.calls.clear()
    st, body = _post_v1(base, {"cmd": "request.get", "url": "http://127.0.0.1:1/",
                               "session": "px1", "returnOnlyCookies": True}, token="test-token")
    assert st == 200 and body["status"] == "ok", body
    assert router.calls and router.calls[0]["proxy"] == px, "隐式新建会话应继承请求 proxy"


def test_request_get_replay_peer_must_be_public_when_direct(flare_server, target_site, monkeypatch):
    """直连回放（无任何代理）校验实际对端 IP 为公网（同 cf_fetch 的 validate_connected_peer）。"""
    base, solver = flare_server
    target, seen = target_site
    monkeypatch.setattr(urllib.request, "getproxies", lambda: {})
    monkeypatch.setattr(solver, "_allow_private_hosts", False)
    monkeypatch.setattr(solver, "_check_target", lambda host: None)   # 放行入口，专测连接期校验
    st, body = _post_v1(base, {"cmd": "request.get", "url": target + "/"},
                        token="test-token")
    assert st == 500 and body["status"] == "error"
    assert body["message"] == "Error: 回放实际连到了非公网地址：127.0.0.1"
    assert seen == [], "对端校验在连接期（请求字节发出前）：非公网对端收不到任何请求"
    # HTTPS 直连：对端校验必须在 TLS 握手之前（旧实现先 wrap_socket 发 ClientHello 才校验）
    import socket as _socket
    lsock = _socket.socket(_socket.AF_INET, _socket.SOCK_STREAM)
    lsock.bind(("127.0.0.1", 0))
    lsock.listen(1)
    lsock.settimeout(10)
    try:
        monkeypatch.setattr(service.Handler, "_probe_for_route",
                            lambda self, url, timeout: None)   # 跳过探测，直测回放连接期
        st, body = _post_v1(base, {"cmd": "request.get",
                                   "url": f"https://127.0.0.1:{lsock.getsockname()[1]}/"},
                            token="test-token")
        assert st == 500 and body["status"] == "error"
        assert body["message"] == "Error: 回放实际连到了非公网地址：127.0.0.1"
        conn, _ = lsock.accept()
        conn.settimeout(5.0)
        try:
            # 对端校验失败 → urllib do_open 会 h.close() 关连接 → EOF（b""）；
            # 若实现退化到握手后再校验，这里会先收到 ClientHello 字节（或超时）
            got = conn.recv(4096)
        finally:
            conn.close()
        assert got == b"", "对端校验必须在 TLS 握手前完成：连接直接关闭（EOF），收不到 ClientHello"
    finally:
        lsock.close()


def test_request_get_replay_peer_check_covers_http_error(flare_server, target_site, monkeypatch):
    """4xx 走 HTTPError 分支也必须做对端校验（错误响应同样可能泄露内网内容）。"""
    base, solver = flare_server
    target, _ = target_site
    monkeypatch.setattr(urllib.request, "getproxies", lambda: {})
    monkeypatch.setattr(solver, "_allow_private_hosts", False)
    monkeypatch.setattr(solver, "_check_target", lambda host: None)
    st, body = _post_v1(base, {"cmd": "request.get", "url": target + "/status-404"},
                        token="test-token")
    assert st == 500 and body["status"] == "error"
    assert body["message"] == "Error: 回放实际连到了非公网地址：127.0.0.1"


def test_request_get_http_error_is_valid_solution(flare_server, target_site, monkeypatch):
    """4xx 是有效 solution：status 原样返回，页面内容进 response。"""
    base, _ = flare_server
    target, _ = target_site
    st, body = _post_v1(base, {"cmd": "request.get", "url": target + "/status-404"},
                        token="test-token")
    assert st == 200 and body["status"] == "ok", body
    assert body["solution"]["status"] == 404
    assert "not found" in body["solution"]["response"]
    # HTTPError 分支体内 read 超时：与其它回放超时同一口径（TIMEOUT 信封），不是 500 internal。
    # 只对 HTTPError 对象抛超时（普通响应体 read 照常）——确保 404 已收到、超时归属体内 read。
    real_read = service._read_bounded

    def timeout_on_http_error(obj, *a, **k):
        # 只对「回放 404 响应」的 HTTPError 抛超时（URL 精确匹配）：把注入点钉在
        # HTTPError 分支的体内 read 上，而不是任何 HTTPError
        if (isinstance(obj, urllib.error.HTTPError)
                and getattr(obj, "url", "") == target + "/status-404"):
            raise TimeoutError("timed out")
        return real_read(obj, *a, **k)

    monkeypatch.setattr(service, "_read_bounded", timeout_on_http_error)
    st, body = _post_v1(base, {"cmd": "request.get", "url": target + "/status-404",
                               "maxTimeout": 5000}, token="test-token")
    assert st == 500 and body["status"] == "error"
    assert body["message"] == "Error: Error solving the challenge. Timeout after 5 seconds.", \
        "HTTPError 体内 read 超时必须映射为 TIMEOUT 信封而不是 500 internal"


def test_request_get_unprotected_target_returns_page_without_solving(flare_server, monkeypatch):
    """无盾站点（探测结论 skip）：FlareSolverr 语义是直接返回页面，不走求解。

    Prowlarr 的 FlareSolverr Test 打 https://prowlarr.servarr.com/v1/ping（无盾）——
    不探测直接求解会等满 maxTimeout 再报 unsolved，真机冒烟实测 Test 因 500 失败。
    """
    base, solver = flare_server
    seen: list[dict] = []

    class _Plain(http.server.BaseHTTPRequestHandler):
        def do_GET(self):  # noqa: N802
            seen.append({k.lower(): v for k, v in self.headers.items()})
            body = b"<html>plain site page</html>"
            self.send_response(200)
            self.send_header("Content-Type", "text/html")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)

        def log_message(self, *a):
            pass

    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), _Plain)
    threading.Thread(target=srv.serve_forever, kwargs={"poll_interval": 0.05}, daemon=True).start()

    def _no_solve(*a, **k):
        raise AssertionError("无盾站点不应进入求解")

    monkeypatch.setattr(solver, "solve", _no_solve)
    try:
        st, body = _post_v1(base, {"cmd": "request.get",
                                   "url": f"http://127.0.0.1:{srv.server_address[1]}/ping"},
                            token="test-token")
        assert st == 200 and body["status"] == "ok", body
        assert body["solution"]["status"] == 200
        assert "plain site page" in body["solution"]["response"]
        assert body["solution"]["cookies"] == []
        assert seen, "无盾站点也要回放取页面（不能只回空壳）"
        # returnOnlyCookies 同样走「无盾不求解」：跳过回放、立刻回空页面信封
        # （2026-12-30 之前只看 not only_cookies 才探测 → 该组合会进求解、等满 maxTimeout 才 500）
        before = len(seen)
        st, body = _post_v1(base, {"cmd": "request.get",
                                   "url": f"http://127.0.0.1:{srv.server_address[1]}/only-cookies",
                                   "returnOnlyCookies": True}, token="test-token")
        assert st == 200 and body["status"] == "ok", body
        assert body["solution"]["response"] == "", "returnOnlyCookies 跳过回放"
        assert body["solution"]["cookies"] == [] and body["solution"]["userAgent"]
        assert len(seen) in (before, before + 1), "最多一次探测（可能命中探测缓存），不得回放"
    finally:
        srv.shutdown()
        srv.server_close()


def test_request_get_unsupported_protection_returns_error_envelope(flare_server, monkeypatch):
    """探测结论为「本服务不支持的防护」（Kasada）→ 立即 error 信封，不白等一个超时。"""
    base, solver = flare_server

    class _Kasada(http.server.BaseHTTPRequestHandler):
        def do_GET(self):  # noqa: N802
            body = b"<html>kasada protected page</html>"
            self.send_response(200)
            self.send_header("Content-Type", "text/html")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)

        def log_message(self, *a):
            pass

    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), _Kasada)
    threading.Thread(target=srv.serve_forever, kwargs={"poll_interval": 0.05}, daemon=True).start()

    def _no_solve(*a, **k):
        raise AssertionError("不支持的防护不应进入求解")

    monkeypatch.setattr(solver, "solve", _no_solve)
    try:
        st, body = _post_v1(base, {"cmd": "request.get",
                                   "url": f"http://127.0.0.1:{srv.server_address[1]}/"},
                            token="test-token")
        assert st == 500 and body["status"] == "error", body
        assert "该站使用的防护本服务不支持" in body["message"]
        assert "Kasada" in body["message"]
    finally:
        srv.shutdown()
        srv.server_close()


def test_request_get_redirect_cross_host_drops_cookie(flare_server, target_site):
    """重定向到别的 host：Cookie 头按新 host 重算，cf_clearance 不跨域外带。"""
    base, _ = flare_server
    target, seen = target_site
    hop_seen: list[dict] = []

    class _Hop(http.server.BaseHTTPRequestHandler):
        def do_GET(self):  # noqa: N802
            hop_seen.append({k.lower(): v for k, v in self.headers.items()})
            body = b"<html>second host</html>"
            self.send_response(200)
            self.send_header("Content-Type", "text/html")
            # 探测会跟随到第二跳：它也要看起来像「有防护」，否则决策是 skip
            self.send_header("Set-Cookie", "__cf_bm=hop-bm; Path=/")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)

        def log_message(self, *a):
            pass

    hsrv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), _Hop)
    threading.Thread(target=hsrv.serve_forever, kwargs={"poll_interval": 0.05}, daemon=True).start()
    try:
        dest_url = f"http://localhost:{hsrv.server_address[1]}/second"
        dest = urllib.parse.quote(dest_url, safe="")
        st, body = _post_v1(base, {"cmd": "request.get",
                                   "url": target + "/redirect-to?url=" + dest},
                            token="test-token")
        assert st == 200 and body["status"] == "ok", body
        assert body["solution"]["response"] == "<html>second host</html>"
        assert body["solution"]["url"] == dest_url, "solution.url 应为重定向后的最终 URL"
        assert "cf_clearance=CLEARANCE_VALUE" in seen[-1].get("cookie", ""), "首跳（原 host）应带 cookie"
        assert "sess=hostonly" in seen[-1].get("cookie", ""), "无 domain 的 host-only cookie 首跳应带上"
        # 探测（route=auto 同套决策）也跟到第二跳、且天然不带 cookie；真正要钉的是
        # 回放落到新 host 的那一跳 —— 它是 hop_seen 的最后一项。
        assert len(hop_seen) >= 2, "探针与回放都应到达第二跳"
        assert "cookie" not in hop_seen[-1], "跨 host 跳转不得携带原域 cookie"
        assert all("cookie" not in h for h in hop_seen), \
            "任何到达新 host 的请求都不许带 Cookie（含无 domain 的 host-only cookie）"
    finally:
        hsrv.shutdown()
        hsrv.server_close()


def test_request_unknown_cmd_and_post_requires_postdata(flare_server):
    base, _ = flare_server
    st, body = _post_v1(base, {"cmd": "bogus.command"}, token="test-token")
    assert st == 500 and body["status"] == "error" and "Unknown command" in body["message"]
    # request.post 缺 postData → error 信封（上游 FlareSolverr 同：postData 是必填）
    st, body = _post_v1(base, {"cmd": "request.post", "url": "http://x/"}, token="test-token")
    assert st == 500 and body["status"] == "error"
    assert body["message"] == "Error: postData is not specified"
    # 非字符串 postData 同样拒绝（不把 dict/list 拼进请求体）；文案英文，与 /v1 其它错误同面
    st, body = _post_v1(base, {"cmd": "request.post", "url": "http://x/", "postData": {"a": 1}},
                        token="test-token")
    assert st == 500 and body["status"] == "error"
    assert "postData must be a string" in body["message"]


def test_request_post_replays_form_body_with_same_ua_and_cookie(flare_server, post_target):
    """request.post：求解后按 application/x-www-form-urlencoded 原样 POST postData 回放。"""
    base, _ = flare_server
    target, posts, _gets = post_target
    st, body = _post_v1(base, {"cmd": "request.post", "url": target + "/search",
                               "postData": "q=hello%20world&page=2"}, token="test-token")
    assert st == 200 and body["status"] == "ok", body
    sol = body["solution"]
    assert sol["status"] == 200
    assert "posted:q=hello%20world&page=2" in sol["response"], "solution.response 是 POST 落地页"
    assert sol["url"] == target + "/search"
    assert posts and posts[-1]["body"] == "q=hello%20world&page=2", "postData 原样作请求体"
    assert posts[-1]["headers"].get("content-type") == "application/x-www-form-urlencoded"
    assert posts[-1]["headers"].get("user-agent") == UA, "回放带同 UA"
    assert "cf_clearance=CLEARANCE_VALUE" in posts[-1]["headers"].get("cookie", ""), \
        "回放带求解拿到的 cookie"
    assert any(c["name"] == "posted_cookie" for c in sol["cookies"]), \
        "POST 回放响应的 Set-Cookie 同样进 solution.cookies"
    # 空字符串 postData 是合法表单体（上游只拒 None）：照发空 body，不误判缺失
    st, body = _post_v1(base, {"cmd": "request.post", "url": target + "/empty",
                               "postData": ""}, token="test-token")
    assert st == 200 and body["status"] == "ok", body
    assert posts[-1]["path"] == "/empty" and posts[-1]["body"] == ""
    # UTF-8 表单体：Content-Length 按字节数（不是字符数），回显不截断
    st, body = _post_v1(base, {"cmd": "request.post", "url": target + "/utf8",
                               "postData": "q=中文"}, token="test-token")
    assert st == 200 and body["status"] == "ok", body
    assert posts[-1]["path"] == "/utf8" and posts[-1]["body"] == "q=中文"
    assert posts[-1]["headers"].get("content-length") == str(len("q=中文".encode("utf-8")))
    assert "posted:q=中文" in body["solution"]["response"]


def test_request_post_redirect_semantics(flare_server, post_target):
    """浏览器语义：307/308 保方法保 body 重发；301/302/303 改 GET 丢 body。"""
    base, _ = flare_server
    target, posts, gets = post_target
    st, body = _post_v1(base, {"cmd": "request.post", "url": target + "/moved307",
                               "postData": "a=1&b=2"}, token="test-token")
    assert st == 200 and body["status"] == "ok", body
    assert "posted:a=1&b=2" in body["solution"]["response"], "307 后应带着原 body 重发 POST"
    assert body["solution"]["url"] == target + "/posted"
    assert [p["path"] for p in posts[-2:]] == ["/moved307", "/posted"]
    assert posts[-1]["body"] == "a=1&b=2"
    # 307 重发保留原请求头（方法/body/Content-Type/UA/Cookie 一起过去）
    assert posts[-1]["headers"].get("content-type") == "application/x-www-form-urlencoded"
    assert posts[-1]["headers"].get("user-agent") == UA
    assert "cf_clearance=CLEARANCE_VALUE" in posts[-1]["headers"].get("cookie", "")
    # 308 与 307 同语义
    st, body = _post_v1(base, {"cmd": "request.post", "url": target + "/moved308",
                               "postData": "d=4"}, token="test-token")
    assert st == 200 and body["status"] == "ok", body
    assert "posted:d=4" in body["solution"]["response"], "308 同样保方法保 body 重发"
    assert posts[-1]["path"] == "/posted" and posts[-1]["body"] == "d=4"
    # 302：改 GET 丢 body
    st, body = _post_v1(base, {"cmd": "request.post", "url": target + "/moved302",
                               "postData": "c=3"}, token="test-token")
    assert st == 200 and body["status"] == "ok", body
    assert body["solution"]["url"] == target + "/after302"
    assert "post target get page" in body["solution"]["response"], "302 后按 GET 取落地页"
    assert gets[-1] == "/after302", "302 跳转的下一跳是 GET（body 已丢）"
    # 301 / 303 与 302 同语义：改 GET 丢 body
    for code in (301, 303):
        st, body = _post_v1(base, {"cmd": "request.post", "url": target + f"/moved{code}",
                                   "postData": "e=5"}, token="test-token")
        assert st == 200 and body["status"] == "ok", body
        assert body["solution"]["url"] == target + "/after302"
        assert "post target get page" in body["solution"]["response"]
        assert gets[-1] == "/after302", f"{code} 跳转的下一跳是 GET（body 已丢）"


def test_request_post_return_only_cookies_still_sends_post(flare_server, post_target):
    """request.post + returnOnlyCookies=true：POST 仍必须发出（动作语义，对齐上游浏览器
    总会提交表单）；只省 response/headers，POST 响应的 Set-Cookie 仍收进凭证集。"""
    base, _ = flare_server
    target, posts, _gets = post_target
    n = len(posts)
    st, body = _post_v1(base, {"cmd": "request.post", "url": target + "/login",
                               "postData": "user=a&pass=b", "returnOnlyCookies": True},
                        token="test-token")
    assert st == 200 and body["status"] == "ok", body
    sol = body["solution"]
    assert sol["response"] == "" and sol["headers"] == {}, "returnOnlyCookies 不回页面/头"
    assert len(posts) == n + 1, "POST 必须真的发出（不能因 returnOnlyCookies 跳过）"
    assert posts[-1]["path"] == "/login" and posts[-1]["body"] == "user=a&pass=b"
    assert any(c["name"] == "posted_cookie" for c in sol["cookies"]), \
        "POST 响应的 Set-Cookie 仍要进凭证集"
    assert any(c["name"] == "cf_clearance" for c in sol["cookies"])
    # POST 落地状态码如实回传（只省 response/headers；失败的 POST 不能伪装成 200）
    st, body = _post_v1(base, {"cmd": "request.post", "url": target + "/denied",
                               "postData": "x=1", "returnOnlyCookies": True}, token="test-token")
    assert st == 200 and body["status"] == "ok", body
    assert body["solution"]["status"] == 403
    assert body["solution"]["response"] == "" and body["solution"]["headers"] == {}


def test_request_post_unprotected_target_replays_without_solving(flare_server, monkeypatch):
    """无防护特征（探测判 skip）：不求解，POST 直接一次性回放（对齐上游无挑战页语义）。"""
    base, solver = flare_server
    posts: list[str] = []

    class _H(http.server.BaseHTTPRequestHandler):
        def do_GET(self):  # noqa: N802
            body = b"<html>plain page</html>"
            self.send_response(200)
            self.send_header("Content-Type", "text/html")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)

        def do_POST(self):  # noqa: N802
            n = int(self.headers.get("Content-Length") or 0)
            posts.append(self.rfile.read(n).decode("utf-8", "replace"))
            body = b"<html>plain posted</html>"
            self.send_response(200)
            self.send_header("Content-Type", "text/html")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)

        def log_message(self, *a):
            pass

    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), _H)
    threading.Thread(target=srv.serve_forever, kwargs={"poll_interval": 0.05}, daemon=True).start()

    solved: list = []

    def spy(*a, **k):
        solved.append(a)
        return {"user_agent": "", "cookie_list": []}

    monkeypatch.setattr(solver, "solve", spy)
    try:
        target = f"http://127.0.0.1:{srv.server_address[1]}"
        st, body = _post_v1(base, {"cmd": "request.post", "url": target + "/s",
                                   "postData": "q=1"}, token="test-token")
        assert st == 200 and body["status"] == "ok", body
        assert "plain posted" in body["solution"]["response"]
        assert posts == ["q=1"], "POST 应直达目标（一次性回放）"
        assert solved == [], "无盾目标不应进求解（计数断言，不靠异常传播）"
    finally:
        srv.shutdown()
        srv.server_close()


def test_request_get_missing_url(flare_server):
    base, _ = flare_server
    st, body = _post_v1(base, {"cmd": "request.get"}, token="test-token")
    assert st == 500 and body["status"] == "error"
    assert body["message"] == "Error: url is not specified"


def test_request_get_unknown_cmd_empty(flare_server):
    base, _ = flare_server
    st, body = _post_v1(base, {"cmd": ""}, token="test-token")
    assert st == 500 and body["status"] == "error" and "Unknown command" in body["message"]
    st, body = _post_v1(base, ["not", "an", "object"], token="test-token")
    assert st == 400 and body["error_code"] == "invalid-request", "非对象 JSON → 主服务 400 契约"


def test_request_get_session_implicit_create_and_cookie_persist(flare_server, target_site):
    base, solver = flare_server
    target, _ = target_site
    st, body = _post_v1(base, {"cmd": "request.get", "url": target, "session": "sess-a"},
                        token="test-token")
    assert st == 200 and body["status"] == "ok" and body["session"] == "sess-a"
    st, body = _post_v1(base, {"cmd": "sessions.list"}, token="test-token")
    assert "sess-a" in body["sessions"], "request.get 带未知 session → 隐式新建"
    snap = solver.flare_sessions.ensure("sess-a")
    assert any(c.get("name") == "cf_clearance" for c in snap["cookies"])
    assert snap["user_agent"] == UA
    assert any(c.get("name") == "__cf_bm" and c.get("value") == "fixture-bm"
               for c in snap["cookies"]), "回放响应的 Set-Cookie 应合并进会话"
    # 会话已有的 cookie 和本次求解结果合并（同键以求解结果为准）：求解返回 cf_clearance 时
    # 会话独有的登录 cookie 不能被挤掉
    solver.flare_sessions.update("sess-a", [{"name": "login", "value": "L1",
                                             "domain": "127.0.0.1", "path": "/"}])
    st, body = _post_v1(base, {"cmd": "request.get", "url": target, "session": "sess-a"},
                        token="test-token")
    assert st == 200 and body["status"] == "ok", body
    assert any(c["name"] == "login" and c["value"] == "L1" for c in body["solution"]["cookies"]), \
        "会话已有的 cookie 不应被本次求解结果挤掉"
    # 回放响应的删除语义（Max-Age<=0）必须落进会话表：旧 cookie 不能被下次合并回来
    assert any(c.get("name") == "sess" for c in solver.flare_sessions.ensure("sess-a")["cookies"])
    st, body = _post_v1(base, {"cmd": "request.get", "url": target + "/logout-cookie",
                               "session": "sess-a"}, token="test-token")
    assert st == 200 and body["status"] == "ok", body
    assert all(c["name"] != "sess" for c in body["solution"]["cookies"]), \
        "solution.cookies 应已删掉 sess"
    assert all("delete" not in c for c in body["solution"]["cookies"]), \
        "solution.cookies 不暴露内部 delete 标记"
    snap = solver.flare_sessions.ensure("sess-a")
    assert all(c.get("name") != "sess" for c in snap["cookies"]), \
        "会话表也必须删掉 sess（否则下次 request.get 会被合并回来）"


def test_request_get_ssrf_guard_blocks_private_target():
    """allow_private_hosts=False 的严格实例：私网目标必须被 SSRF 守卫拒绝。"""
    solver = _make_server(allow_private_hosts=False)
    saved = {k: getattr(service.Handler, k, "<unset>") for k in
             ("solver", "token", "router", "flaresolverr_token")}
    service.Handler.solver = solver
    service.Handler.token = "test-token"
    service.Handler.router = None
    service.Handler.flaresolverr_token = ""
    srv = service.Server(("127.0.0.1", 0), service.Handler)
    th = threading.Thread(target=srv.serve_forever, kwargs={"poll_interval": 0.05}, daemon=True)
    th.start()
    try:
        base = f"http://127.0.0.1:{srv.server_address[1]}"
        st, body = _post_v1(base, {"cmd": "request.get", "url": "http://127.0.0.1:9/"},
                            token="test-token")
        assert st == 500 and body["status"] == "error"
        assert body["message"] == "Error: 目标解析到受限地址（127.0.0.1），已拒绝"
        # 重定向跳的守卫同一把尺：302 到私网 / 非 http(s) 都在 guard_hop 处被拒
        with pytest.raises(service.SolveError) as priv:
            solver.guard_hop("http://127.0.0.1:9/after-redirect")
        assert "重定向目标解析到受限地址" in str(priv.value)
        with pytest.raises(service.SolveError) as scheme:
            solver.guard_hop("ftp://example.com/x")
        assert "非 http(s)" in str(scheme.value)
    finally:
        srv.shutdown()
        srv.server_close()
        solver.close()
        for k, v in saved.items():
            if v == "<unset>":
                try:
                    delattr(service.Handler, k)
                except AttributeError:
                    pass
            else:
                setattr(service.Handler, k, v)
