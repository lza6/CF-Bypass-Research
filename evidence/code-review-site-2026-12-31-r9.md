# 独立代码复审

- generated_at: 2027-01-01T11:59:08
- duration_sec: 285.8
- diff_bytes: 64607
- untracked_included: (none)
- exit_code: 0

---

Review of the working-tree diff (site-only: theme retune, lazy `BenchTabs` view switcher, `Related` links, SEO anchor check, bundle/out/e2e checks). No security, auth, SSRF, or data-integrity surface is touched; the lazy-chunk shell/fallback and keyboard/ARIA wiring in `BenchTabs` are sound, and the e2e specs exercise real behavior (chunk abort + retry, no-JS fallback, exact related targets).

P0: none

P1: none

P2 | site/components/BenchTabs.tsx:15-17 | The `BenchTabItem.weight` contract comment states weight is "the ratio of the fastest value to this one, so a longer bar always reads as the better result", but the only caller (`Benchmarks.tsx`) computes `value / slowest`, so the slowest solver gets the longest bar. | A later caller trusting the documented invariant would invert a series (e.g., flip latency bars) and misreport which row is better | Rewrite the comment to describe only "0..1 bar length; direction is caller-defined", or move the direction normalization (fastest/this vs this/slowest) into the component behind an explicit `lowerIsBetter` flag.

P2 | site/components/pages/Benchmarks.tsx:96-105 | The static fallback caption was changed from "求解延迟（秒，数值越低越好）" to "求解延迟（秒）", dropping the "lower is better" hint, while the fallback bars still encode raw magnitude (Camoufox 19.56 s = full-length bar, turnstile 6 s = short bar). | With JS disabled or the lazy chunk permanently failing (the designed degraded state), a reader sees the slowest solver with the longest bar and no indication that longer is worse | Restore the direction hint in the fallback title (or render the note text in the fallback) and update the pinned `figcaption` assertion in `site/tests/e2e/bench-tabs.spec.ts:131`.

P2 | site/scripts/check-seo-freshness.mjs:88-101 | `visibleText` matches against the entire `<body>` after only removing `<script>`/`<style>`/tags; shared header/nav/footer chrome stays in the haystack. | Rows whose own page copy is missing can still be counted as "anchored" because the site nav renders "Changelog", "Benchmarks", "Docs" (and the brand string) on every page — e.g. the `cloudflare 求解器 更新日志` row passes via nav/brand text rather than changelog copy, so the check gives false confidence | Slice the text from `<main>` (or strip `<header>`, `<nav>`, `<footer>` blocks) before matching so only page-level copy can satisfy a row.

P2 | site/scripts/check-seo-freshness.mjs:117-121 | Asymmetric token logic: the English side fails if *any* token (including stopwords, 2-char words, and hyphen-split fragments like `self`/`hosted`) is absent, while the Chinese side passes on any single token plus a non-empty token list. | A covered row fails CI on an incidental wording change (e.g., copy says "tests" but the row says "testing", or "self hosted" loses the hyphen), and the error message points at copy that is in fact present | Compare lowercased, hyphen/space-normalized phrases (or require a majority/subset of content words, excluding a small stopword list) and apply the same rule to both locales.

P2 | site/seo/keywords.json:136-140 | The `curl_cffi ja3 指纹` row was repointed to `/how-it-works/` but keeps `"placement": "H2, data table"`; the data table lives on `/benchmarks/`, while `/how-it-works/` has the mechanism H2 and code blocks. | Anyone auditing keyword placement (or a future check that validates `placement` against the DOM) is pointed at a section that does not exist on the new page | Update `placement` to the actual anchor on `/how-it-works/` (e.g., "H2, mechanism").

P2 | site/tests/e2e/site.spec.ts:230-243 | The added 5 s `waitForFunction` only distinguishes hydration lag from no-WebGL; when the 3D scene genuinely never leaves `data-scene="static"` the test still skips instead of failing. | A regression that stops the wall scene from arming (the exact failure this spec is named for) is silently reported as a skip on any machine where WebGL is assumed available, so the suite stays green | Gate the skip on an explicit capability probe (e.g., `canvas.getContext('webgl')` presence) and fail when WebGL is available but `data-scene` remains `static` after the wait.

VERDICT: PASS
