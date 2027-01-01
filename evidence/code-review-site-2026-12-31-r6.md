# 独立代码复审

- generated_at: 2027-01-01T03:29:37
- duration_sec: 360.4
- diff_bytes: 55446
- untracked_included: (none)
- exit_code: 0

---

P1 | site/scripts/check-seo-freshness.mjs:76 | The "anchor" gate matches keywords against raw TSX source plus the site-wide `meta` block instead of the rendered page copy, so it does not enforce the contract its header claims ("every keyword row must anchor to its own page's copy"). | A row like `{ "en": "failure modes" }` or `{ "zh": "授权 边界" }` passes because the words appear in a comment/className in `How.tsx`, or only in the shared `meta` block that is concatenated into every page's `pageSrc`; the script prints no failure while the visible page text never contains the phrase. | Extract visible text from the exported HTML for the row's route and locale (strip tags/scripts, exclude `<head>`/meta) and assert the row's words appear there; do not include the shared meta or component source.

P2 | site/seo/keywords.json:19 | Real target queries were rewritten into content-descriptor fragments so the new checker passes (`CF 五秒盾`→`盾的类型 检测`, `cf_clearance 多久过期`→`cf_clearance 成对`, `无头浏览器 过盾`→`无头环境`, `版本记录`, `实测数据 日期 条件 来源`), replacing terms users actually search with restatements of existing copy. | Operators reading the keyword matrix (and the "SEO freshness OK" output) now believe the site targets queries like "cf_clearance 成对" while the high-intent support/head terms were silently dropped; the gate is self-satisfying rather than measuring coverage. | Restore the real target queries and mark rows whose copy does not yet cover them as explicit gaps in the checker, rather than editing the targets to match the copy.

P2 | site/components/BenchTabsShell.tsx:5 | `BarChart` (previously rendered by the server component `Benchmarks.tsx`, shipping zero client JS) is now imported directly by this `"use client"` shell, pulling the chart component into the route's initial client bundle — contradicting the comment that only the motion payload is deferred. | /benchmarks/ first-visit JS grows by the BarChart component plus its hydration even though the fallback is supposed to be static, eating into `maxRouteInitialJsGzipBytes`. | Render the static fallback in the server page and pass it as a slot/`fallback` prop (`<BenchTabsShell fallback={<BarChart …/>}>`), keeping `BarChart` out of the client module graph.

P2 | site/components/BenchTabs.tsx:103 | `AnimatePresence` has no `mode="wait"` and the exiting panel remains a normal grid item of `.bench-tabs` for the 160 ms exit, so two panels are laid out simultaneously. | Every tab switch momentarily renders the old panel under the new one, doubling the block's height inside the Card and pushing the section below it down/up — a visible layout jump on each click (and the e2e tests have to poll around the two-panel state). | Either use `<AnimatePresence mode="wait">` (delay enter until exit finishes) or position the exiting panel absolutely so it does not occupy grid flow. |

VERDICT: FAIL
