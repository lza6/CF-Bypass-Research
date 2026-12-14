# 独立代码复审

- generated_at: 2026-12-14T08:17:59
- duration_sec: 352.0
- diff_bytes: 74027
- untracked_included: (none)
- exit_code: 0

---

P0: none

P1: none

P2:
- P2 | site/scripts/live-e2e.mjs:335 | reduced-motion check uses `parseFloat(getComputedStyle(el).transitionDuration)` and treats the number as seconds; `parseFloat("0.01ms")` returns `0.01`, so the standard override `transition-duration: 0.01ms !important` is classified as a "slow transition" | a build that correctly disables motion with the common `0.01ms` snippet makes `report.reducedMotion.ok=false`, `test:live` exits 1 and the evidence JSON claims reduced motion is broken | parse each comma-separated value with its unit (`ms` vs `s`) into seconds, and treat anything ≤1ms as disabled
- P2 | site/scripts/button-matrix.mjs:150 | the evidence JSON and failure summary are only produced after the `try` block completes; any thrown step (selector missing, 30s click timeout, server never became ready) runs `finally` and then propagates, so `writeFileSync`/`console.error` never execute | the run that needs evidence most is exactly the one with no `evidence/button-matrix-*.json` and no per-control detail, only a raw stack trace | wrap the body in `catch`, push the error into `failures`, and write the report in `finally`
- P2 | site/scripts/check-basepath.mjs:31 | the `run()` helper only listens for `'exit'`; a `'error'` event from `spawn` (npm not on PATH, EACCES) never settles the promise | the CI job hangs until the workflow-level timeout instead of failing with "npm could not be started" | add `child.on('error', …)` resolving a non-zero code (and optionally a build timeout)
- P2 | site/scripts/check-basepath.mjs:44 | on `build !== 0` the script calls `process.exit(1)` before writing `plans/证据/ui-v1/basepath-check.json`, and the workflow uploads with `if-no-files-found: ignore` | when the prefixed build breaks, the failing job produces no artifact at all, so the operator cannot see which env/prefix was used or where it failed | write the report (with the build exit code) before exiting, or move the build into the `try` whose `finally` writes the file
- P2 | site/README.md:44 | README documents `test:live` as "14 routes axe + 11-viewport matrix", but `WIDTHS` in `site/scripts/live-e2e.mjs` contains 13 widths (320…1440) × 3 routes | operators relying on the doc under-check the coverage actually asserted and may not notice a width silently dropped/added later | state 13 (or derive the number from `WIDTHS.length` when printing the summary)
- P2 | site/scripts/load-test.mjs:9 | the header says "never the public host", but `BASE` is taken verbatim from `argv[2]` with no guard | `npm run test:load -- https://lza6.github.io/CF-Bypass-Research 6000 32` drives 6000 requests at the public origin and can get the account rate-limited or flagged | reject non-loopback hosts unless an explicit `ALLOW_REMOTE=1` is set
- P2 | site/lib/paths.ts:11 | `withBasePath` is not idempotent and both helpers compare with bare `startsWith(BASE_PATH)` (no segment boundary) | a caller that passes an already-prefixed href (e.g. `ButtonLink href={withBasePath(PAGES.docs[l])}`, now that `ui.tsx` prefixes internally) yields `/CF-Bypass-Research/CF-Bypass-Research/docs/` → 404, and `stripBasePath("/CF-Bypass-ResearchXYZ/...")` truncates mid-segment | return early when `path === BASE_PATH || path.startsWith(BASE_PATH + "/")`, and use the same segment check in `stripBasePath`

VERDICT: PASS
