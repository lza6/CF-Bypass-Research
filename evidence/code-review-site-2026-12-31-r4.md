# 独立代码复审

- generated_at: 2027-01-01T00:50:37
- duration_sec: 279.6
- diff_bytes: 33348
- untracked_included: (none)
- exit_code: 0

---

**Findings**

P0: none

P1: none

P2 | site/components/pages/Benchmarks.tsx:20 | The "Engineering scale" tab normalizes three counts of different units (`tests.python`, `tests.go`, `findings.total`) against a single max, so whichever count is largest dominates the axis and the other two bars collapse toward the `Math.max(0.05, …)` floor | E.g. if `findings.total` is 1510 and the test counts are in the tens/hundreds, the Python/Go rows render as ~5%-length stubs and the meaningful comparison (Python vs Go test count) is visually erased; the chart claims to show "scale" but only the top row is readable | Normalize each unit group separately, drop `findings.total` from the same bar list, or plot ratios/log scale with the axis max stated

P2 | site/components/pages/Benchmarks.tsx:31 | Latency bars use `1 - value / max`, which is linear in the *maximum* rather than an inverse scale; a single slow outlier (the 18.43 s Turnstile entry asserted in the e2e test) pushes every fast solver into a narrow ~0.9–0.95 band | With e.g. CFSolve 0.9 s vs Camoufox 1.4 s (a ~50% real difference), the bars differ by ~3%, so readers see three "identical" bars plus one tiny bar while the caption claims lower-is-better discrimination | Use an inverse/ratio scale (e.g. `min / value`, or normalize `1/value` against `1/min`) so fast-side differences remain visible, and state the scaling in the chart

P2 | site/components/BenchTabs.tsx:90 | `currentIndex` is clamped to `tabs.length - 1` but the `active` state and `onKeyDown` (which compares against `last = tabs.length - 1`) are not; if `tabs` ever shrinks between renders the two disagree | `active = 1` with a single remaining tab: `ArrowRight` sees `active (1) !== last (0)` and calls `select(2)`, setting state out of range and focusing nothing; focus is lost from the tablist | Clamp `active` in the keyboard handler (or drive selection from clamped `currentIndex`) and reset `active` when `tabs.length` changes

P2 | site/components/BenchTabsShell.tsx:13 | `TabsBoundary` sets `failed: true` with no `componentDidCatch` logging and never resets, unlike the chunk-load path which logs via `console.warn` | A render error inside `BenchTabs` silently swaps to the static chart with no console/signal to distinguish "chunk failed" from "chunk loaded and crashed", and any later valid props still show the fallback for the lifetime of the mount | Add `componentDidCatch` that logs the error (with the tab id) and reset `failed` in `getDerivedStateFromProps`/key when props change

P2 | site/tests/e2e/related.spec.ts:17 | The test only asserts count = 3, root-relative/locale prefix, and HTTP 200; it never asserts the *intended* targets or that a page does not link to itself or duplicate a key, so the `RELATED` map in `Related.tsx` can be mis-wired and still pass | Swapping the `how` and `docs` lists, or making `docs` include `"docs"` (self-link), leaves count = 3 and all links 200 → the "wrong NavKey" regression the header comment claims to catch is not actually covered | Assert the expected href set per route (or at minimum that no href resolves to the current page and that hrefs are unique)

VERDICT: PASS
