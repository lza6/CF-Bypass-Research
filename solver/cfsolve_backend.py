"""纯协议（无浏览器）后端：调用 chris124567/cfsolve 的 `challenge` 可执行文件。

原理（与"纯 JS 引擎"完全不同，别混为一谈）：
  · cfsolve 自带精简 JS 虚拟机 + 虚拟页面环境，能在**没有浏览器进程**的前提下跑完
    Cloudflare 的挑战脚本；
  · 挑战脚本会向它索要"环境指纹"（WebGL/Audio/时序/字体…），它并不现场编造，而是
    回放一份**从真实浏览器录下来的自洽答案** —— 这就是 profile 文件
    （`profiles/*.json`：26 条 answers + 41 条 challenge_page_answers）；
  · TLS 层用打了补丁的 BoringSSL 冒充同一款浏览器的 ClientHello。

所以它不是"算出来的"，而是**重放一份真实浏览器快照**。这也解释了它的硬约束：
cf_clearance 必须**用与 profile 相同的出口 IP 和 UA** 回放，否则照样被拒。

⚠️ 本仓库**无法构建/实测它**（需要 libclang + CMake + 打补丁的 BoringSSL，本机缺 libclang），
所以这个后端是"接线已就绪、二进制由用户自备"的状态。
构建与录制 profile 的步骤见 docs/纯协议-cfsolve.md。
"""

from __future__ import annotations

import json
import os
import shutil
import subprocess
import tempfile
import time

try:  # 包导入
    from .backends import DEFAULT_COOKIE_TTL, BackendId, derive_ttl
    from .errors import ErrorCode, SolveError
except ImportError:  # 直接以脚本运行
    from backends import DEFAULT_COOKIE_TTL, BackendId, derive_ttl  # type: ignore[no-redef]
    from errors import ErrorCode, SolveError  # type: ignore[no-redef]


