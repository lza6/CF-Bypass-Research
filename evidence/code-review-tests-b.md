# 独立代码复审

- generated_at: 2026-12-29T18:06:31
- duration_sec: 236.0
- diff_bytes: 14962
- untracked_included: (none)
- exit_code: 0

---

P0: none
P1: none

P2 | tests/test_flaresolverr_compat.py:257 | `test_solution_cookies_are_camelcase` now asserts an internal tombstone flag `delete` on cookies, and `not by["a"].get("delete")` also passes if the field is `"delete": False`, so the asserted shape does not actually distinguish exposed vs. internal fields | If the parser output is passed through to `/v1` `solution.cookies`, every expired Set-Cookie yields an undocumented `delete` key (plus empty value) and strict/typed clients (`extra=forbid`, serde) break; if it is stripped later, the test claiming to verify the public camelCase contract no longer proves anything about the shipped response | Decide the public schema: strip internal markers (`delete`, `last_used`) before serializing `solution.cookies` and assert key absence (e.g., `assert "delete" not in by["a"]`) in the actual `/v1` response, or document and assert the extension explicitly, including that non-deleted cookies don't carry `delete: False`.

P2 | tests/test_flaresolverr_compat.py:90 | The Max-Age=0 deletion case never seeds an existing `b` cookie in `"m"`; it only proves the tombstone is not inserted into the store. Removal of a pre-existing matching `(name, domain, path)` entry by `FlareSessionStore.update` is never exercised (the `merge_cookie_lists` assertion covers a different helper) | A regression where `update` correctly skips inserting tombstones but fails to remove an existing `b=old` cookie would still pass this test, and the stale cookie would keep being sent | Before applying `tomb`, add e.g. `store.update("m", [{"name": "b", "value": "old", "domain": "x.com", "path": "/"}])`, then apply the tombstone and assert `("b", "/")` is gone and no empty-value `b` remains.

P2 | tests/test_flaresolverr_compat.py:605 | The fake `time.monotonic` is a global call counter installed on the stdlib `time` module (`service.time is time`), so it is process-wide while the live servers run in threads; the test assumes call #1 is exactly the deadline computation, and only asserts `SolveError.code is TIMEOUT` without asserting the 302 was fetched/followed | If any extra monotonic call occurs first (e.g., a per-hop `remaining = deadline - monotonic()` before the first request, or server-thread code), the "deadline" itself is shifted +10000s and the test either passes without ever reaching the redirect (false confidence in the per-hop recheck) or fails flakily | Use an injectable clock seam instead of patching `time.monotonic` globally (or make the fake return real+timeout only after a sentinel the test sets once the first hop is observed), and assert the target actually received hop 1 (e.g., `len(seen) == baseline + 1`) before the TIMEOUT.

P2 | tests/test_flaresolverr_compat.py:811 | `service._read_bounded` is patched to raise `TimeoutError` for every read, not just the HTTPError body read; the test never asserts the `/status-404` response was actually received before timing out | If the probe/header path also uses `_read_bounded`, the timeout happens before the 404 `HTTPError` body is reached, and the test passes without covering the mapping it claims; it would keep passing even if the HTTPError-body branch regressed to 500 | Make the fake raise only on the 404 body read (e.g., after observing the HTTPError/after N calls, or patch the response object's read), and first assert the 404 status/reachability (e.g., with a non-raising counter stub) so the timeout is attributable to the body read.

P2 | tests/test_compat.py:366 | The leak assertion checks only the exception class name (`"RuntimeError" not in body["errorDescription"]`), never the unique message payload `"boom-compat"`; the same gap exists in tests/test_flaresolverr_compat.py:462 with `"boom-list"` | A leak of `str(exc)` without the class name (e.g., `"Internal error: boom-compat"` or a traceback line) passes both tests, so the tests do not actually prove exception details are suppressed | Assert the sentinel message and `"Traceback"` are absent, and assert exact equality (`errorDescription == "Internal error"`, `message == "Error: Internal error"`) so no suffix can leak.

P2 | tests/test_flaresolverr_compat.py:123 | The new LRU-eviction test only creates empty sessions, so it does not cover the risky case: evicting a session that holds cookies and a proxy binding. `test_session_store_ensure_proxy_only_on_create` shows proxy is only applied on create | Under session-count pressure, a client's proxy-bound `cf_clearance` session is silently evicted; its next request implicitly re-creates an empty, proxy-less session, and the test suite would not detect the downgrade (direct egress from the operator IP) | Add an eviction case where the evicted session has cookies and a proxy, assert the documented outcome (error surfaced to the evicted client or proxy/credentials preserved), and assert the implicitly re-created session does not silently drop the previously bound proxy.

VERDICT: PASS
