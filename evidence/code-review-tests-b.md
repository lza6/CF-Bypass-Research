# 独立代码复审

- generated_at: 2026-12-29T21:42:20
- duration_sec: 290.2
- diff_bytes: 26962
- untracked_included: (none)
- exit_code: 0

---

P0: none
P1: none

P2 | tests/test_flaresolverr_compat.py:647-655 | The `"0"` and numeric `0` cases assert cumulative `seen` counts that assume the earlier `"false"` request populated a probe cache (`n+3`/`n+4`). | If the probe cache expires, is disabled, or changes eviction, false values execute probe+replay and the counts become `n+4`/`n+6`, failing while truthiness parsing is still correct; a cache bug that skips replay could also satisfy the counts and mask a real defect. | Isolate each truthiness case with a cleared cache or unique URL and assert per-call probe/replay invocation via an explicit seam instead of cumulative target-hit counts.
P2 | tests/test_flaresolverr_compat.py:1115-1132 | The logout-cookie test only verifies that `sess` disappears; it never verifies that unrelated session cookies (`cf_clearance`, `login`) survive the deletion merge. | A replay-path bug that replaces the cookie jar with the single tombstone, or clears all cookies, makes `solution.cookies` and the session snapshot empty while every new assertion still passes. | Assert that `cf_clearance`/`login` remain in both `solution.cookies` and `flare_sessions.ensure("sess-a")`, and add negative path/domain cases (deleting `Path=/` must not remove the `/app` `sid`).
P2 | tests/test_flaresolverr_compat.py:712-733 | The redirect-deadline test calls private `service.Handler._flare_replay` with a hand-built `SimpleNamespace` instead of exercising the `/v1` request path. | A signature change or new handler attribute access breaks the test despite correct redirect behavior; conversely, a broken mapping from `SolveError(TIMEOUT)` to the FlareSolverr error envelope would not be caught. | Drive the case through `_post_v1` with `/redirect-to` and the fake `_mono`, asserting the 500 response and timeout message plus the sub-2s check.
P2 | tests/test_flaresolverr_compat.py:168-179 | The LRU test depends on strict real-time ordering of rapid create/ensure calls and assumes the internal field is exactly named `"last_used"`. | On a coarse clock or timestamp tie, `s0` may be evicted instead of `s1`, making the test flaky; renaming the internal field to `_last_used`/`lastUsed` lets it leak into snapshots while the assertion still passes. | Inject a deterministic monotonic clock/counter for the test, and assert the snapshot key set equals the documented public keys instead of checking one guessed key.
P2 | tests/test_flaresolverr_compat.py:877-903 | The HTTPS test requires a TCP connection to be accepted via `lsock.accept()` in order to prove no ClientHello is sent before peer validation. | If the guard is moved to a stronger pre-connect validation that rejects `127.0.0.1` before connecting, `accept()` blocks for 10s and raises `socket.timeout`, failing a test whose security property is still satisfied. | Use a non-blocking or short-timeout `accept()` and treat no connection as a pass; only fail if TLS bytes are received on an accepted socket.
P2 | tests/test_flaresolverr_compat.py:623-655 | The strict truthiness test claims “其它形状一律假” but only covers `true`, `" TRUE "`, `1`, `"1"`, `"false"`, `"0"`, and `0`. | A parser that trims/lowercases only on the true path, or falls back to `bool()` for non-integer values, can treat `" FALSE "`, `2`, or a non-empty list as truthy without any test failing. | Add cases for `False`, `" FALSE "`, `" 0 "`, `2`, `[]`, `{}`, and `"yes"` with their expected replay/no-replay outcomes.

VERDICT: PASS
