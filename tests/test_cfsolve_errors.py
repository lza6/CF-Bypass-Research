"""cfsolve 错误映射与 `retryable` 契约的定向用例。

为什么单独一个文件：`classify()` 的输入是 cfsolve CLI 的 stderr。CLI 入口返回
`anyhow::Result`，Rust 打印的是 `Error: {Display}` + cause 链——所以判据只能是
`vendor/cfsolve/src` 里各变体的 **Display 文案** 与证据里的真实 stderr
（`evidence/R-3-20261111.json`：`Error: page has no .cf-turnstile container`）。
变体名（`Rejected { stage: .. }`）不会出现在输出里，本文件不再拿它当判据。
每条断言对应源码里的一个真实失败点（括号内为出处）。
"""

from __future__ import annotations

import pytest

from solver.cfsolve_backend import classify
from solver.errors import ErrorCode, SolveError


@pytest.mark.parametrize(
    ("text", "code", "retryable", "needle"),
    [
        # NotChallenged（error.rs Display）
        ("Error: the page answered without a challenge page", ErrorCode.UNSOLVED, False, "没有 Cloudflare 挑战"),
        # Blocked（error.rs Display）
        ("Error: the page answered HTTP 403", ErrorCode.UNSOLVED, False, "错误页"),
        # Challenged（error.rs Display；同时含 answered HTTP，必须先于 Blocked）
        (
            "Error: the page answered HTTP 403 with a challenge page; clear it before solving its widget",
            ErrorCode.UNSOLVED,
            False,
            "挑战页",
        ),
        # 生产形态：先打进度行，再打真正的错误行——判据只能看最后一条 Error:
        (
            "https://www.example.com/ answered HTTP 403 Forbidden with a challenge page; "
            "running its orchestrator\nFetched the orchestrator; deobfuscating it\n"
            "Error: challenge did not complete after the second POST",
            ErrorCode.UNSOLVED,
            True,
            "拒收",
        ),
        (
            "https://www.example.com/ answered HTTP 403 Forbidden with a challenge page; "
            "running its orchestrator\nError: the clearance form set no cf_clearance cookie",
            ErrorCode.UNSOLVED,
            False,
            "exit=",
        ),
        # Rejected：session/channel.rs
        ("Error: POST returned HTTP 403 Forbidden; response saved", ErrorCode.UNSOLVED, True, "拒收"),
        # Rejected：session/challenge_page.rs
        (
            "Error: the clearance form returned HTTP 403 Forbidden without the page",
            ErrorCode.UNSOLVED,
            True,
            "拒收",
        ),
        # Rejected：session/widget.rs
        ("Error: challenge did not complete after the second POST", ErrorCode.UNSOLVED, True, "拒收"),
        # Config：fingerprint.rs
        (
            "Error: reading fingerprint JSON profiles/x.json: expected value at line 1 column 1",
            ErrorCode.NOT_CONFIGURED,
            False,
            "profile",
        ),
        # Config：browser.rs（navigator 一致性缺字段）
        (
            "Error: the navigator has no numeric `hardwareConcurrency`: give it in the stored answers",
            ErrorCode.NOT_CONFIGURED,
            False,
            "profile",
        ),
        # Unsupported：证据里的真实 stderr
        ("Error: page has no .cf-turnstile container", ErrorCode.UNSOLVED, False, "没有 Cloudflare 挑战"),
        # Network：wreq/io 的内嵌消息（Display 直接透出）
        ("Error: operation timed out", ErrorCode.TRANSPORT, True, "网络"),
        ("Error: dns error: failed to lookup address information", ErrorCode.TRANSPORT, True, "网络"),
        # "unsupported" 出现在网络错误里（TLS 协议版本）时必须是瞬态，不是"升级 cfsolve"
        ("Error: tls error: unsupported protocol version", ErrorCode.TRANSPORT, True, "网络"),
        ("Error: unsupported challenge type", ErrorCode.UNSOLVED, False, "Unsupported"),
        # 无法分类：不承诺可重试
        ("Error: something new", ErrorCode.UNSOLVED, False, "exit="),
        # 有输出但没有行首 Error:（panic/被杀）：进度行不得被当成 Blocked/Challenged
        # 多行进度输出 + 无 Error 行：已知标记仍要按具体结论处理，不能一律当崩溃
        (
            "https://www.example.com/ answered HTTP 403 Forbidden with a challenge page; "
            "running its orchestrator\nError: page has no .cf-turnstile container",
            ErrorCode.UNSOLVED,
            False,
            "没有 Cloudflare 挑战",
        ),
        (
            "https://www.example.com/ answered HTTP 403 Forbidden with a challenge page; "
            "running its orchestrator\nFetched the orchestrator; deobfuscating it",
            ErrorCode.UNSOLVED,
            True,
            "无结构化错误",
        ),
    ],
)
def test_classify_maps_real_display_text(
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


def test_retryable_table_covers_every_code() -> None:
    """新增错误码时必须同步 RETRYABLE_BY_CODE——漏项会静默按 False 处理。"""
    from solver.errors import RETRYABLE_BY_CODE

    assert set(RETRYABLE_BY_CODE) == set(ErrorCode)
