"""多方案（引擎 / 纯协议后端）测试 —— 全部离线。

跑法：python -m pytest tests/test_strategies.py -q
"""

from __future__ import annotations

import json
import subprocess
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "solver"))

import cfsolve_backend as cfb  # noqa: E402
import engines as eng  # noqa: E402
from errors import ErrorCode, SolveError  # noqa: E402

UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 Safari/604.1"


# ── 引擎白名单与预检 ────────────────────────────────
@pytest.mark.parametrize("raw,expected", [
    (None, eng.Engine.CAMOUFOX), ("", eng.Engine.CAMOUFOX),
    ("camoufox", eng.Engine.CAMOUFOX), (" cloakbrowser ", eng.Engine.CLOAKBROWSER),
    ("patchright", eng.Engine.PATCHRIGHT),
])
def test_engine_parse(raw, expected):
    assert eng.Engine.parse(raw) is expected


def test_unknown_engine_rejected():
    with pytest.raises(ValueError) as ei:
        eng.Engine.parse("selenium")
    assert "未知 engine" in str(ei.value)


def test_preflight_camoufox_ok():
    eng.preflight(eng.Engine.CAMOUFOX)          # 本机已装 camoufox


@pytest.mark.parametrize("missing", [eng.Engine.CLOAKBROWSER, eng.Engine.PATCHRIGHT])
def test_preflight_missing_engine_gives_install_hint(missing):
    """缺依赖必须给出可执行的安装命令，而不是等第一次求解才炸。"""
    try:
        eng.preflight(missing)
    except SolveError as e:
        assert e.code is ErrorCode.NOT_CONFIGURED
        assert e.hint and ("pip install" in e.hint)
    else:
        pytest.skip(f"{missing.value} 本机已安装，跳过缺失场景")


def test_build_factory_returns_callable_for_each_engine():
    for e in eng.Engine:
        assert callable(eng.build_factory(e))


# ── 纯协议后端（cfsolve）────────────────────────────
def _profile(tmp_path) -> Path:
    p = tmp_path / "profile.json"
    p.write_text(json.dumps({
        "engine": "webkit",
        "transport": {"headers": {"User-Agent": UA}},
        "browser": {"inner_width": 390, "inner_height": 844},
        "answers": [], "challenge_page_answers": [],
    }), encoding="utf-8")
    return p


def _backend(tmp_path, binary="/bin/challenge") -> cfb.CfsolveBackend:
    return cfb.CfsolveBackend(binary, str(_profile(tmp_path)))


def test_backend_not_configured_when_binary_missing(tmp_path):
    b = _backend(tmp_path, binary=str(tmp_path / "nope"))
    assert b.is_configured() is False
    with pytest.raises(SolveError) as ei:
        b.solve("https://example.com/", 30)
    assert ei.value.code is ErrorCode.NOT_CONFIGURED


def test_backend_not_configured_when_profile_missing(tmp_path):
    binp = tmp_path / "challenge"
    binp.write_text("x", encoding="utf-8")
    b = cfb.CfsolveBackend(str(binp), str(tmp_path / "missing.json"))
    assert b.is_configured() is False


def test_user_agent_read_from_profile(tmp_path):
    assert _backend(tmp_path).user_agent() == UA


def _patch_run(monkeypatch, *, stdout="", stderr="", code=0):
    captured = {}

    def fake_run(cmd, **kwargs):
        captured["cmd"] = cmd
        return subprocess.CompletedProcess(cmd, code, stdout, stderr)

    monkeypatch.setattr(cfb.subprocess, "run", fake_run)
    return captured


def test_backend_parses_clearance_and_passes_expected_args(tmp_path, monkeypatch):
    binp = tmp_path / "challenge"
    binp.write_text("x", encoding="utf-8")
    b = cfb.CfsolveBackend(str(binp), str(_profile(tmp_path)))
    captured = _patch_run(monkeypatch, stdout="cf_clearance=ABC123\n", stderr="progress")

    out = b.solve("https://example.com/", timeout=30)

    assert out["ok"] and out["want"] == "clearance" and out["cf_clearance"] == "ABC123"
    assert out["user_agent"] == UA, "回放必须用 profile 里的 UA"
    assert out["cacheable"] is True
    cmd = captured["cmd"]
    assert cmd[0] == str(binp) and "--solve" in cmd and "--fingerprint" in cmd
    assert "https://example.com/" in cmd and "--page" in cmd
    assert "--sitekey" not in cmd, "普通挑战页不应带 sitekey"


