# 独立代码复审

- generated_at: 2026-12-17T13:38:29
- duration_sec: 41.4
- diff_bytes: 817
- untracked_included: (none)
- exit_code: 0

---

P2 | solver/pydoll_backend.py:147 | `max(5.0, timeout - COOKIE_GRACE)` still lets the 5s floor consume the grace reserve for short timeouts: with `timeout=10`, `COOKIE_GRACE=15`, `wait` becomes 5.0, leaving only 5s of the overall budget for late cookies (less than the grace the comment promises), and for `timeout < 5` `wait` exceeds the overall `timeout` passed to `_solve_async` | a caller using a tight per-attempt timeout (or a retry budget smaller than the default 45s) sees the grace window silently collapse and the navigation wait outlive its own timeout, the exact failure this change is meant to prevent | clamp to the remaining budget, e.g. `wait = max(0.0, min(self.wait, timeout - COOKIE_GRACE))` (only applying a positive floor when `timeout > FLOOR + COOKIE_GRACE`), and document how the floor and grace reserve interact.

VERDICT: PASS
