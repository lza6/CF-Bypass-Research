# 独立代码复审

- generated_at: 2026-12-17T16:07:10
- duration_sec: 50.9
- diff_bytes: 2586
- untracked_included: (none)
- exit_code: 0

---

P2 | tests/test_strategies.py:504 | The test proves only that the navigation wait and `go_to_timeout` subtract `COOKIE_GRACE`; it does not verify that the post-navigation cookie polling grace window is actually preserved. Because the fake returns the late cookie on the immediate second `get_cookies()` call, a regression that stops polling after the first empty result—or allows only ~0.01s instead of 10s—would still satisfy `0.01 <= elapsed < 45.0`. | Suggested fix: have the fake withhold the cookie until a monotonic deadline (e.g. 0.05–0.2s), assert it is still accepted, and add a case with only empty responses that asserts polling lasts approximately the grace window and not longer.

VERDICT: PASS
