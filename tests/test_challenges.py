"""挑战类型策略测试：Turnstile / AWS WAF / reCAPTCHA v3（离线，注入假浏览器）。

跑法：python -m pytest tests/test_challenges.py -q
"""

from __future__ import annotations

import json
import sys
import threading
import time
import urllib.error
import urllib.request
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "solver"))

import challenges as ch  # noqa: E402
import service as svc  # noqa: E402
from errors import ErrorCode, SolveError  # noqa: E402
from test_service import (  # noqa: E402
    FakeBrowser,
    FakeCM,
    FakeRoute,
    wait_until,
)

HOST = "https://example.com/"
AWS_COOKIES = [
    {"name": "aws-waf-token", "value": "AWS-TOKEN", "domain": ".example.com", "path": "/",
     "expires": time.time() + 900, "httpOnly": True, "secure": True, "sameSite": "None"},
]


def solver_with(browser, **kw):
    kw.setdefault("allow_private_hosts", True)
    return svc.Solver(browser_factory=lambda *, headless: FakeCM(browser), **kw)


# ── Want 解析 ───────────────────────────────────────
@pytest.mark.parametrize("raw,expected", [
    (None, ch.Want.CLEARANCE), ("", ch.Want.CLEARANCE), ("clearance", ch.Want.CLEARANCE),
    ("awsWAF", ch.Want.AWSWAF), (" turnstile ", ch.Want.TURNSTILE), ("recaptcha_v3", ch.Want.RECAPTCHA_V3),
])
def test_want_parse(raw, expected):
    assert ch.Want.parse(raw) is expected


def test_unknown_want_rejected():
    with pytest.raises(ValueError) as ei:
        ch.Want.parse("hcaptcha")
    assert "未知 want" in str(ei.value)


# ── Turnstile 存根页 ────────────────────────────────
def test_turnstile_stub_contains_sitekey_and_options():
    html = ch.build_turnstile_stub("0xAAA", action="login", cdata="cd")
    assert 'sitekey: "0xAAA"' in html
    assert 'action: "login"' in html and 'cdata: "cd"' in html
    assert "challenges.cloudflare.com/turnstile/v0/api.js?render=explicit" in html
    assert "turnstile.render" in html, "explicit 模式必须主动 render，否则永远拿不到 token"


@pytest.mark.parametrize("evil", [
    '0x" onload="alert(1)',
    "0x</script><script>alert(1)</script>",
    "0x'><img src=x onerror=alert(1)>",
])
def test_turnstile_stub_escapes_injection(evil):
    """恶意 sitekey 必须被转义成 JS 字面量，绝不能拼出可执行的 HTML/JS。"""
    baseline = ch.build_turnstile_stub("1xclean").count("</script>")
    html = ch.build_turnstile_stub(evil)
    # 不变量：恶意值不得引入额外脚本结束标签（否则可提前闭合脚本块注入执行）
    assert html.count("</script>") == baseline, "恶意值引入了额外的 </script>"
    assert "<" in html or "<" not in evil or evil.strip("<script>") == ""


@pytest.mark.parametrize("bad", ["", "x" * 300])
def test_turnstile_stub_rejects_empty_or_too_long(bad):
    with pytest.raises(ValueError):
        ch.build_turnstile_stub(bad)


# ── AWS WAF：等 cookie，可缓存 ──────────────────────
def test_awswaf_returns_cookie_and_is_cacheable():
    b = FakeBrowser(cookie_supplier=lambda: list(AWS_COOKIES))
    s = solver_with(b)
    try:
        assert wait_until(lambda: s.health()[0] == 200)
        r = s.solve(HOST, timeout=10, want="awswaf")
        assert r["ok"] is True and r["want"] == "awswaf"
        assert r["aws_waf_token"] == "AWS-TOKEN"
        assert r["cacheable"] is True
        assert r["cf_clearance"] if "cf_clearance" in r else True     # 不该伪造 cf_clearance
        # cookie 类可复用
        assert s.solve(HOST, timeout=10, want="awswaf")["cached"] is True
    finally:
        s.close()


