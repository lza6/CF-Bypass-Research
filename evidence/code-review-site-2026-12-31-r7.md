# 独立代码复审

- generated_at: 2027-01-01T11:03:23
- duration_sec: 719.7
- diff_bytes: 57449
- untracked_included: (none)
- exit_code: 0

---

P1 | site/scripts/check-seo-freshness.mjs:86 | The new anchor check validates `row.en` words against the **Chinese** HTML (`outFileFor(row.page)` always resolves the zh route, e.g. `out/how-it-works/index.html`); `/en/...` pages are never opened. So every English-only term in `row.en` is required to appear in Chinese copy, and regressions in the English pages — which are the actual targets of the `en` queries — are never detected. | Concrete failure: `row.en = "cloudflare 403 fix"` on `/how-it-works/` fails because "fix" is not on the zh page (this is exactly why rows had to be gap-flagged), while deleting "cloudflare 403" from `/en/how-it-works/` still passes CI. Fix: resolve the HTML per locale (check zh tokens against `out/<page>/index.html` and en words against `out/en/<page>/index.html`, or check both locales for both token sets) and handle pages that have no localized variant explicitly.

P1 | site/seo/keywords.json:15 | 22 of the 23 rows touched in this diff are now marked `"gap": true`, including head rows whose `placement` claims they are already in "H1, title, description" and "H2, code". With the locale bug above plus these flags, the anchor gate is effectively inert: CI exits 0 with "SEO anchor OK: ~1 anchored, ~22 gap-acknowledged". | Concrete failure: an edit that removes all target phrases from, say, `/how-it-works/` passes both the freshness and anchor checks unchanged; the reported "anchored" count gives operators false confidence that copy coverage is enforced. Fix: after fixing the checker, only keep `gap: true` on rows genuinely not yet covered, add the missing copy for the H1/H2-placement rows, and fail when the anchored count drops below a floor instead of accepting an arbitrary number of gaps.

P2 | site/tests/e2e/site.spec.ts:234 | The new hydration-settle predicate `document.querySelector('[data-variant="wall"]')?.getAttribute("data-scene") !== "static"` evaluates `undefined !== "static"` → `true` when the element is not yet in the DOM, so `waitForFunction` resolves immediately instead of waiting. | Concrete failure: under slow parsing/streaming the wall node is absent at `load`, the wait returns at once, the following `locator.getAttribute("data-scene")` resolves to `"static"`, and the test skips — the exact hydration race this change was meant to remove reappears intermittently. Fix: `const el = document.querySelector('[data-variant="wall"]'); return !!el && el.getAttribute("data-scene") !== "static";`.

P2 | site/components/BenchTabs.tsx:84 | `onKeyDown` handles `ArrowLeft`/`ArrowRight` without checking `event.altKey`/`event.metaKey`/`event.ctrlKey` or `event.defaultPrevented`, and calls `preventDefault()` unconditionally. | Concrete failure: with focus on a tab, Alt+ArrowLeft (browser Back on Windows/Linux) or Alt+ArrowRight is swallowed and switches tabs instead of navigating history, trapping a keyboard user on the page. Fix: early-return when `event.altKey || event.ctrlKey || event.metaKey`.

P2 | site/components/BenchTabsShell.tsx:36 | A single failed dynamic-import request (e.g. one 503 during a rolling deploy) permanently leaves `Tabs` as `null` for that mount; there is no retry and the only signal is a `console.warn` in the visitor's console, invisible to operators. | Concrete failure: users landing during a deploy see the static bar chart with no interactive view switch for the whole navigation, and the failure never surfaces in the existing client error reporting, so the regression is invisible until someone checks the JS console. Fix: retry the import once (bounded backoff), and route the final failure through the same error-reporting hook used elsewhere instead of `console.warn` only.

VERDICT: FAIL
