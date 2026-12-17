# 独立代码复审

- generated_at: 2026-12-17T17:22:21
- duration_sec: 111.0
- diff_bytes: 4612
- untracked_included: (none)
- exit_code: 0

---

P0: none

P1: none

P2 | tests/test_mcp_server.py:158 | The new test pins the contract that a *post-open* read timeout/reset is reported as "不可达" (unreachable), without asserting any phase distinction or retryability flag | If the solver actually received a request and the response was cut mid-stream (`IncompleteRead`/`ConnectionResetError` after `open()`), the caller sees the same "unreachable" error as a connect-phase failure, and retry logic/UI copy will tell an operator the solver was never reached when it may have processed a claim/attempt | Capture the open-phase vs read-phase distinction in `SolverClientError` (or expose a retryable/outcome-unknown marker) and assert it here, rather than only asserting `"不可达" in str(...)`

P2 | tests/test_mcp_server.py:348 | `assert outs[0]["error"] == {"code": -32603, "message": "Internal error: KeyError"}` locks the exception class name into the client-visible JSON-RPC error, which contradicts the test's own comment "不回显异常细节" | Any future exception type name (e.g. `sqlite3.OperationalError`, a custom class revealing internal module structure) is now surfaced verbatim to the MCP client; the test enforces this coupling instead of the generic-message policy | Assert a generic `"Internal error"` message (and `type(exc).__name__ not in raw`), keeping the class name only in server-side logs

P2 | tests/test_mcp_server.py:337 | The `boom_once(req)` stub accepts only a single positional argument and then forwards `real(req)` | If `main()` is ever changed to call `handle_request(req, client=...)`, the stub raises `TypeError` before `boom_once` records anything; every line then yields `-32603` and the failure surfaces as a confusing message mismatch (`TypeError` vs `KeyError`) instead of a clear stub-signature error | Define `boom_once(*a, **kw)` and forward `real(*a, **kw)` so the stub is signature-transparent

VERDICT: PASS
