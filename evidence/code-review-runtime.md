# 独立代码复审

- generated_at: 2026-12-14T09:05:38
- duration_sec: 1411.7
- diff_bytes: 78005
- untracked_included: (none)
- exit_code: 0

---

## Findings

P1 | site/scripts/check-basepath.mjs:36 | The new gate builds with `NEXT_PUBLIC_SITE_URL=https://ci.cf-solver.dev/CF-Bypass-Research` (a path inside the origin), but the companion change site/README.md now documents — `check-env` rejecting only a *disagreement* between that path and `SITE_BASE_PATH`, plus `verify:out` catching an empty-prefix/path-URL mismatch — is not present anywhere in this diff (`scripts/check-env.mjs`, `scripts/verify-out.mjs` unchanged). Under the previously documented rule ("check-env rejects a path inside NEXT_PUBLIC_SITE_URL") any path fails the build. | `npm run test:basepath` → `npm run build` exits non-zero → the new `site-ci` step is red on every push and `plans/证据/ui-v1/basepath-check.json` is never produced, so the gate cannot distinguish a real regression from a permanently broken job. | Ship the `check-env`/`verify-out` changes in the same diff, or build with an origin-only `NEXT_PUBLIC_SITE_URL` and assert the prefix purely from the emitted HTML/metadata.

P2 | site/scripts/live-e2e.mjs:150 | `faviconPrefixed` requires `link[rel=icon]` href to be root-relative (`startsWith('/CF-Bypass-Research/')`), but `icons: { icon: withBasePath('/favicon.svg') }` is resolved through `metadataBase` by Next; if the href is emitted absolute (`https://lza6.github.io/CF-Bypass-Research/favicon.svg`) the check fails although the favicon returns 200. | `npm run test:live` reports `favicon ... prefixed=false status=200` and exits 1 on a healthy deploy. | Compare `new URL(iconHref, BASE).pathname.startsWith(basePath + '/')` instead of the raw attribute.

P2 | site/scripts/live-e2e.mjs:186 | `i.langUrl = page.url()` is read right after `waitForResponse(...isNavigationRequest())`, which resolves at response headers, before the frame commits. | The language-toggle assertion intermittently reads the old `/docs/` URL and fails `includes('/en/docs/')`, producing flaky red runs. | `await page.waitForURL(u => u.pathname.includes('/en/docs/'))` before reading `page.url()`.

P2 | site/scripts/verify-site.mjs:127 | The mode contexts are created with `browser.newContext(mode)` where `mode` carries `name` (not a Playwright option, silently ignored) and `contrast: 'more'` (only honoured on Playwright ≥1.51). | On an older Playwright the "contrast-more" pass silently re-runs the default rendering and reports zero violations — a green result that certifies nothing. | Drop `name`, and assert the emulation took effect (e.g. `matchMedia('(prefers-contrast: more)').matches`) or gate on the Playwright version.

P2 | site/scripts/button-matrix.mjs:60 | Any locator/wait failure inside the six blocks throws out of the `try`, so the `finally` closes the browser and the script exits before `writeFileSync(EVIDENCE, …)`. | A missing `.code__bar button` or `.pipeline__item.is-active` produces an unhandled stack trace with **no** `evidence/button-matrix-*.json`, losing the partial results for the five controls that passed. | Wrap each block in its own try/catch that records a failed control, and write the report in the `finally`.

P2 | site/README.md:44 | README advertises `test:live` as "14 routes axe + 11-viewport matrix", but `WIDTHS` in live-e2e.mjs has 13 entries (× 3 routes = 39 viewport checks). | Reviewers/operators auditing coverage from the README under-count what actually runs, or chase a phantom missing viewport. | Fix the README number (or the array) so the documented matrix matches the script.

P2 | site/data/benchmarks.ts:128 | `tests.python` is bumped 1377→1394 with `source: "docs/facts.json"`, but `docs/facts.json` is not updated in this diff, so the metric now cites a provenance file that still reports 1377 (and the changelog claims 1394 tests / 91% coverage / 46 real calls / 40 E2E as verified). | Anyone cross-checking the displayed number against its cited source sees a mismatch; any facts-vs-benchmarks consistency check fails. | Update `docs/facts.json` (and the other track counts referenced in the 6.8.2 changelog entry) in the same change.

VERDICT: FAIL
