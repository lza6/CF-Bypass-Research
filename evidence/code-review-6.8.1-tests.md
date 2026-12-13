# 独立代码复审

- generated_at: 2026-12-13T15:57:06
- duration_sec: 262.3
- diff_bytes: 11612
- untracked_included: (none)
- exit_code: 0

---

P0: none

P1: none

P2 | tests/test_challenges.py:404 | The "must early-exit" assertion is vacuous: `s.solve(timeout=1.5)` can burn the entire budget and still satisfy `< 3s`, so the stated property (配置类错误必须早退，不能等满预算) is never actually verified | A regression that lets error="110100" poll to the deadline passes this test while operators still eat the full wait | Use a larger solve timeout (e.g. 5s) and assert elapsed is well under it (e.g. < 1s), or inject a fake clock and assert the loop exits after the first read.

P2 | tests/test_challenges.py:293 | The stub-bridge tests only assert literal substrings (`data-cf-interactive`, `interactiveBegin`, `cloudflare-challenge`, `data-cf-error`) exist in the HTML; the listener, event name handling, target element, and origin/filter logic are never executed | A stub that attaches to the wrong message, writes the attribute on a different element, or is syntactically broken still passes every fake-driven test, and the original spin-to-deadline bug reappears in production undetected | Execute the stub JS with a minimal harness (node/jsdom or an in-page evaluate) dispatching a fake `interactiveBegin`/error postMessage and assert the DOM attributes change on the element used by `TURNSTILE_SELECTOR`.

P2 | tests/test_challenges.py:310 | `test_turnstile_click_point_is_on_checkbox` merely restates the implementation formula (`box.x + offset`, `box.y + height/2`), so it cannot detect a wrong offset constant or a widget whose checkbox sits elsewhere in the box | If `TURNSTILE_CLICK_OFFSET_X` is changed to an off-checkbox value, the test still passes while real clicks miss and no token appears | Assert the point lies strictly inside the widget box and near the expected checkbox region derived from a recorded real render, rather than duplicating the formula.

P2 | tests/test_service.py:110 | `FakeLocator.bounding_box` simulates a timeout with a plain `RuntimeError("Timeout waiting for element (fake)")`, while real Playwright raises `playwright.sync_api.TimeoutError`, and the fake returns instantly regardless of the `timeout` kwarg; the fallback-selector tests therefore don't exercise the actual exception/none-layout contract production must handle | A production change narrowing the catch to the Playwright timeout type (or relying on the real wait semantics for late layout) is not represented by these tests, and the fake's behavior cannot distinguish those cases | Raise the real `TimeoutError` type (or a shared alias production catches) and model a transient absent-then-present layout with a call-count-based fake.

P2 | tests/test_challenges.py:352 | `assert len(b.clicks) == ch.TURNSTILE_MAX_CLICKS` depends on a wall-clock patched settle (0.05s) and the solver's internal poll cadence; if the loop checks state less often than the settle window, or the constant is bound by value in the solver module, the count comes out short | Slow CI or an import-by-value refactor makes this a flaky red test, or inversely it silently stops exercising the bound | Inject a clock/sleep into the solver (or force settle to 0) and assert clicks stop at MAX_CLICKS after the budget, independent of wall-clock timing.

P2 | tests/test_challenges.py:387 | `test_turnstile_state_reader_uses_shared_selector` asserts a substring inside the `READ_TURNSTILE_STATE` source; harmless reformatting breaks it, and because `FakePage.evaluate` keys only on `"data-cf-interactive"` and ignores `arg`, the test can't confirm the selector is actually passed/used by the read call | The reader silently switches to a different selector used only for reading while the click path still targets the old one, and both tests stay green | Have `FakePage.evaluate` record the expression and arg, then assert the read call uses `TURNSTILE_SELECTOR` (and that click and read agree).

VERDICT: PASS