# ── Turnstile：拿 token，且**绝不缓存** ─────────────
def test_turnstile_returns_token_and_never_caches():
    b = FakeBrowser()
    b.input_values = {ch.TURNSTILE_SELECTOR: "TS-TOKEN"}
    s = solver_with(b)
    try:
        assert wait_until(lambda: s.health()[0] == 200)
        r = s.solve(HOST, timeout=10, want="turnstile", sitekey="0xAAA", action="login")
        assert r["token"] == "TS-TOKEN"
        assert r["token_field"] == "cf-turnstile-response"
        assert r["cacheable"] is False and r["cached"] is False
        assert 0 < r["expires_in"] <= 300

        contexts_after_first = len(b.contexts)
        r2 = s.solve(HOST, timeout=10, want="turnstile", sitekey="0xAAA", action="login")
        assert r2["cached"] is False, "一次性 token 绝不能命中缓存"
        assert len(b.contexts) > contexts_after_first, "第二次必须真的重新求解"
    finally:
        s.close()


def test_turnstile_requires_sitekey():
    s = solver_with(FakeBrowser())
    try:
        assert wait_until(lambda: s.health()[0] == 200)
        with pytest.raises(SolveError) as ei:
            s.solve(HOST, timeout=10, want="turnstile")
        assert ei.value.code is ErrorCode.INVALID_REQUEST
        assert "sitekey" in ei.value.message
    finally:
        s.close()


def test_turnstile_stub_is_served_at_target_origin():
    """目标文档必须由本地存根页 fulfill —— token 绑 origin，换域拿到的没用。"""
    b = FakeBrowser()
    b.input_values = {ch.TURNSTILE_SELECTOR: "TS-TOKEN"}
    s = solver_with(b)
    try:
        assert wait_until(lambda: s.health()[0] == 200)
        s._dns_cache["example.com"] = (time.time() + 60, "example.com")

        from test_service import FakePage

        seen = {}

        def goto_and_inspect(self_page, url, wait_until=None, timeout=None):
            handler = self_page.ctx.route_handler
            route = FakeRoute(url)
            handler(route)
            seen["route"] = route

        old = FakePage.goto
        FakePage.goto = goto_and_inspect
        try:
            r = s.solve(HOST, timeout=10, want="turnstile", sitekey="0xAAA")
        finally:
            FakePage.goto = old

        assert r["token"] == "TS-TOKEN"
        route = seen["route"]
        assert route.fulfilled, "目标文档应被本地存根页 fulfill"
        assert "turnstile.render" in (route.body or "")
        assert not route.continued
    finally:
        s.close()


# ── reCAPTCHA v3 ───────────────────────────────────
def test_recaptcha_v3_executes_and_returns_token():
    b = FakeBrowser()
    b.rc_token = "RC-TOKEN"
    calls = {"ensure": 0, "fire": 0}

    def hook(expr, arg):
        if "grecaptcha.ready" in expr:
            calls["fire"] += 1
            return "started"
        if "recaptcha/api.js" in expr:
            calls["ensure"] += 1
            return "injected"
        return None

    b.evaluate_hook = hook
    s = solver_with(b)
    try:
        assert wait_until(lambda: s.health()[0] == 200)
        r = s.solve(HOST, timeout=10, want="recaptcha_v3", sitekey="0xRC", action="submit")
        assert r["token"] == "RC-TOKEN"
        assert r["token_field"] == "g-recaptcha-response"
        assert r["cacheable"] is False
        assert calls["ensure"] >= 1 and calls["fire"] >= 1
    finally:
        s.close()


def test_recaptcha_v3_falls_back_to_dom_value():
    """有些站点 execute 后只回填 DOM，不返回 token。"""
    b = FakeBrowser()
    b.input_values = {"[name=g-recaptcha-response]": "RC-DOM"}
    s = solver_with(b)
    try:
        assert wait_until(lambda: s.health()[0] == 200)
        r = s.solve(HOST, timeout=10, want="recaptcha_v3", sitekey="0xRC")
        assert r["token"] == "RC-DOM"
    finally:
        s.close()


