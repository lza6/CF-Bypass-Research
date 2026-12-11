"""`solver/request.py` 的纯函数单测（v5.0.1 D1 的直接收益）。

为什么这些用例值得单独存在：D1 之前，这些参数边界全都埋在 `do_POST` 的 175 行里，
想验一条"want=turnstile 但没给 sitekey 要报 400"，必须**起一个真实 HTTP 服务**再发请求。
下沉成纯函数之后，它们变成毫秒级的直接调用 —— 边界再多也不心疼。

约定：这里断言的是**对外契约**（error_code / stage / hint 关键字），不是实现细节。
文案里的 `hint` 只断言关键子串，避免改措辞就红一片。
"""

from __future__ import annotations

import json

import pytest

from solver.errors import ErrorCode, SolveError
from solver.request import (
    BODY_TOO_LARGE_MSG,
    DEFAULT_TIMEOUT,
    MAX_BODY_BYTES,
    MAX_TIMEOUT,
    MAX_URL_LEN,
    MIN_TIMEOUT,
    clamp_timeout,
    host_of,
    parse_json_body,
    parse_solve_request,
)


def body(**kw) -> bytes:
    return json.dumps(kw).encode()


def err(raw: bytes, body_error: str = "") -> SolveError:
    with pytest.raises(SolveError) as ei:
        parse_solve_request(raw, body_error)
    return ei.value


# ─────────────────────────────────────────── 正常路径


def test_minimal_request_defaults():
    req = parse_solve_request(body(url="https://example.com/"))
    assert req.url == "https://example.com/"
    assert req.timeout == DEFAULT_TIMEOUT
    assert req.force is False
    assert req.want_value == "clearance"
    assert req.sitekey == "" and req.action == "" and req.cdata == ""
    assert req.route_mode == "fixed"


def test_full_request_roundtrip():
    req = parse_solve_request(body(
        url="https://example.com/x", timeout=30, force=True, want="turnstile",
        sitekey="0x4AAA", action="login", cdata="abc", route="auto",
    ))
    assert req.timeout == 30
    assert req.force is True
    assert req.want_value == "turnstile"
    assert req.sitekey == "0x4AAA"
    assert req.action == "login"
    assert req.cdata == "abc"
    assert req.route_mode == "auto"


def test_request_is_immutable():
    """冻结的意义：解析完成后它是"这次请求意图"的唯一表述，下游只读。"""
    req = parse_solve_request(body(url="https://example.com/"))
    with pytest.raises(Exception):
        req.url = "https://evil/"  # type: ignore[misc]


@pytest.mark.parametrize("raw_route,expected", [
    ("auto", "auto"), ("AUTO", "auto"), ("  Auto  ", "auto"),
    ("pure", "pure"), ("browser", "browser"), ("direct", "direct"),
    ("fixed", "fixed"), ("", "fixed"), ("   ", "fixed"),
])
def test_route_mode_is_normalized(raw_route, expected):
    assert parse_solve_request(body(url="https://e.com/", route=raw_route)).route_mode == expected


# ─────────────────────────────────────────── url 边界


@pytest.mark.parametrize("payload", [
    {},
    {"url": ""},
    {"url": None},
    {"url": 123},
    {"url": ["https://e.com/"]},
])
def test_missing_or_invalid_url(payload):
    e = err(json.dumps(payload).encode())
    assert e.code is ErrorCode.INVALID_REQUEST
    assert e.stage == "validate"


def test_url_too_long():
    e = err(body(url="https://e.com/" + "a" * MAX_URL_LEN))
    assert e.code is ErrorCode.INVALID_REQUEST
    assert str(MAX_URL_LEN) in e.message


@pytest.mark.parametrize("url", ["ftp://e.com/", "e.com", "//e.com/", "javascript:alert(1)"])
def test_scheme_must_be_http(url):
    e = err(body(url=url))
    assert e.code is ErrorCode.INVALID_REQUEST
    assert "http(s)" in e.message


# ─────────────────────────────────────────── 其他字段边界


def test_force_must_be_boolish():
    e = err(body(url="https://e.com/", force="true"))
    assert e.code is ErrorCode.INVALID_REQUEST
    assert "force" in e.message


def test_want_must_be_string():
    e = err(body(url="https://e.com/", want=["turnstile"]))
    assert e.code is ErrorCode.INVALID_REQUEST
    assert "want" in e.message


def test_unknown_want_is_rejected():
    e = err(body(url="https://e.com/", want="nope"))
    assert e.code is ErrorCode.INVALID_REQUEST


