# 独立代码复审

- generated_at: 2027-01-01T00:18:57
- duration_sec: 568.5
- diff_bytes: 29537
- untracked_included: (none)
- exit_code: 0

---

P0: none

P1 | site/components/BenchTabs.tsx:115 | Latency rows use `scaleX: item.value / max` even though the tab label says “lower is better”, so the slowest result gets the longest bar. | On `/benchmarks/`, the 18.43 s solver fills the track to 100% while the fast route is a sliver; the dominant visual cue reads as “best/largest” for the worst result. | Add a per-tab `lowerIsBetter` direction flag and invert the ratio for latency (or render an explicit goodness/target encoding instead of raw magnitude).

P1 | site/tests/e2e/bench-tabs.spec.ts:52 | The no-JS test creates its own context with `browser.newContext(...)` but does not pass `baseURL`. | `page.goto("/benchmarks/")` has no base URL in that context and Playwright throws before the fallback assertions run, so the new no-JS test fails and never verifies the fallback. | Pass `baseURL` from `test.info().project.use.baseURL` into `newContext`, or use `test.use({ javaScriptEnabled: false })` with the standard context fixture.

P2 | site/tests/e2e/bench-tabs.spec.ts:81 | The chunk-discovery loop matches the first JS resource containing `"bench-tabs"`, but `BenchTabsShell.tsx` itself contains the literal `"[bench-tabs] chunk load failed..."` in the initial shell/page chunk. | Aborting that main chunk breaks hydration before the dynamic import; the server-rendered fallback still satisfies the assertions, so the test passes without exercising the `import().catch` path. | Identify the dynamic chunk by content unique to `BenchTabs` (e.g. `bench-tabs__bars` or `LazyMotion`), or record the exact post-hydration chunk request, and assert the degraded-state warning.

P2 | site/components/BenchTabs.tsx:94 | `AnimatePresence` has no `mode="wait"` and the exiting panel keeps `role="tabpanel"` plus `tabIndex=0`, so two tabpanels coexist during the transition. | A keyboard or screen-reader user can encounter/focus the stale panel whose tab is no longer selected; rapid switching back also risks duplicate `${base}-panel-N` ids while exit is pending. | Use `mode="wait"` or mark the exiting panel `aria-hidden`/`inert` and ensure ids/keys remain unique during exit.

P2 | site/components/Related.tsx:5 | The new `RELATED` map, related-link rendering, and sitemap `x-default` alternates have no tests. | A wrong `NavKey` or `PAGES` locale path would ship broken/404 related links or an incorrect default hreflang without CI noticing. | Add e2e assertions that each related link resolves and preserves locale, plus a sitemap test asserting each entry has `zh-CN`, `en`, and `x-default`.

VERDICT: FAIL