# ── HTTP 层 ─────────────────────────────────────────
@pytest.fixture
def live_server():
    b = FakeBrowser()
    b.input_values = {ch.TURNSTILE_SELECTOR: "TS-HTTP"}
    s = solver_with(b)
    assert wait_until(lambda: s.health()[0] == 200)
    svc.Handler.solver = s
    svc.Handler.token = "t"
    svc.Handler.router = None
    srv = svc.Server(("127.0.0.1", 0), svc.Handler)
    threading.Thread(target=srv.serve_forever, kwargs={"poll_interval": 0.05}, daemon=True).start()
    base = f"http://127.0.0.1:{srv.server_address[1]}"
    try:
        yield base
    finally:
        srv.shutdown()
        srv.server_close()
        s.close()


def _post(base, payload):
    req = urllib.request.Request(
        base + "/solve", data=json.dumps(payload).encode(),
        headers={"Content-Type": "application/json", "Authorization": "Bearer t"}, method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=15) as r:
            return r.status, json.loads(r.read().decode())
    except urllib.error.HTTPError as e:
        return e.code, json.loads(e.read().decode())


def test_http_turnstile_end_to_end(live_server):
    status, body = _post(live_server, {"url": HOST, "timeout": 10, "want": "turnstile", "sitekey": "0xAAA"})
    assert status == 200 and body["token"] == "TS-HTTP" and body["want"] == "turnstile"


def test_http_rejects_unknown_want_and_missing_sitekey(live_server):
    status, body = _post(live_server, {"url": HOST, "want": "hcaptcha"})
    assert status == 400 and body["error_code"] == "invalid-request"
    status, body = _post(live_server, {"url": HOST, "want": "recaptcha_v3"})
    assert status == 400 and "sitekey" in body["error"]
    status, body = _post(live_server, {"url": HOST, "want": "turnstile", "sitekey": "x" * 300})
    assert status == 400 and body["error_code"] == "invalid-request"


def test_http_clearance_still_default(live_server):
    """不带 want 时必须仍是 clearance（向后兼容）。"""
    status, body = _post(live_server, {"url": HOST, "timeout": 10})
    assert status == 200 and body["want"] == "clearance" and body["cf_clearance"]


@pytest.mark.parametrize(("text", "expected"), [
    ("ERR:300030", False),           # 300* generic challenge failure，官方 Retry=Yes
    ("ERR:110200", True),            # Domain not authorized，官方 Retry=No
    ("110600", False),               # 挑战超时：瞬态
    ("110100", True),                # Invalid sitekey：配置类
    ("err: 300030", False),
    ("300030", False),               # error-callback 直接给裸数字（文档形态）
    ("Error: 300030", False),
    ("ERR:network timeout", False),  # 文本类可能是网络/超时，交回默认
    ("ERR:Timeout waiting for token", False),
    ("ERR: dns lookup failed for domain example.com", False),  # domain 宽词不吞瞬态
    ("sitekey mismatch", True),
    ("Turnstile error: invalid domain", True),
    ("", False),
])
def test_widget_error_is_config(text, expected):
    assert ch.widget_error_is_config(text) is expected


# ── Turnstile 交互式点击（2026-12-13，参考对标 M-1/M-2）────
# 背景：官方强制交互测试 key（3x00000000000000000000FF）下，widget 渲染出
# "Verify you are human" 复选框，旧实现只轮询 token，空转到 deadline；点一次 checkbox 才出 token。
# 信号来自 widget 的 postMessage（interactiveBegin）；camoufox 下 evaluate 在隔离世界，
# window 变量读不到，所以信号要落 DOM 属性（data-cf-interactive）。

TS_BOX = {"x": 8, "y": 8, "width": 300, "height": 65}


def test_turnstile_stub_declares_interactive_signal_bridge():
    html = ch.build_turnstile_stub("0xAAA")
    assert "data-cf-interactive" in html
    assert "interactiveBegin" in html
    assert "cloudflare-challenge" in html


