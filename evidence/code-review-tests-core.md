# 独立代码复审

- generated_at: 2026-12-11T18:57:49
- duration_sec: 273.8
- diff_bytes: 9782
- untracked_included: (none)
- exit_code: 0

---

Findings (diff contains only tests; production behavior is asserted, not changed):

P2 | tests/test_service.py:490 | `live_server_with_router` teardown restores only `Handler.router`; it leaves `Handler.solver` pointing at a closed Solver and `Handler.token` set, and in the `"<unset>"` branch it *deletes* `Handler.router` | A later test that reads `service.Handler.router` (e.g. `test_no_router_branch_rejects_request_proxy` asserting `Handler.router is None`) passes or raises `AttributeError` depending on which fixture ran before it and on file ordering | Save and restore `Handler.solver`, `Handler.token` and `Handler.router` together (and always assign `Handler.router = None` rather than deleting the attribute), and join the server thread in teardown.

P2 | tests/test_service.py:837 | `test_browser_disabled_solve_fails_fast_not_queue` asserts wall-clock `time.monotonic() - t0 < 1.0` for the fail-fast path | On a loaded/coverage-instrumented CI runner, incidental scheduling/GC around the raise can push this over 1 s and produce a false failure unrelated to queueing | Increase the bound substantially (e.g. 5 s) or assert the fail-fast property structurally (queue size / raise before enqueue) instead of a tight wall-clock number.

P2 | tests/test_service.py:869 | `test_browser_enabled_starts_worker_and_watchdog` assumes `CF_BROWSER_DISABLED` is unset in the ambient environment and only `monkeypatch`-restores it in *other* tests | Running this suite inside the pure-protocol deployment (env `CF_BROWSER_DISABLED=1` exported, as referenced in the new docstrings) makes this test fail for a reason unrelated to the code under test | Call `monkeypatch.delenv("CF_BROWSER_DISABLED", raising=False)` at the start of the test (and pass the `monkeypatch` fixture) so the enabled path is deterministic.

VERDICT: PASS