class CfsolveBackend:
    """把 cfsolve 的 CLI 包成我们后端协议里的一个实现。"""

    supports_request_proxy = True

    def __init__(
        self,
        binary: str,
        profile: str,
        *,
        work_root: str = "",
        timeout: float = 120.0,
        extra_args: list[str] | None = None,
        egress_id: str = "cfsolve",
        default_ttl: int = DEFAULT_COOKIE_TTL,
    ) -> None:
        self.binary = binary
        self.profile = profile
        self.work_root = work_root
        self.timeout = timeout
        self.extra_args = list(extra_args or [])
        # 出口标识：必须与**本进程实际出口**一致（而不是写死 "cfsolve"）。
        # 它参与缓存键，也是 Go 侧选代理的依据；编一个假的会让出口校验失效。
        self.egress_id = egress_id or "cfsolve"
        # `--ttl` 是全局缓存上限；此前只有 camoufox 走了它，cfsolve 仍按 1500s 缓存。
        self.default_ttl = max(1, int(default_ttl))
        self._ua_cache: str | None = None

    def name(self) -> str:
        return BackendId.CFSOLVE.value

    def is_configured(self) -> bool:
        return bool(self.binary) and os.path.isfile(self.binary) and os.path.isfile(self.profile)

    def user_agent(self) -> str:
        """profile 里录的 UA —— 回放必须用它，否则 cf_clearance 失效。"""
        if self._ua_cache is None:
            self._ua_cache = ""
            try:
                with open(self.profile, "r", encoding="utf-8") as f:
                    data = json.load(f)
                for key, value in ((data.get("transport") or {}).get("headers") or {}).items():
                    if key.lower() == "user-agent" and isinstance(value, str):
                        self._ua_cache = value
                        break
            except Exception:  # noqa: BLE001 —— 读不到 UA 不致命，由调用方保证
                self._ua_cache = ""
        return self._ua_cache

    def solve(self, url: str, timeout: float, force: bool = False, **kwargs) -> dict:
        want = str(kwargs.get("want") or "clearance").lower()
        sitekey = str(kwargs.get("sitekey") or "")
        action = str(kwargs.get("action") or "")
        cdata = str(kwargs.get("cdata") or "")
        proxy = str(kwargs.get("proxy") or "").strip()

        if want not in ("clearance", "turnstile", "recaptcha_v3"):
            raise SolveError(
                ErrorCode.NOT_CONFIGURED,
                f"cfsolve 不支持 want={want}（只产出 clearance/turnstile/recaptcha_v3）",
                stage="admit",
                hint="awswaf 请用 pydoll/Camoufox 后端；不要把 clearance 当成 awswaf 返回",
            )
        if not self.is_configured():
            raise SolveError(
                ErrorCode.NOT_CONFIGURED,
                "cfsolve 可执行文件或 profile 不存在",
                stage="admit",
                hint="按 docs/纯协议-cfsolve.md 构建 challenge 二进制并准备 profile",
            )

        workdir = tempfile.mkdtemp(prefix="cfsolve-", dir=self.work_root or None)
        # cfsolve 要求输出目录不存在或为空
        target_dir = os.path.join(workdir, "run")
        cmd = [self.binary, "--page", url, target_dir, "--solve", "--fingerprint", self.profile]
        if want in ("turnstile", "recaptcha_v3"):
            if not sitekey:
                raise SolveError(ErrorCode.INVALID_REQUEST, f"want={want} 需要 sitekey", stage="validate")
            cmd += ["--sitekey", sitekey, "--blank-page"]
            if action:
                cmd += ["--action", action]
            if cdata:
                cmd += ["--cdata", cdata]
        if proxy:
            cmd += ["--proxy", proxy]
        cmd += self.extra_args

        t0 = time.monotonic()
        elapsed = 0.0
        try:
            proc = subprocess.run(
                cmd,
                capture_output=True,
                text=True,
                timeout=min(self.timeout, max(5.0, timeout + 30.0)),
            )
        except subprocess.TimeoutExpired as e:
            raise SolveError(
                ErrorCode.TIMEOUT,
                f"cfsolve 超时（>{self.timeout:.0f}s）",
                stage="wait",
                hint="提高 --cfsolve-timeout，或换用浏览器引擎",
            ) from e
        except OSError as e:
            raise SolveError(
                ErrorCode.NOT_CONFIGURED,
                f"无法执行 cfsolve：{e}",
                stage="admit",
                hint="确认 --cfsolve-bin 指向可执行文件且有执行权限",
            ) from e
        finally:
            elapsed = round(time.monotonic() - t0, 2)
            shutil.rmtree(workdir, ignore_errors=True)

        stdout = (proc.stdout or "").strip()
        stderr = (proc.stderr or "").strip()
        if proc.returncode != 0:
            raise classify(stderr or stdout, proc.returncode)

        first = stdout.splitlines()[0].strip() if stdout else ""
        if not first:
            raise SolveError(
                ErrorCode.UNSOLVED, "cfsolve 没有输出任何结果", stage="wait",
                hint="看它的 stderr 进度日志（本后端会把它记进 last_error）",
            )

        if first.startswith("cf_clearance="):
            clearance = first.split("=", 1)[1].strip()
            cookie_list = [{
                "name": "cf_clearance", "value": clearance, "domain": "", "path": "/",
                "expires": -1, "http_only": True, "secure": True, "same_site": "",
            }]
            # cfsolve 只在 stdout 打印 token，不告诉我们 cookie 的真正到期时间 ⇒ 用名义值。
            # 但**绝不能返回 0**：0 会让 Go 侧 `expiresAt()` 立刻判过期、服务端缓存也直接删，
            # 等于把整套缓存关掉 —— 每次回放都要再付一次 18s 纯协议求解。
            ttl = derive_ttl(cookie_list, "cf_clearance", default=self.default_ttl,
                             max_ttl=self.default_ttl)
            if ttl <= 0:
                raise SolveError(
                    ErrorCode.UNSOLVED, "cfsolve 拿到的 cf_clearance 已过期，不返回", stage="wait",
                    hint="检查本机时钟；持续出现说明 profile 与环境不匹配，需重录 profile",
                )
            return {
                "ok": True, "solved": True, "want": "clearance",
                "cf_clearance": clearance,
                "user_agent": self.user_agent(),
                "cookies": {"cf_clearance": clearance},
                "cookie_list": cookie_list,
                "expires_in": ttl, "expires_at": time.time() + ttl,
                "elapsed": elapsed, "cached": False, "cacheable": True,
                "egress_id": self.egress_id, "backend": self.name(),
            }

        # 名义寿命统一查 challenges.NOMINAL_TTL，别再硬拷贝数字（否则下次调寿命又会漏一处）
        try:
            from challenges import NOMINAL_TTL as _NOMINAL, Want as _Want
        except ImportError:  # 包导入
            from .challenges import NOMINAL_TTL as _NOMINAL, Want as _Want
        nominal = int(_NOMINAL.get(_Want.parse(want), 120))

        return {
            "ok": True, "solved": True, "want": want,
            "token": first,
            "token_field": "cf-turnstile-response" if want == "turnstile" else "g-recaptcha-response",
            "user_agent": self.user_agent(),
            "cookies": {}, "cookie_list": [],
            # 一次性 token 不进缓存，但**字段仍要自洽**：expires_at=0 违反本仓库自己写下的
            # 不变量（backends.py 的接口纪律："expires_at = 0 会让 Go 侧立刻判过期"）。
            # 独立审查在第四处发现同一个 bug 复发，所以这里给真实时间戳。
            "expires_in": nominal,
            "expires_at": time.time() + nominal,
            "elapsed": elapsed, "cached": False, "cacheable": False,
            "egress_id": self.egress_id, "backend": self.name(),
        }