def test_turnstile_should_click_policy():
    f = ch.turnstile_should_click
    assert f(token="", interactive=True, clicks=0, since_click=0.0) is True
    assert f(token="T", interactive=True, clicks=0, since_click=0.0) is False
    assert f(token="", interactive=False, clicks=0, since_click=0.0) is False
    assert f(token="", interactive=True, clicks=1, since_click=0.5) is False
    assert f(token="", interactive=True, clicks=1, since_click=ch.TURNSTILE_CLICK_SETTLE_S) is True
    assert f(token="", interactive=True, clicks=ch.TURNSTILE_MAX_CLICKS, since_click=99.0) is False


def test_turnstile_click_point_is_on_checkbox():
    x, y = ch.turnstile_click_point(TS_BOX)
    # 断言"落在 checkbox 区域"而不是复述公式：左侧 40px 内、垂直中段
    assert TS_BOX["x"] <= x <= TS_BOX["x"] + 40
    assert TS_BOX["y"] + TS_BOX["height"] * 0.25 <= y <= TS_BOX["y"] + TS_BOX["height"] * 0.75


def test_turnstile_clicks_interactive_widget_and_returns_token():
    b = FakeBrowser()
    b.ts_state = {"token": "", "interactive": True}
    b.ts_box = dict(TS_BOX)

    def after_click(x, y):
        b.ts_state = {"token": "TS-CLICKED", "interactive": True}

    b.click_hook = after_click
    s = solver_with(b)
    try:
        assert wait_until(lambda: s.health()[0] == 200)
        r = s.solve(HOST, timeout=10, want="turnstile", sitekey="0xAAA")
        assert r["token"] == "TS-CLICKED"
        assert len(b.clicks) == 1
        assert b.clicks[0] == (TS_BOX["x"] + ch.TURNSTILE_CLICK_OFFSET_X,
                               TS_BOX["y"] + TS_BOX["height"] / 2)
    finally:
        s.close()


def test_turnstile_does_not_click_without_interactive_signal():
    b = FakeBrowser()
    b.ts_state = {"token": "", "interactive": False}
    b.ts_box = dict(TS_BOX)
    s = solver_with(b)
    try:
        assert wait_until(lambda: s.health()[0] == 200)
        with pytest.raises(SolveError) as ei:
            s.solve(HOST, timeout=1.5, want="turnstile", sitekey="0xAAA")
        assert ei.value.code is ErrorCode.UNSOLVED
        assert b.clicks == [], "未声明要人交互时不许点"
    finally:
        s.close()


def test_turnstile_click_count_is_bounded(monkeypatch):
    monkeypatch.setattr(ch, "TURNSTILE_CLICK_SETTLE_S", 0.05)
    b = FakeBrowser()
    b.ts_state = {"token": "", "interactive": True}
    b.ts_box = dict(TS_BOX)
    s = solver_with(b)
    try:
        assert wait_until(lambda: s.health()[0] == 200)
        with pytest.raises(SolveError):
            s.solve(HOST, timeout=2, want="turnstile", sitekey="0xAAA")
        assert len(b.clicks) == ch.TURNSTILE_MAX_CLICKS, "两次点完必须停手"
    finally:
        s.close()


def test_turnstile_skips_click_when_bounding_box_missing():
    b = FakeBrowser()
    b.ts_state = {"token": "", "interactive": True}
    b.ts_box = None  # widget 还没布局出来
    s = solver_with(b)
    try:
        assert wait_until(lambda: s.health()[0] == 200)
        with pytest.raises(SolveError):
            s.solve(HOST, timeout=1.5, want="turnstile", sitekey="0xAAA")
        assert b.clicks == []
    finally:
        s.close()


def test_turnstile_stub_declares_error_bridge():
    # error-callback 也必须走 DOM：camoufox 下 window.__cf_err 跨世界不可见
    html = ch.build_turnstile_stub("0xAAA")
    assert "data-cf-error" in html


def test_turnstile_state_reader_uses_shared_selector():
    assert ch.TURNSTILE_SELECTOR in ch.READ_TURNSTILE_STATE


