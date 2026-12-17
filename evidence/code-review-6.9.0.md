# 独立代码复审

- generated_at: 2026-12-17T08:54:35
- duration_sec: 367.8
- diff_bytes: 71365
- untracked_included: scripts/stealth_check.py, tests/test_stealth_check.py
- exit_code: 0

---

P0: none

P1: none

P2 | solver/pydoll_backend.py:172 | The grace-polling loop runs for its full fixed `COOKIE_GRACE` (10s) whenever the wanted cookie never appears, regardless of the `timeout` passed to `solve()`, and it still runs after the `expect_cloudflare_turnstile` block failed (widget missing → cookie will never arrive). | A pydoll solve with a short timeout, or any non-Turnstile/broken-widget failure path, now blocks up to ~10s beyond the caller's deadline before reporting `UNSOLVED`, and an abandoned call can leave the browser context alive past the service's own solve budget. | Track whether the Turnstile step actually entered/succeeded and skip polling if it didn't; cap the deadline with the remaining solve budget (`min(COOKIE_GRACE, timeout_deadline - now)`).

P2 | scripts/stealth_check.py:145 | `webdriver_stripped` only fires on `"webdriver" not in probe`, but `PROBE_JS` always emits the `webdriver` key; a stripped/undefined property arrives as `null` (or a dropped key, depending on evaluate serialization). The test fixture simulates stripping by deleting the key, so it does not exercise the real probe shape. | If Playwright returns `webdriver: None` for a deleted property, the gating check never fires and the self-check reports a pass for exactly the condition it exists to catch. | Treat missing **or** `None` as stripped (`probe.get("webdriver") is None`) and add a fixture/test with explicit `"webdriver": None`.

P2 | tests/test_stealth_check.py:114 | The `geometry_quantized` test only covers the "17 whole-pixel, 17 distinct" shape; the documented real baseline shape (13/17 whole-px, 3 distinct) and the non-blocking branch (`distinct < 3`, e.g. fallback fonts all identical) are untested, as is `probe_completeness`'s `fontWidths.length` check. | A regression in the `distinct >= 3` threshold or in the 17-entry length validation would not be caught by the offline suite; the tests imply coverage of the real failure mode that they don't have. | Add a case with 13 whole widths + 3 distinct (blocked), one with ≥5 whole widths and 1–2 distinct (passes), and one with `len(fontWidths) != 17` (blocked by `probe_incomplete`).

P2 | 计划书/CF-Bypass-Research-项目总状态与待办清单.md:142 | The state source still records `validate-doc-commands 18 份文档`, while the newly added verification record (`workflow_status.md`) reports `validate-doc-commands → 20 份文档`. | Operators auditing against the declared single source of truth see conflicting gate numbers for the same run; it reads as an unverified claim. | Update the 计划书 row to the current count (or mark it explicitly as a v6.6.0 snapshot) so both documents agree.

VERDICT: PASS