@pytest.mark.parametrize("field", ["sitekey", "action", "cdata"])
def test_token_fields_have_length_cap(field):
    e = err(body(url="https://e.com/", **{field: "x" * 257}))
    assert e.code is ErrorCode.INVALID_REQUEST
    assert field in e.message


@pytest.mark.parametrize("field", ["sitekey", "action", "cdata"])
def test_token_fields_must_be_string(field):
    e = err(body(url="https://e.com/", **{field: 42}))
    assert e.code is ErrorCode.INVALID_REQUEST
    assert field in e.message


def test_token_want_requires_sitekey():
    """want=turnstile/recaptcha_v3/awswaf 没有 sitekey 是"注定解不出来"，必须入口就拒。"""
    e = err(body(url="https://e.com/", want="turnstile"))
    assert e.code is ErrorCode.INVALID_REQUEST
    assert "sitekey" in e.message
    assert "data-sitekey" in (e.hint or "")


def test_unknown_route_is_rejected_with_options():
    e = err(body(url="https://e.com/", route="turbo"))
    assert e.code is ErrorCode.INVALID_REQUEST
    assert "fixed" in (e.hint or "")


# ─────────────────────────────────────────── timeout 夹取


@pytest.mark.parametrize("value", [1e9, 10**9, 0, -5, 30, "60"])
def test_timeout_passes_through_raw(value):
    """解析期**不夹取** timeout，原样带出。

    为什么这样设计（而不是在解析时就 clamp）：夹取一旦提前，`{"url":"http://127.0.0.1/x",
    "timeout":"x"}` 这类**组合非法**输入就会从「SSRF 拒绝」变成「timeout 必须是数字」，
    对外错误文案跟着变。夹取必须留在 SSRF 守卫**之后**，与拆分前逐字一致。
    """
    payload = {"url": "https://e.com/", "timeout": value}
    assert parse_solve_request(json.dumps(payload).encode()).timeout == value


def test_timeout_default_when_absent_or_null():
    assert parse_solve_request(body(url="https://e.com/")).timeout == DEFAULT_TIMEOUT
    assert parse_solve_request(body(url="https://e.com/", timeout=None)).timeout is None


@pytest.mark.parametrize("bad", ["abc", [1], {"a": 1}])
def test_clamp_timeout_rejects_non_numeric(bad):
    """非数字由 `clamp_timeout` 负责拒绝（调用方在 SSRF 之后调它）。"""
    with pytest.raises(SolveError) as ei:
        clamp_timeout(bad)
    assert ei.value.code is ErrorCode.INVALID_REQUEST
    assert "timeout" in ei.value.message


@pytest.mark.parametrize("value,expected", [
    (1e9, MAX_TIMEOUT),
    (10**9, MAX_TIMEOUT),
    (0, MIN_TIMEOUT),
    (-5, MIN_TIMEOUT),
    (30, 30),
    ("60", 60),
])
def test_clamp_timeout_bounds(value, expected):
    assert clamp_timeout(value) == expected


def test_clamp_timeout_rejects_nan_and_inf():
    for bad in (float("nan"), float("inf"), float("-inf")):
        with pytest.raises(SolveError) as ei:
            clamp_timeout(bad)
        assert ei.value.code is ErrorCode.INVALID_REQUEST


# ─────────────────────────────────────────── body 层


@pytest.mark.parametrize("raw", [b"not json", b"[1,2,3]", b'"str"', b"null", b""])
def test_body_must_be_json_object(raw):
    e = err(raw)
    assert e.code is ErrorCode.INVALID_REQUEST


def test_payload_too_large_maps_to_413_not_400():
    """T-51 契约：超大 body 是"可减小后重试"，不是"请求坏了"。"""
    e = err(b"", f"{BODY_TOO_LARGE_MSG}:{MAX_BODY_BYTES}")
    assert e.code is ErrorCode.PAYLOAD_TOO_LARGE
    assert e.http_status == 413
    # 提示必须可执行，且**不许**再指向幻影启动参数（v6.4 C1：这个 flag 从来没实现过，
    # 照提示操作会让 argparse 直接退出）。断言的是"阈值 + 没有可调参数"这两件事。
    assert str(MAX_BODY_BYTES) in (e.hint or "")
    assert "--max-body-bytes" not in (e.hint or "")


def test_other_body_errors_map_to_400():
    for msg in ("Content-Length 非法", "请求体为空", "不支持 Transfer-Encoding: chunked 请求体，请改用 Content-Length"):
        e = err(b"", msg)
        assert e.code is ErrorCode.INVALID_REQUEST
        assert e.http_status == 400


def test_parse_json_body_accepts_object():
    assert parse_json_body(b'{"a":1}') == {"a": 1}


