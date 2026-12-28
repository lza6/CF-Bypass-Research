# 独立代码复审

- generated_at: 2026-12-27T22:11:13
- duration_sec: 469.7
- diff_bytes: 26231
- untracked_included: tests/test_flaresolverr_compat.py
- exit_code: 0

---

P0: none

P1: none

P2 | tests/test_flaresolverr_compat.py:270 | Auth negative coverage never sends an incorrect Bearer token; only missing header and wrong `x-auth-token` are tested | An implementation that accepts any non-empty `Authorization: Bearer ...` value would pass every test in this file while allowing unauthenticated `/v1` access | Add cases with `token="wrong"` expecting 401, and combinations of main token / independent token in both headers.

P2 | tests/test_flaresolverr_compat.py:165 | `_post_v1` uses `urllib.request.urlopen` with the default opener, which honors environment `HTTP_PROXY` / `NO_PROXY` | On CI where `HTTP_PROXY` is set without `NO_PROXY=127.0.0.1`, localhost contract tests are sent through the external proxy, causing failures and leaking the test `Authorization` header | Use an opener with `ProxyHandler({})` (or explicitly bypass proxies) for test client calls to `127.0.0.1`.

P2 | tests/test_flaresolverr_compat.py:339 | Redirect-hop guard is only tested with `allow_private_hosts=True` and only for a non-HTTP scheme; the strict SSRF test (:518) only uses an IP-literal initial URL | A `guard_hop` that checks the scheme but not resolved private addresses, or an initial-URL guard that only checks literal IPs and not DNS-resolved hosts, would pass while leaving DNS/redirect SSRF open | Add strict-mode tests for a hostname resolving to loopback and for a 302 redirect to a private address, asserting rejection before any connection.

P2 | tests/test_flaresolverr_compat.py:369 | The timeout test asserts the exact message `"Timeout after 5 seconds."` from a monkeypatched solver but never checks the timeout value passed to the solver, and no test covers the upper clamp or zero/negative `maxTimeout` | A regression that clamps only the message while passing 1s or 600s to the solver would still pass; the claimed `[5, 300]` clamp is unverified | Make `boom` capture its arguments and assert `timeout == 5.0`; add upper-bound and zero/negative cases verifying the clamped/default timeout sent to the solver.

P2 | tests/test_flaresolverr_compat.py:76 | The cookie-merge test docstring claims concurrent writes are covered, but it only performs two sequential updates | If `FlareSessionStore.update`/`ensure`/TTL eviction is unsynchronized under `ThreadingHTTPServer`, concurrent `request.get` calls on one session can lose cookies with no failing test | Rename the docstring or add a threaded test hammering `update`/`ensure`/expiry on the same session and asserting no lost updates.

P2 | tests/test_flaresolverr_compat.py:374 | Multiple tests assert full localized Chinese error prose (also :346, :443, :535), coupling the suite to exact copy while not asserting the machine-readable `error_code` | A harmless message wording change breaks several tests, while a contract change to `error_code` goes undetected | Assert `error_code`/status plus stable substrings or shared constants rather than full localized messages.

P2 | tests/test_flaresolverr_compat.py:283 | The test mutates `service.Handler.flaresolverr_token` directly and relies on fixture teardown; the same class-level `Handler` state is also mutated by two separate fixture implementations (:244 and :521) | If teardown is interrupted, tests are run in parallel threads, or another module shares `service.Handler`, one test's auth/solver/router configuration can leak into another | Use `monkeypatch.setattr` consistently for `Handler` attributes and centralize fixture setup to guarantee restoration.

VERDICT: PASS
