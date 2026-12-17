# 独立代码复审

- generated_at: 2026-12-17T16:06:19
- duration_sec: 59.7
- diff_bytes: 3964
- untracked_included: (none)
- exit_code: 0

---

P0: none
P1: none

P2 | tests/test_mcp_server.py:159 | The fake `handle_request(req)` accepts only one positional argument, while other tests in this file inject the client with `client=...`; if `main()` passes a client to `handle_request`, this test raises `TypeError` before reaching the intended `-32603` path | CI fails for the wrong reason or misses the mapped-error behavior | use `def boom(req, *args, **kwargs):`
P2 | tests/test_mcp_server.py:163 | Only one input line is supplied for the unexpected-error test; there is no assertion that the protocol loop keeps serving after emitting `-32603` | an implementation that exits after the first unexpected error would still pass, masking a server-liveness regression | feed a second valid `ping` line and assert two responses are emitted
P2 | tests/test_mcp_server.py:181 | Runtime error handling is tested only for `health()` and by stubbing the private `_replay_opener`; no equivalent coverage exists for other client calls or the response body read path | a `TimeoutError`/`ConnectionResetError` escaping from another client method could still surface as an unstructured failure | parametrize the case over the public client methods that perform reads, or add a shared wrapper-level test
P2 | tests/test_mcp_server.py:161 | The assertion locks in client-facing exception class disclosure (`Internal error: KeyError`); the test correctly checks the message body is absent, but not that internal exception types are hidden | internal exception class names (e.g., driver-specific errors) are exposed to protocol clients | assert a generic internal-error message and keep class-name details server-side/log-only if not part of the contract

VERDICT: PASS
