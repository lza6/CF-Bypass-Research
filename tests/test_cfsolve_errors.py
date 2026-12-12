"""cfsolve 错误映射与 `retryable` 契约的定向用例。

为什么单独一个文件：`classify()` 的输入是 cfsolve CLI 的 stderr 文本，
真实形态由三条来源决定——README 错误表里的类型名、`src/error.rs` 的
`Display` 文案（库把它作为 anyhow 顶层错误打印）、以及本项目证据里
实际抓到的 stderr（`evidence/R-3-20261111.json`）：
    Error: page has no .cf-turnstile container
本文件把这三类形态都钉住，防止只认其中一种。
"""

from __future__ import annotations

import pytest

from solver.cfsolve_backend import classify
from solver.errors import ErrorCode, SolveError


@pytest.mark.parametrize(
    ("text", "code", "retryable", "needle"),
    [
        # —— NotChallenged：README 名 + Display 文案两种形态 ——
        ("Error: NotChallenged", ErrorCode.UNSOLVED, False, "没有 Cloudflare 挑战"),
        ("Error: the page answered without a challenge page", ErrorCode.UNSOLVED, False, "没有 Cloudflare 挑战"),
        # —— Blocked：Display 只报状态码，没有 "blocked" 字样 ——
        ("Error: Blocked { status: 403 }", ErrorCode.UNSOLVED, False, "错误页"),
        ("Error: the page answered HTTP 403", ErrorCode.UNSOLVED, False, "错误页"),
        # —— Rejected：可换 profile 后重试 ——
        ("Error: Rejected { stage: Collect }", ErrorCode.UNSOLVED, True, "拒收"),
        # —— Challenged：要 token 却拿到挑战页；文案同时含 "answered HTTP" 与 "challenge page"，
        #    必须先于 Blocked 命中 ——
        (
            "Error: the page answered HTTP 403 with a challenge page; clear it before solving its widget",
            ErrorCode.UNSOLVED,
            True,
            "挑战页",
        ),
        # —— Config：profile/参数问题，不重试 ——
        (
            "Error: a blank page renders no widget of its own; name one to render",
            ErrorCode.NOT_CONFIGURED,
            False,
            "profile",
        ),
        ("Error: invalid profile: expected value at line 1 column 1", ErrorCode.NOT_CONFIGURED, False, "profile"),
        # —— Unsupported：新版挑战 / 无 widget（证据里的真实文本） ——
        ("Error: page has no .cf-turnstile container", ErrorCode.UNSOLVED, False, "新版"),
        # —— Network ——
        ("Error: Network { source: connection refused }", ErrorCode.TRANSPORT, True, "网络"),
        # —— 无法分类：不承诺可重试 ——
        ("Error: something new", ErrorCode.UNSOLVED, False, "exit="),
    ],
)
def test_classify_maps_variant_names_display_text_and_real_stderr(
    text: str, code: ErrorCode, retryable: bool, needle: str
) -> None:
    err = classify(text, 1)
    assert isinstance(err, SolveError)
    assert err.code is code
    assert err.retryable is retryable
    assert needle in err.message


def test_solve_error_retryable_defaults_by_code() -> None:
    assert SolveError(ErrorCode.TRANSPORT, "x").retryable is True
    assert SolveError(ErrorCode.TIMEOUT, "x").retryable is True
    assert SolveError(ErrorCode.RATE_LIMITED, "x").retryable is True
    assert SolveError(ErrorCode.INVALID_REQUEST, "x").retryable is False
    assert SolveError(ErrorCode.UNAUTHORIZED, "x").retryable is False
    assert SolveError(ErrorCode.NOT_CONFIGURED, "x").retryable is False
    assert SolveError(ErrorCode.INTERNAL, "x").retryable is False


def test_solve_error_retryable_can_be_overridden() -> None:
    err = SolveError(ErrorCode.UNSOLVED, "x", retryable=False)
    assert err.retryable is False
    assert classify("Error: page has no .cf-turnstile container", 1).payload()["retryable"] is False


def test_payload_carries_retryable() -> None:
    payload = SolveError(ErrorCode.TIMEOUT, "x", stage="wait").payload()
    assert payload["retryable"] is True
    assert payload["error_code"] == "timeout"
    assert payload["stage"] == "wait"
