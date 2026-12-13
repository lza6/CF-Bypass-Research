# 独立代码复审

- generated_at: 2026-12-13T15:52:28
- duration_sec: 183.3
- diff_bytes: 6293
- untracked_included: (none)
- exit_code: 0

---

Reviewed the diff as a standalone unit (stub page JS bridge + state reader + click-policy helpers). I could not verify callers (`_click_turnstile`, deadline values, `READ_TURNSTILE_TOKEN` importers) since they are outside the diff; findings below avoid assuming their contents.

P0: none

P1: none

P2 | solver/challenges.py:229 | `READ_TURNSTILE_STATE` is a module-level JS string interpolated with `% TURNSTILE_SELECTOR`; the JS itself contains no `%` today, but if `TURNSTILE_SELECTOR` or any future edit introduces a literal `%` (e.g. a `%`-encoded selector) the `%` operator raises at import time and takes down the whole solver module, not just this path | failure scenario: someone widens the selector to `[name*=cf-turnstile-response i]`-style or adds `100%` in a comment → `ValueError: unsupported format character` on import | build the JS with `.replace("__SELECTOR__", TURNSTILE_SELECTOR)` or pass the selector as an evaluate argument instead of `%`-formatting.

P2 | solver/challenges.py:246 | `TURNSTILE_CLICK_OFFSET_X = 27` is justified by the comment "checkbox 左缘(16px) + 半宽(14px)", which sums to 30, not 27; the emitted docstring also re-states 27 without the derivation matching | failure scenario: a future maintainer retunes against the comment, shifts the constant by 3px and misses the checkbox, silently reintroducing the deadline spin this change is fixing | either correct the comment to describe the measured 27px/`(35,42)` hit directly, or compute the offset from the two real constants so comment and value cannot drift.

P2 | solver/challenges.py:~248 | `turnstile_click_point` derives `y` from the host box midpoint and the comment admits the fallback selector `#ts > div` can be the outer container (measured height 68.5 vs standard 65), while `build_turnstile_stub` lets the caller inject arbitrary `__OPTIONS__` (size/theme/appearance) that change widget geometry; `_click_turnstile` is documented as guaranteeing box *validity*, not widget *layout* | failure scenario: a compact/interaction-only or non-default-theme widget renders with a different checkbox offset, the click lands on empty widget chrome, `interactive` stays 1, the second click is spent, and the caller falls back to a generic timeout with no distinguishing error | derive the point from the tallest-priority inner selector only (fail closed if the inner box is absent) and/or assert the rendered widget size before clicking.

P2 | solver/challenges.py:~97 | the postMessage `ORIGINS` allowlist includes `https://challenges-staging.cloudflare.com` in a page that is served for production solves | failure scenario: any frame served from the staging challenge domain (which is not the same trust boundary as production) can drive `data-cf-interactive` / `data-cf-error` on a production solve, steering clicks or planting a fake error string in the failure copy | gate the staging origin behind a debug/env flag, or restrict the production stub to the two production origins.

P2 | solver/challenges.py:~140 | the `boot()` diagnostic gives up permanently at 15s (`return` after setting `turnstile-script-not-loaded`) and the threshold is independent of the caller's wait deadline | failure scenario A: api.js finishes at ~15.2s (slow CDN) — the script is never rendered even though it loaded; failure scenario B: the caller's polling deadline is < 15s (the common case for these solves), so the "avoids a generic timeout" diagnostic is never read and the caller still reports the generic timeout | keep retrying after latching the diagnostic (or re-check `window.turnstile` in a later tick), and set the stub's cap from the caller-supplied deadline rather than a hard-coded 15s.

P2 | solver/challenges.py:245 | the two new pure helpers (`turnstile_should_click`, `turnstile_click_point`) carry all the policy edge cases (clicks at max, `since_click` exactly at the 4.5s boundary, zero/absent `since_click` on the first call, box with height 0) and no tests accompany the change | failure scenario: a later refactor flips `>=` to `>` or passes milliseconds as `since_click`; nothing catches it, and the only symptom is "second click never happens" buried in a generic timeout | add unit tests for the boundary rows (`clicks=0/1/2`, `since_click=4.49/4.5`, token present, interactive false) and a box-to-point table.

VERDICT: PASS
