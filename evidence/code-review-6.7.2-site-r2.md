# 独立代码复审

- generated_at: 2026-12-12T18:32:19
- duration_sec: 604.9
- diff_bytes: 11201
- untracked_included: (none)
- exit_code: 0

---

P0: none

P1: none

P2 | site/components/MetricCountUp.tsx:40 | The pre-paint reset was removed: the effect no longer zeroes the value at hydration, and `setDisplay(format(0))` now runs only when the IntersectionObserver callback fires (after the first paint). | A metric that is already in the viewport on load (or scrolled in while the observer callback is pending) paints the final number from the static HTML, then snaps to 0 and counts up — exactly the "value jitter" the changelog claims to fix. Metrics that used to be pre-set to 0 now show the final number before animating. | Reset to 0 before paint for elements that are already intersecting (e.g. check `el.getBoundingClientRect()` in a layout effect and omit elements that are far below the fold), so no final→0 repaint is visible.

P2 | site/components/MetricCountUp.tsx:48 | `played.current` is never reset and `display` holds a string built from the previous `value`, yet the effect depends on `[parsed?.num, value]` (author anticipates the prop changing). | If the parent re-renders with a new `value` (locale/format change, live benchmark data) the effect re-runs, the observer fires, `start()` returns on the `played` guard, and `display` still renders the *old* string — the metric shows a stale number indefinitely; if the change happens mid-animation the run is cancelled at an intermediate frame and freezes there. | On `value` change reset `played.current = false` and `setDisplay(null)` (or key/remount the animation), and cancel+restart the rAF in that path.

P2 | site/scripts/ui-shots.mjs:98 | The FAQ screenshot fabricates the expanded state with `faq.evaluate(d => d.open = true)` instead of exercising the real toggle, and no assertion/waiter confirms the panel actually rendered. | If the FAQ is a controlled `<details>` (React `onToggle`/animation), the DOM flag can be reverted on the next render and the shot may capture a collapsed or mid-transition panel, so "FAQ screenshot evidence" does not prove the interactive expansion works. | Click the summary like a user, wait for `details[open]` and the transition to settle, then screenshot.

P2 | site/scripts/ui-shots.mjs:97 | Closing the mobile menu with a blind second `page.click('details.mobile-menu summary')` is not state-verified. | If the menu is already closed at that point (first click missed/auto-closed, or the summary is covered by the overlay) the click *opens* it, the overlay covers the FAQ again and the "fix" silently regresses; conversely, if the overlay intercepts the pointer the click times out and the script dies mid-sequence. | Assert `details.mobile-menu[open]` before/after toggling, or force-close via `evaluate(d => d.open = false)` and wait, then verify `.faq` is unobscured before the shot.

P2 | site/content/site.ts:442 | The 6.7.2 changelog (both locales) advertises security-relevant behavior changes — verify rejection now returns `solved:false`, cfsolve error matching from real stderr, retryable semantics, SSRF/malformed-input/signature-binding tests, "1350 tests, realcalls 46/46" — but this working tree contains only site/docs edits plus a benchmark counter bump (`site/data/benchmarks.ts:128`). | Operators/API consumers may rely on the documented contract (e.g. a rejected verify yielding `solved:false`) that is not present in the reviewed tree; the published "1350 tests" figure is likewise unverifiable here. | Land the underlying code/tests in the same release tree (or trim the entry) and keep the benchmark count derived from CI rather than a hand-edited constant.

VERDICT: PASS
