# 独立代码复审

- generated_at: 2026-12-13T16:04:30
- duration_sec: 153.1
- diff_bytes: 7356
- untracked_included: (none)
- exit_code: 0

---

P0: none

P1: none

P2 | site/scripts/live-shots.mjs:30 | per-target `page.goto`/screenshot is not wrapped in try/catch, and `browser`/`context` are not closed in `finally`; one navigation timeout or page crash aborts the whole matrix and leaves Chromium running | a 60s timeout on `/en/changelog/` kills collection for all remaining viewport/theme combos, and the operator sees a stack trace instead of the `failures=N` summary or a deterministic exit code | wrap each target in try/catch that logs `ok:false` and increments `failures`, and close context/browser in `finally`.

P2 | site/scripts/live-shots.mjs:31-33 | screenshots are written for every navigation before `ok` is computed, so a 404/500 or half-rendered page still lands in `plans/证据/...` under a normal `live-*.jpg` name | an unsuccessful smoke run leaves broken/blank JPEGs in the evidence directory alongside real evidence, and they are only distinguishable by a log line | write the screenshot only when `status === 200` (or use a `failed-` filename prefix), and include the screenshot path in the failure log so evidence stays unambiguous.

VERDICT: PASS
