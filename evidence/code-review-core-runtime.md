# 独立代码复审

- generated_at: 2026-12-17T17:06:37
- duration_sec: 100.4
- diff_bytes: 1418
- untracked_included: (none)
- exit_code: 0

---

Reviewed the two hunks in `solver/pydoll_backend.py` (budget split for cookie grace + `go_to` timeout unit change).

P2 | solver/pydoll_backend.py:146 | The `max(5.0, timeout - COOKIE_GRACE)` floor ignores the grace window for small caller timeouts, so `wait + COOKIE_GRACE` can exceed the caller's overall `timeout` | `timeout=10`, `COOKIE_GRACE=10` → `wait=5`, total possible runtime = nav 5s + grace 10s = 15s, overrunning the requested 10s deadline and potentially extending an operator-configured timeout | Clamp the grace to the remaining budget (e.g. `wait = min(self.wait, max(0.0, timeout - COOKIE_GRACE))` and only apply the 5s floor when `timeout >= 5.0 + COOKIE_GRACE`, or compute grace as `min(COOKIE_GRACE, timeout - elapsed)` after the challenge).

P2 | solver/pydoll_backend.py:172 | `go_to` timeout and `expect_cloudflare_turnstile(time_to_wait_captcha=wait)` both use the grace-reduced `wait`, so for moderate timeouts the captcha wait is cut below the ~30s+ the challenge needs, turning previously solvable runs into `turnstile_ok=False` | `timeout=35`, `COOKIE_GRACE=10` → `wait=25`; a challenge needing 30s is aborted at 25s even though the caller allowed 35s and the old code gave `wait=35` (and would have succeeded if the cookie landed quickly) | Decouple the captcha/nav wait from the grace reservation: keep `captcha_wait = min(self.wait, max(CHALLENGE_MIN, timeout - COOKIE_GRACE))`, or reserve grace from the time remaining *after* the challenge completes rather than pre-shrinking the only wait passed to the turnstile context manager.

P2 | solver/pydoll_backend.py:172 | The change from `int(wait * 1000)` to `wait` relies entirely on the comment's claim that pydoll's `go_to(timeout=)` is in seconds, with no test capturing the argument and no version guard; if the installed pydoll interprets it as milliseconds the navigation timeout becomes ~1000× shorter (e.g. 35ms) and every solve silently falls into `except Exception: turnstile_ok = False` | A user with an older/different pydoll build sees all solves fail at navigation with no diagnostic, since the exception is swallowed | Add a unit test with a mock tab that asserts the exact `timeout` kwarg passed to `go_to` (and `time_to_wait_captcha`), and pin/assert the pydoll version that uses seconds.

VERDICT: PASS