def classify(text: str, code: int) -> SolveError:
    """把 cfsolve 的错误映射到我们的错误码。

    输入是 CLI stderr。判据全部取自 `vendor/cfsolve/src` 里各变体**可达的 Display 文案**
    （CLI 返回 anyhow::Result，Rust 打印 `Error: {Display}` + cause 链）与证据里的真实
    stderr（`evidence/R-3-20261111.json`：`page has no .cf-turnstile container`）。
    变体名（`Rejected { .. }`）不会出现在输出里，不作为判据。
    文本启发式分不清的情形回退 `unsolved` 且不承诺可重试。
    """
    low = (text or "").lower()
    # cfsolve 在求解前会往 stderr 打进度行（如
    # "…answered HTTP 403 Forbidden with a challenge page; running its orchestrator"），
    # 它同样命中 Challenged 的关键字。判据只看最后一条**行首** `Error:` 之后的内容
    # （Rust 打印 `Error: {Display}` + `Caused by:` 链）；没有该行时保留全文，
    # 但进度行不参与 Blocked 判定，最终兜底见函数末尾。
    # 注意不能按 rfind("error:") 切：消息本身可能含 "dns error:" 这类子串。
    lines = low.splitlines()
    starts = [i for i, line in enumerate(lines) if line.lstrip().startswith("error:")]
    structured = bool(starts)
    if starts:
        low = "\n".join(lines[starts[-1]:])
    progress = not structured and "running its orchestrator" in low

    if "without a challenge page" in low or "no .cf-turnstile container" in low:
        # 后者是真实 stderr（steamdb/udemy/quora 对该 persona 不弹挑战），
        # 文档结论是"不是失败，是没有可解的挑战"，不能推成"升级 cfsolve"。
        return SolveError(ErrorCode.UNSOLVED, "该页没有 Cloudflare 挑战（NotChallenged）", stage="wait",
                          hint="确认目标确实有盾；纯协议后端只在有挑战时才有意义",
                          retryable=False)
    if "with a challenge page" in low and "clear it" in low:
        return SolveError(ErrorCode.UNSOLVED, "目标返回的是挑战页而不是 widget（Challenged）", stage="wait",
                          hint="先清挑战：换后端或等待后用 want=clearance 重解；重试同一 widget 请求没有意义",
                          retryable=False)   # 原样重试必然再拿到挑战页；按 hint 清掉后再单独发起
    if ("reading fingerprint" in low or "reading stored answers" in low
            or "no numeric `hardwareconcurrency`" in low or "renders no widget" in low):
        return SolveError(ErrorCode.NOT_CONFIGURED, "cfsolve profile 或参数无效（Config）", stage="admit",
                          hint="重录 profile（capture-proxy）或检查 --cfsolve-profile / --sitekey 参数",
                          retryable=False)
    if ("timed out" in low or "timeout" in low or "dns" in low or "tls" in low
            or "connection" in low or "connect" in low or "network" in low
            or "unexpected eof" in low or "reset by peer" in low):
        return SolveError(ErrorCode.TRANSPORT, f"网络错误：{text[-200:]}", stage="navigate",
                          retryable=True)
    if "page has no" in low or "no embedded program" in low or "unsupported" in low:
        return SolveError(ErrorCode.UNSOLVED, "cfsolve 不支持这个页面或新版挑战（Unsupported）", stage="wait",
                          hint="升级 cfsolve 或换浏览器后端；同一 profile 重试不会变",
                          retryable=False)
    if ("answered http" in low and not progress) or "blocked" in low:
        return SolveError(ErrorCode.UNSOLVED, "站点直接返回错误页（Blocked），不是挑战", stage="wait",
                          hint="这是 IP/账号级封禁，换出口比换方案有效",
                          retryable=False)
    if ("response saved" in low or "without the page" in low
            or "challenge did not complete" in low):
        # Rejected 的 Display 就是这几句（session/channel.rs、challenge_page.rs、widget.rs）；
        # README 规定可重试（换 profile 再解）
        return SolveError(ErrorCode.UNSOLVED, "Cloudflare 拒收这次解答（Rejected）", stage="wait",
                          hint="profile 可能过期：用 capture-proxy 重新录一份",
                          retryable=True)
    if not structured and len(lines) > 1 and low.strip():
        # 多行输出、无结构化错误、也没命中任何已知标记：按崩溃/被杀处理，
        # 不要拿进度行当目标站的防护结论。
        return SolveError(
            ErrorCode.UNSOLVED,
            f"cfsolve 异常退出且无结构化错误（exit={code}）：{text.strip()[-120:]}",
            stage="wait",
            hint="看 stderr 尾部确认是否为崩溃/被杀；这不是目标站的防护结论",
            retryable=True,
        )
    return SolveError(ErrorCode.UNSOLVED, f"cfsolve 失败（exit={code}）：{text[-200:]}", stage="wait",
                      retryable=False)