def test_backend_widget_mode_adds_sitekey_and_blank_page(tmp_path, monkeypatch):
    binp = tmp_path / "challenge"
    binp.write_text("x", encoding="utf-8")
    b = cfb.CfsolveBackend(str(binp), str(_profile(tmp_path)))
    captured = _patch_run(monkeypatch, stdout="TOKEN-XYZ\n")

    out = b.solve("https://example.com/login", timeout=30, want="turnstile",
                  sitekey="0xAAA", action="login")

    assert out["token"] == "TOKEN-XYZ" and out["want"] == "turnstile"
    assert out["cacheable"] is False, "一次性 token 不可缓存"
    assert out["token_field"] == "cf-turnstile-response"
    cmd = captured["cmd"]
    assert "--sitekey" in cmd and "0xAAA" in cmd and "--blank-page" in cmd
    assert "--action" in cmd and "login" in cmd


def test_backend_widget_requires_sitekey(tmp_path, monkeypatch):
    binp = tmp_path / "challenge"
    binp.write_text("x", encoding="utf-8")
    b = cfb.CfsolveBackend(str(binp), str(_profile(tmp_path)))
    _patch_run(monkeypatch, stdout="X\n")
    with pytest.raises(SolveError) as ei:
        b.solve("https://example.com/", 30, want="turnstile")
    assert ei.value.code is ErrorCode.INVALID_REQUEST


@pytest.mark.parametrize("stderr,expected", [
    ("Error: NotChallenged", ErrorCode.UNSOLVED),
    ("Blocked by site", ErrorCode.UNSOLVED),
    ("Rejected by Cloudflare", ErrorCode.UNSOLVED),
    ("Network error: connection refused", ErrorCode.TRANSPORT),
    ("weird failure", ErrorCode.UNSOLVED),
])
def test_backend_classifies_errors(stderr, expected):
    err = cfb.classify(stderr, 1)
    assert err.code is expected


def test_backend_nonzero_exit_raises_classified(tmp_path, monkeypatch):
    binp = tmp_path / "challenge"
    binp.write_text("x", encoding="utf-8")
    b = cfb.CfsolveBackend(str(binp), str(_profile(tmp_path)))
    _patch_run(monkeypatch, stderr="Error: POST returned HTTP 403 Forbidden; response saved", code=3)
    with pytest.raises(SolveError) as ei:
        b.solve("https://example.com/", 30)
    assert ei.value.code is ErrorCode.UNSOLVED
    assert "Rejected" in ei.value.hint or "profile" in ei.value.hint


def test_backend_timeout_maps_to_timeout_code(tmp_path, monkeypatch):
    binp = tmp_path / "challenge"
    binp.write_text("x", encoding="utf-8")
    b = cfb.CfsolveBackend(str(binp), str(_profile(tmp_path)), timeout=5)

    def boom(cmd, **kwargs):
        raise subprocess.TimeoutExpired(cmd, 1)

    monkeypatch.setattr(cfb.subprocess, "run", boom)
    with pytest.raises(SolveError) as ei:
        b.solve("https://example.com/", 30)
    assert ei.value.code is ErrorCode.TIMEOUT


def test_backend_empty_output_is_unsolved(tmp_path, monkeypatch):
    binp = tmp_path / "challenge"
    binp.write_text("x", encoding="utf-8")
    b = cfb.CfsolveBackend(str(binp), str(_profile(tmp_path)))
    _patch_run(monkeypatch, stdout="", code=0)
    with pytest.raises(SolveError) as ei:
        b.solve("https://example.com/", 30)
    assert ei.value.code is ErrorCode.UNSOLVED


# ── 路由：纯协议优先，失败回落浏览器 ────────────────
def test_router_prefers_pure_protocol_then_falls_back():
    import backends as be

    class Fake(cfb.CfsolveBackend):
        def __init__(self, name, *, fail=None, out=None):
            self._name, self._fail, self._out = name, fail, out

        def name(self):
            return self._name

        def is_configured(self):
            return True

        def solve(self, url, timeout, force=False, **kw):
            if self._fail:
                raise SolveError(self._fail, "nope", stage="wait")
            return dict(self._out or {"ok": True, "solved": True, "cf_clearance": "X", "user_agent": "UA"})

    pure = Fake("cfsolve", fail=ErrorCode.UNSOLVED)
    browser = Fake("camoufox", out={"ok": True, "solved": True, "cf_clearance": "FROM-BROWSER", "user_agent": "UA"})
    out = be.BackendRouter([pure, browser]).solve("https://e.com/", 10)
    assert out["backend"] == "camoufox"
    assert out["attempts"][0]["error_code"] == "unsolved"


