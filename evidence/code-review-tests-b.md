# 独立代码复审

- generated_at: 2026-12-11T18:57:44
- duration_sec: 263.5
- diff_bytes: 33543
- untracked_included: (none)
- exit_code: 0

---

Reviewed the diff (test-only changes plus behavior expectations for v6.7: always-build router, request-level proxy capability filtering, timeout clamp 120→300).

P0: none

P1: none

P2 | tests/test_backends.py:515 (test_flaresolverr_concurrent_first_use_creates_once) | Thread target exceptions are swallowed by `threading`; the test only asserts `cmds.count("sessions.create") == 1` and `_owns_session is True` | A regression where `request.get` fails for 3 of 4 concurrent callers (e.g. session-not-ready race after `create`) raises inside the threads, never fails the test, and ships as green | Collect results/exceptions in a shared list (`errors.append(sys.exc_info())`) and assert `errors == []` plus that all four solves returned a result

P2 | tests/test_backends.py:493-520 | Missing negative case for the security-critical half of G-01: what the router does *after* the proxy-capable backend fails | If `cfsolve` errors and the router falls through to `camoufox`, the request silently egresses without the caller-supplied proxy (credentials bound to the wrong exit IP) — exactly the failure the explicit-reject test is meant to prevent, but nothing asserts "no fallback to non-proxy backends" | Add `test_router_does_not_fall_back_to_non_proxy_backend_after_failure`: capable backend returns failure, plain backend must have `calls == 0` and the outcome must be the capable backend's error

P2 | tests/test_backends.py:507-513 (test_flaresolverr_close_skips_destroy_while_inflight) | Asserts against the private `_owns_session` flag instead of observable protocol effects, and `t.join(timeout=20)` is unchecked | A hang or slow solver makes the second `close()` race the still-running request; the assertion then passes on stale state or fails flakily on slower CI, and refactoring `_owns_session` (e.g. to a counter) breaks the test without any behavior change | Assert on the recorded `cmds` sequence (`sessions.destroy` absent after first close, present after second, and only after the in-flight `request.get`), and assert `not t.is_alive()` after join

P2 | tests/test_multicaptcha.py:871,922 | Raising the clamp ceiling from 120 s to 300 s more than doubles how long one request can hold the per-class solve lock, and the tests only pin the new ceiling — no test pins the lower bound or that the lock is actually released at the cap | A caller submitting `timeout_s: 300` to a single `want` class can block every other tenant of that class for 5 minutes; the clamp's stated purpose ("不能把该类求解与其锁占住近乎永久") is weakened with nothing exercising it | Add a test that a second request for the same `want` proceeds after the first hits the cap (lock released), and a test for the `[5, ...]` lower bound

P2 | tests/test_bootstrap.py:355 (test_geoip_startup_hint_follows_env) | The first half asserts the hint is present with `CF_GEOIP` *unset* (i.e. it tests the default, not that the env var is honored), and both halves match on the literal Chinese log copy | The test name claims env-following but an inverted default (or a copy change of "geoip 已启用") either passes silently for the wrong reason or fails with no behavioral signal | Add a `CF_GEOIP=1` leg, assert on a structured signal (e.g. an emitted config/field) rather than a substring of the startup banner

VERDICT: PASS
