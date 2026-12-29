# 独立代码复审

- generated_at: 2026-12-29T19:17:52
- duration_sec: 276.7
- diff_bytes: 21052
- untracked_included: (none)
- exit_code: 0

---

P0: none
P1: none
P2 | tests/test_flaresolverr_compat.py:668 | The redirect-deadline test patches stdlib `time.monotonic` process-wide and drives the fake from a global call counter, so unrelated `monotonic` calls from the live server thread or test machinery advance the counter. | If any call occurs before `_flare_replay`'s first call, both the deadline and later redirect check receive the same +10_000 offset, so the redirect does not expire and the test fails; a call between deadline and first hop can instead expire before the hop is sent. | Inject a clock via a service-local helper/argument and control expiry explicitly instead of relying on global call order.
P2 | tests/test_flaresolverr_compat.py:112 | The “session with cookies cannot be discarded” case is confounded: session `m` has multiple unreleased `ensure()` calls from earlier in the test, so `active > 0` alone forces `discard_if_empty("m")` to return `False`. | A regression where `discard_if_empty` ignores the cookie condition but still checks active requests would pass, leaving cookie protection untested. | Build a cookie-bearing session without outstanding `ensure()` refs, or release all `m` refs first, then assert active is zero before checking the cookie refusal.
P2 | tests/test_flaresolverr_compat.py:782 | The ghost-session rollback test uses unreachable `http://127.0.0.1:1/` and never asserts that the patched `solver.solve` was reached; an earlier probe/connect/guard failure also leaves `ghost2` absent. | If `request.get` fails during probing, port-1 connection, or SSRF validation before `solve`, the test passes even when rollback after a solve failure is broken. | Use a reachable target (or stub the probe to succeed), record that `boom` ran, and assert the returned error came from the patched solve.
P2 | tests/test_flaresolverr_compat.py:838 | The TLS-ordering check converts a one-second `recv` timeout into `b""`, treating “no bytes for one second” as proof of no ClientHello and not requiring the socket to close. | A regression that leaves the connection open without sending data for >1s, or stalls before TLS wrapping, passes even though EOF/closure was never observed. | Treat timeout as failure and assert `recv` returns `b""` EOF after the peer-check error.
P2 | tests/test_flaresolverr_compat.py:878 | The 404 body-timeout patch applies to every `HTTPError` body read, not specifically the replay’s `HTTPError` branch; a probe or preliminary read can trigger the same TIMEOUT envelope. | If the initial probe also receives 404 and calls `_read_bounded`, the test passes without exercising the replay HTTPError path it claims to cover. | Scope the injected timeout to the replay call (call count/thread/URL assertion) or use a target where the probe sees a non-HTTPError and only replay returns 404.
VERDICT: PASS