# ── pydoll 后端（零 WebDriver 的 CDP 直连）────────────────
import pydoll_backend as pdb  # noqa: E402


def test_pydoll_not_configured_without_chrome():
    b = pdb.PydollBackend(str("Z:/no/such/chrome.exe"))
    assert b.is_configured() is False
    with pytest.raises(SolveError) as ei:
        b.solve("https://e.com/", 30)
    assert ei.value.code is ErrorCode.NOT_CONFIGURED


def test_pydoll_rejects_token_wants():
    """pydoll 后端只拿 cookie 类产物；一次性 token 要交给浏览器引擎。"""
    b = pdb.PydollBackend()
    b.chrome_path = "C:/x/chrome.exe"      # 绕过 is_configured 的前置检查
    with pytest.raises(SolveError) as ei:
        b.solve("https://e.com/", 30, want="turnstile", sitekey="k")
    assert ei.value.code is ErrorCode.NOT_CONFIGURED
    assert "cookie" in ei.value.message


def test_cookie_kv_handles_dict_and_object():
    d = {"name": "cf_clearance", "value": "V", "domain": ".e.com", "httpOnly": True}
    assert pdb._cookie_kv(d)["name"] == "cf_clearance"

    class Obj:
        name = "n"
        value = "v"
        domain = ".e.com"
        path = "/"
        expires = -1
        http_only = True
        secure = True
        same_site = "None"

    kv = pdb._cookie_kv(Obj())
    assert kv["name"] == "n" and kv["httpOnly"] is True


def test_find_chrome_explicit_invalid_returns_empty(tmp_path):
    assert pdb.find_chrome(str(tmp_path / "nope.exe")) == ""


def test_find_chrome_uses_explicit_when_present(tmp_path):
    fake = tmp_path / "chrome.exe"
    fake.write_text("x", encoding="utf-8")
    assert pdb.find_chrome(str(fake)) == str(fake)


# ── X2：凭证 TTL 必须真实（否则 Go 侧每次回放都重解）────────────────
def test_cfsolve_clearance_has_real_ttl(tmp_path, monkeypatch):
    """回归：cfsolve 曾返回 expires_in=0/expires_at=0 ⇒ 客户端与服务端缓存同时失效。"""
    import time

    binp = tmp_path / "challenge"
    binp.write_text("x", encoding="utf-8")
    b = cfb.CfsolveBackend(str(binp), str(_profile(tmp_path)))
    _patch_run(monkeypatch, stdout="cf_clearance=ABC123\n")

    out = b.solve("https://example.com/", timeout=30)

    assert out["expires_in"] > 0, "expires_in=0 会让 Go 侧 expiresAt() 立刻判过期"
    assert out["expires_at"] > time.time(), "expires_at 必须是绝对时间戳且在未来"
    assert out["cacheable"] is True
    # 名义值来自 DEFAULT_COOKIE_TTL（cfsolve 不告诉我们真实到期时间，这是显式假设）
    assert out["expires_in"] == cfb.DEFAULT_COOKIE_TTL