# ── host_of（v6.4 D2：自 service.py 下沉，嫁接层旁路也要用它）──────


def test_host_of_lowercases_and_drops_port():
    assert host_of("https://Example.COM:8443/path?q=1") == "example.com"


def test_host_of_returns_empty_for_unparsable():
    """解析不出来一律空串：调用方据此报 400，而不是拿半截 host 去打 SSRF 守卫。"""
    assert host_of("not a url") == ""
    assert host_of("") == ""


def test_host_of_survives_non_string_input():
    """非字符串不许抛异常：它被用在"即使出错也要写一行审计"的路径上，
    在那里抛 TypeError 会把审计本身打穿（这正是 v4.7 的老坑）。"""
    assert host_of(None) == ""
    assert host_of(123) == ""


def test_host_of_keeps_ipv6_literal_without_brackets():
    assert host_of("https://[::1]/") == "::1"


# ── 请求级 proxy 的入口校验（复审 P1：形状 + 危险地址段）──────────

HOST = "https://example.com/"


def test_proxy_empty_is_allowed_and_normalized():
    req = parse_solve_request(body(url=HOST))
    assert req.proxy == ""
    req = parse_solve_request(body(url=HOST, proxy="  "))
    assert req.proxy == ""


def test_proxy_valid_schemes_pass_through():
    for raw in ("http://gw.example.net:8080", "socks5://127.0.0.1:10808",
                "socks5h://u:p@10.0.0.1:1080", "https://proxy:3128"):
        req = parse_solve_request(body(url=HOST, proxy=raw))
        assert req.proxy == raw


def test_proxy_requires_scheme():
    e = err(body(url=HOST, proxy="gw.example.net:8080"))
    assert e.code is ErrorCode.INVALID_REQUEST and e.stage == "validate"
    assert "scheme" in str(e)


def test_proxy_scheme_whitelist():
    e = err(body(url=HOST, proxy="ftp://gw:21"))
    assert e.code is ErrorCode.INVALID_REQUEST and "scheme" in str(e)


def test_proxy_requires_host_and_port():
    e = err(body(url=HOST, proxy="http://"))
    assert e.code is ErrorCode.INVALID_REQUEST and "host" in str(e)
    e = err(body(url=HOST, proxy="http://gw.example.net"))
    assert e.code is ErrorCode.INVALID_REQUEST and "host" in str(e)


def test_proxy_over_length_is_rejected():
    e = err(body(url=HOST, proxy="http://" + "a" * 300 + ":8080"))
    assert e.code is ErrorCode.INVALID_REQUEST and "256" in str(e)


def test_proxy_blocks_link_local_metadata_endpoint():
    """169.254.169.254 是云元数据端点：作为代理出口 = 让求解流量撞元数据服务。"""
    e = err(body(url=HOST, proxy="http://169.254.169.254:80"))
    assert e.code is ErrorCode.INVALID_REQUEST and "受限地址段" in str(e)


def test_proxy_blocks_multicast_and_reserved():
    e = err(body(url=HOST, proxy="socks5://224.0.0.1:8080"))
    assert e.code is ErrorCode.INVALID_REQUEST
    e = err(body(url=HOST, proxy="socks5://240.0.0.1:8080"))
    assert e.code is ErrorCode.INVALID_REQUEST


def test_proxy_private_and_loopback_are_allowed():
    """本机 socks5 桥是标准部署形态：私网/回环代理必须放行。"""
    req = parse_solve_request(body(url=HOST, proxy="socks5://127.0.0.1:10808"))
    assert req.proxy == "socks5://127.0.0.1:10808"
    req = parse_solve_request(body(url=HOST, proxy="http://192.168.1.1:8080"))
    assert req.proxy == "http://192.168.1.1:8080"


def test_proxy_hostname_unresolved_passes_shape_check():
    """域名字面量不在 IP 拦截面内（解析交给运行时）；形状合法即放行。"""
    req = parse_solve_request(body(url=HOST, proxy="http://gw.example.net:8080"))
    assert req.proxy == "http://gw.example.net:8080"


def test_proxy_unparsable_port_is_rejected():
    """urlsplit 对越界端口抛 ValueError（如 99999）：必须转成结构化 400，不许裸抛。"""
    e = err(body(url=HOST, proxy="http://gw.example.net:99999"))
    assert e.code is ErrorCode.INVALID_REQUEST and "无法解析" in str(e)


def test_route_non_string_is_rejected():
    e = err(body(url=HOST, route=["auto"]))
    assert e.code is ErrorCode.INVALID_REQUEST and "route" in str(e)