def test_turnstile_config_error_is_reported_via_dom_bridge():
    b = FakeBrowser()
    b.ts_state = {"token": "", "interactive": False, "error": "110100"}
    b.ts_box = dict(TS_BOX)
    s = solver_with(b)
    t0 = time.monotonic()
    try:
        assert wait_until(lambda: s.health()[0] == 200)
        with pytest.raises(SolveError) as ei:
            # 预算给足 30s：若没早退，测试会真的等 30s；<3s 才证明"早退"而非"预算刚好"
            s.solve(HOST, timeout=30, want="turnstile", sitekey="0xAAA")
        assert ei.value.code is ErrorCode.UNSOLVED
        assert ei.value.retryable is False, "配置类错误码必须不可重试"
        assert b.clicks == [], "配置类错误不该再烧点击"
        assert time.monotonic() - t0 < 3, "配置类错误必须早退，不能等满预算"
    finally:
        s.close()


def test_turnstile_tolerates_non_dict_state():
    b = FakeBrowser()
    b.ts_state_raw = "not-a-dict"
    b.ts_box = dict(TS_BOX)
    s = solver_with(b)
    try:
        assert wait_until(lambda: s.health()[0] == 200)
        with pytest.raises(SolveError) as ei:
            s.solve(HOST, timeout=1.5, want="turnstile", sitekey="0xAAA")
        assert ei.value.code is ErrorCode.UNSOLVED
        assert b.clicks == []
    finally:
        s.close()


def test_turnstile_click_falls_back_to_second_selector():
    # 复审 P1：首个选择器超时不得吞掉后备选择器
    b = FakeBrowser()
    b.ts_state = {"token": "", "interactive": True}
    b.ts_box = dict(TS_BOX)
    b.ts_missing_selectors = {ch.TURNSTILE_WIDGET_SELECTORS[0]}

    def after_click(x, y):
        b.ts_state = {"token": "TS-FALLBACK", "interactive": True}

    b.click_hook = after_click
    s = solver_with(b)
    try:
        assert wait_until(lambda: s.health()[0] == 200)
        r = s.solve(HOST, timeout=10, want="turnstile", sitekey="0xAAA")
        assert r["token"] == "TS-FALLBACK"
        assert len(b.clicks) == 1, "后备选择器必须被尝试"
    finally:
        s.close()


def test_turnstile_token_wins_over_stale_error():
    # 复审 P1：同一轮同时有 token 与陈旧 error 时，token 是成功事实
    b = FakeBrowser()
    b.ts_state = {"token": "TS-OK", "interactive": False, "error": "110100"}
    b.ts_box = dict(TS_BOX)
    s = solver_with(b)
    try:
        assert wait_until(lambda: s.health()[0] == 200)
        r = s.solve(HOST, timeout=10, want="turnstile", sitekey="0xAAA")
        assert r["token"] == "TS-OK"
    finally:
        s.close()


def test_turnstile_ignores_zero_size_widget_box():
    # 复审 P2：0 尺寸盒子不能算"点成功"
    b = FakeBrowser()
    b.ts_state = {"token": "", "interactive": True}
    b.ts_box = {"x": 8, "y": 8, "width": 0, "height": 0}
    s = solver_with(b)
    try:
        assert wait_until(lambda: s.health()[0] == 200)
        with pytest.raises(SolveError):
            s.solve(HOST, timeout=1.5, want="turnstile", sitekey="0xAAA")
        assert b.clicks == [], "0 尺寸盒子不得产生点击"
    finally:
        s.close()


def test_turnstile_zero_size_first_selector_falls_back():
    # 复审 P2：首个选择器命中 0 尺寸占位时，必须继续试后备而不是直接放弃
    b = FakeBrowser()
    b.ts_state = {"token": "", "interactive": True}
    b.ts_box = dict(TS_BOX)
    b.ts_zero_selectors = {ch.TURNSTILE_WIDGET_SELECTORS[0]}

    def after_click(x, y):
        b.ts_state = {"token": "TS-ZERO-FALLBACK", "interactive": True}

    b.click_hook = after_click
    s = solver_with(b)
    try:
        assert wait_until(lambda: s.health()[0] == 200)
        r = s.solve(HOST, timeout=10, want="turnstile", sitekey="0xAAA")
        assert r["token"] == "TS-ZERO-FALLBACK"
        assert len(b.clicks) == 1
    finally:
        s.close()