def test_pydoll_clearance_has_real_ttl(monkeypatch, tmp_path):
    """回归：pydoll 曾返回 expires_in=0/expires_at=0 ⇒ 每次回放都重开一次 Chrome。"""
    import sys
    import time
    import types

    class _CM:
        async def __aenter__(self):
            return self

        async def __aexit__(self, *a):
            return False

    class FakeTab:
        async def go_to(self, url, timeout=None):
            return None

        def expect_cloudflare_turnstile(self, **kw):
            return _CM()

        async def get_cookies(self):
            return [{"name": "cf_clearance", "value": "PC", "domain": ".e.com", "path": "/",
                     "expires": time.time() + 900, "httpOnly": True, "secure": True,
                     "sameSite": "None"}]

        async def execute_script(self, js):
            return {"result": {"result": {"value": "Firefox/156"}}}

    class FakeChrome:
        def __init__(self, options=None):
            self.options = options

        async def __aenter__(self):
            return self

        async def __aexit__(self, *a):
            return False

        async def start(self):
            return FakeTab()

    class FakeOptions:
        def __init__(self):
            self.headless = False
            self.binary_location = ""
            self.start_timeout = 0
            self.webrtc_leak_protection = False

        def add_argument(self, *a):
            pass

    pkg = types.ModuleType("pydoll")
    browser_mod = types.ModuleType("pydoll.browser")
    browser_mod.Chrome = FakeChrome
    options_mod = types.ModuleType("pydoll.browser.options")
    options_mod.ChromiumOptions = FakeOptions
    browser_mod.options = options_mod
    pkg.browser = browser_mod
    for name, mod in (("pydoll", pkg), ("pydoll.browser", browser_mod),
                      ("pydoll.browser.options", options_mod)):
        monkeypatch.setitem(sys.modules, name, mod)

    chrome = tmp_path / "chrome.exe"
    chrome.write_text("x", encoding="utf-8")
    b = pdb.PydollBackend(str(chrome))
    assert b.is_configured() is True

    out = b.solve("https://e.com/", 30)

    assert out["cf_clearance"] == "PC" and out["user_agent"] == "Firefox/156"
    assert out["expires_in"] > 0 and out["expires_at"] > time.time(), \
        "expires_at=0 会让 Go 侧立刻判过期，导致每次回放都重新开一次 Chrome"
    # 真实 expires 只剩 ~900s，应被如实取用（而不是拍成默认 1500）
    assert 800 <= out["expires_in"] <= 900


def _install_fake_pydoll(monkeypatch, tmp_path, cookie_pages, go_to_error=None, record=None):
    """装一个假 pydoll：`cookie_pages` 是逐次 get_cookies() 的返回队列（末项重复）。"""
    import sys
    import types

    class _CM:
        async def __aenter__(self):
            return self

        async def __aexit__(self, *a):
            return False

    class FakeTab:
        def __init__(self):
            self.polls = 0

        async def go_to(self, url, timeout=None):
            if record is not None:
                record["go_to_timeout"] = timeout
            if go_to_error is not None:
                raise go_to_error
            return None

        def expect_cloudflare_turnstile(self, **kw):
            if record is not None:
                record["wait"] = kw.get("time_to_wait_captcha")
            return _CM()

        async def get_cookies(self):
            page = cookie_pages[min(self.polls, len(cookie_pages) - 1)]
            self.polls += 1
            return page

        async def execute_script(self, js):
            return {"result": {"result": {"value": "Chrome/156"}}}

    class FakeChrome:
        def __init__(self, options=None):
            self.options = options

        async def __aenter__(self):
            return self

        async def __aexit__(self, *a):
            return False

        async def start(self):
            return FakeTab()

    class FakeOptions:
        def __init__(self):
            self.headless = False
            self.binary_location = ""
            self.start_timeout = 0
            self.webrtc_leak_protection = False

        def add_argument(self, *a):
            pass

    pkg = types.ModuleType("pydoll")
    browser_mod = types.ModuleType("pydoll.browser")
    browser_mod.Chrome = FakeChrome
    options_mod = types.ModuleType("pydoll.browser.options")
    options_mod.ChromiumOptions = FakeOptions
    browser_mod.options = options_mod
    pkg.browser = browser_mod
    for name, mod in (("pydoll", pkg), ("pydoll.browser", browser_mod),
                      ("pydoll.browser.options", options_mod)):
        monkeypatch.setitem(sys.modules, name, mod)
    chrome = tmp_path / "chrome.exe"
    chrome.write_text("x", encoding="utf-8")
    return str(chrome)


def test_pydoll_polls_for_late_cookie_after_turnstile(monkeypatch, tmp_path):
    """回归：点击后 cf_clearance 约 3s 才下发，立刻读会把成功误报成 UNSOLVED。"""
    import time

    late = [{"name": "cf_clearance", "value": "PC", "domain": ".e.com", "path": "/",
             "expires": time.time() + 900, "httpOnly": True, "secure": True, "sameSite": "None"}]
    chrome = _install_fake_pydoll(monkeypatch, tmp_path, [[], [], late])
    monkeypatch.setattr(pdb, "COOKIE_GRACE", 0.3)
    monkeypatch.setattr(pdb, "COOKIE_POLL_INTERVAL", 0.01)

    out = pdb.PydollBackend(chrome).solve("https://e.com/", 30)

    assert out["cf_clearance"] == "PC"


