# 独立代码复审

- generated_at: 2026-12-31T23:16:33
- duration_sec: 212.4
- diff_bytes: 27591
- untracked_included: (none)
- exit_code: 0

---

P0: none
P1: none

P2 | site/components/BenchTabs.tsx:113 | `initial={false}` on the bar fill means every newly mounted panel's bars render at their final `scaleX` immediately, so the 0.45s `transition` (and its `reduce` branch) is inert — the grow animation the code describes never plays. | A visitor switching from "Solve latency" to "Engineering scale" sees the bars snap to full size instead of animating; the `transition`/`useReducedMotion` handling for the bars is dead code. | Either use `initial={reduce ? false : { scaleX: 0 }}` with `animate={{ scaleX: ... }}`, or drop the transition prop if instant rendering is intended.

P2 | site/components/BenchTabs.tsx:79 | `aria-controls` is emitted only on the selected tab, and because `AnimatePresence mode="wait"` keeps the old panel mounted for the 160ms exit before mounting the new one, the newly selected tab's `aria-controls` points to `${base}-panel-N` while no such element exists in the DOM; the panel also has no `tabIndex={0}` despite containing no focusable content. | A screen-reader user activating the second tab gets an ARIA relationship resolution that fails during the transition, and cannot move focus into the panel to review the scale data (APG tabs pattern requires a focusable panel when it has no focusable children). | Keep all panels mounted and toggle `hidden` (assign `aria-controls` on every tab), or set `tabIndex={0}` on the tabpanel and render the entering panel synchronously (`mode` removed / `popLayout`).

P2 | site/components/BenchTabsShell.tsx:31 | The chunk-load rejection is swallowed with no log/metric, and there is no error boundary around `<Tabs>`; the code only degrades to the fallback when the `import()` promise rejects, not when `BenchTabs` throws during render. | After a deploy where the hashed chunk exists but `motion`'s runtime API misbehaves (or any render throw in `BenchTabs`), the page crashes to the framework error overlay instead of showing the fallback the comment claims is "the designed degraded state", and a real 404 chunk fetch leaves no operator signal. | Log the failure in `.catch` (e.g., `console.warn`) and wrap `<Tabs .../>` in a small error boundary that renders `<BarChart items={fallbackItems} title={fallbackTitle} />`.

P2 | site/components/pages/Benchmarks.tsx:81 | `fallbackItems` re-derives the same `latency.map(...)` mapping that already built `tabs[0].items`, so the SSR/no-JS chart and the interactive latency tab are two independent copies. | A future edit to the latency tab (adding a benchmark id, reordering, changing the format call) silently diverges from the fallback chart, so no-JS/SSR and pre-hydration visitors see different data than JS visitors. | Build the latency items once (`const latencyItems = latency.map(...)`) and pass `tabs[0].items` / `latencyItems` as `fallbackItems` (and reuse the first tab label for `fallbackTitle`).

P2 | site/tests/e2e/bench-tabs.spec.ts:50 | The no-JS test asserts `figure svg[role=img]` (`.first()`), which is not scoped to the benchmark chart and never checks the fallback's title or data; and no test exercises the chunk-failure fallback or the displayed values/labels of the scale tab (only row counts). | A regression that confirms the fallback figure renders but with wrong title/items, or one where the `BenchTabs` chunk 404s and the shell stays on the fallback forever with stale content, passes the suite; wrong labels/values in "Engineering scale" also pass because only counts (4/3) are asserted. | Scope the selector to the chart card, assert the fallback title text and one known displayed value, add `page.route` to abort the `BenchTabs` chunk and assert the static chart remains visible, and assert at least one label/value pair on the scale tab.

VERDICT: PASS