def test_pydoll_gives_up_after_cookie_grace(monkeypatch, tmp_path):
    """cookie 一直不来时不能在宽限期外死等。"""
    chrome = _install_fake_pydoll(monkeypatch, tmp_path, [[{"name": "AWSALB", "value": "x"}]])
    monkeypatch.setattr(pdb, "COOKIE_GRACE", 0.03)
    monkeypatch.setattr(pdb, "COOKIE_POLL_INTERVAL", 0.01)

    with pytest.raises(SolveError) as ei:
        pdb.PydollBackend(chrome).solve("https://e.com/", 30)

    assert ei.value.code is ErrorCode.UNSOLVED


def test_pydoll_skips_grace_wait_when_turnstile_flow_fails(monkeypatch, tmp_path):
    """Turnstile 上下文抛错（如 go_to 超时）时不再等满 COOKIE_GRACE。"""
    import time

    chrome = _install_fake_pydoll(monkeypatch, tmp_path,
                                  [[{"name": "AWSALB", "value": "x"}]],
                                  go_to_error=RuntimeError("boom"))
    monkeypatch.setattr(pdb, "COOKIE_GRACE", 5.0)
    monkeypatch.setattr(pdb, "COOKIE_POLL_INTERVAL", 0.5)
    t0 = time.monotonic()

    with pytest.raises(SolveError) as ei:
        pdb.PydollBackend(chrome).solve("https://e.com/", 30)

    assert ei.value.code is ErrorCode.UNSOLVED
    assert time.monotonic() - t0 < 1.0


def test_pydoll_grace_capped_by_caller_timeout(monkeypatch, tmp_path):
    """宽限不能把总时长拖过调用方 timeout。"""
    import time

    chrome = _install_fake_pydoll(monkeypatch, tmp_path, [[{"name": "AWSALB", "value": "x"}]])
    monkeypatch.setattr(pdb, "COOKIE_GRACE", 5.0)
    monkeypatch.setattr(pdb, "COOKIE_POLL_INTERVAL", 0.01)
    t0 = time.monotonic()

    with pytest.raises(SolveError) as ei:
        pdb.PydollBackend(chrome).solve("https://e.com/", 0.05)

    assert ei.value.code is ErrorCode.UNSOLVED
    assert time.monotonic() - t0 < 1.0


def test_pydoll_reserves_cookie_grace_out_of_nav_wait(monkeypatch, tmp_path):
    """默认 timeout=45：导航等待必须扣掉 COOKIE_GRACE，否则晚到 cookie 的宽限为 0。"""
    import time

    late = [{"name": "cf_clearance", "value": "PC", "domain": ".e.com", "path": "/",
             "expires": time.time() + 900}]
    rec: dict = {}
    chrome = _install_fake_pydoll(monkeypatch, tmp_path, [[], late], record=rec)
    monkeypatch.setattr(pdb, "COOKIE_GRACE", 10.0)
    monkeypatch.setattr(pdb, "COOKIE_POLL_INTERVAL", 0.01)

    t0 = time.monotonic()
    out = pdb.PydollBackend(chrome, wait=45.0).solve("https://e.com/", 45.0)
    elapsed = time.monotonic() - t0

    assert out["cf_clearance"] == "PC"
    assert rec["wait"] == pytest.approx(35.0), f"导航等待 {rec['wait']}s 应扣掉 COOKIE_GRACE 的 10s 宽限"
    assert rec["go_to_timeout"] == 35000
    assert 0.01 <= elapsed < 45.0


# ── X3：后端必须如实回报"本进程的出口标识" ──────────────────
def test_cfsolve_reports_configured_egress_id(tmp_path, monkeypatch):
    """写死 "cfsolve" 会让出口校验形同虚设：凭证的 egress_id 必须能被 Go 侧拿去选代理。"""
    binp = tmp_path / "challenge"
    binp.write_text("x", encoding="utf-8")
    b = cfb.CfsolveBackend(str(binp), str(_profile(tmp_path)), egress_id="ip:203.0.113.7")
    _patch_run(monkeypatch, stdout="cf_clearance=ABC\n")
    out = b.solve("https://example.com/", timeout=30)
    assert out["egress_id"] == "ip:203.0.113.7"
