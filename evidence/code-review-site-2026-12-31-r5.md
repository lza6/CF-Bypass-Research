# 独立代码复审

- generated_at: 2027-01-01T02:56:52
- duration_sec: 284.2
- diff_bytes: 51055
- untracked_included: (none)
- exit_code: 0

---

P1 | site/scripts/check-seo-freshness.mjs:38 | The new "content anchor" gate does not do what its comment claims: `corpus` is the whole repo (`content`/`components`/`app`), `row.page` and `row.placement` are never consulted, English matching is substring-based (`corpus.includes("fix")` hits `prefix`/`fixture`), and the zh side passes if *any* whitespace token matches anywhere (tokens like `5` or `403` match any numeric literal in any `.ts`/`.tsx`) | A row claiming `/changelog/ H1: cloudflare solver changelog` passes even if `/changelog/` never mentions the term, and `5 秒盾 原理` passes solely because `5` appears in source — i.e. the exact "placement fiction" rows the comment says this catches still ship with `SEO freshness OK` | Resolve `row.page` to its page component/copy file(s), require every English word to match on a word boundary (`\b…\b`) and all zh tokens (or the full zh phrase) in that page's source; fail on unknown `page`.
P2 | site/components/pages/Benchmarks.tsx:32 | Normalisation lacks guards: `Math.log10(scaleValues[i]) / Math.log10(scaleMax)` with `scaleMax = Math.max(1, …)` divides by zero when all scale values are `1` (→ `Infinity`/`NaN` weights), and a `0` in `latency` makes `latencyMin / 0 = Infinity`, which `BenchTabs` clamps to a full-width bar | After a routine benchmark-data edit (e.g. only unit counts, or a `0.00 s` entry) the "lower is better" chart renders the zero/fast row as the *longest* bar or animates `scaleX: NaN` | Guard denominators (`scaleMax <= 1` → weight 1; filter/clamp non-positive values to an epsilon before taking the ratio).
P2 | site/tests/e2e/bench-tabs.spec.ts:53 | The spec and `site/scripts/live-e2e.mjs:335-346` hard-code data values (`"1510"`, `"18.43 s"`, `"Python 测试"`) and use a fixed `waitForTimeout(500)`; `a9/b0` they are brittle by construction | The next `data/benchmarks` update breaks the deployed-host smoke test with `bench tabs …` and the Playwright spec, implying the UI regressed when only the data changed; the fixed sleep flakes on slow hosts | Derive expected strings from `site/data/benchmarks` via `formatValue`, or assert structural facts (2 tabs, 3 rows, values non-empty, fastest row at full width) and poll instead of sleeping.
P2 | site/app/globals.css:467 | `.related__list a { display:inline-block; padding:10px 0 }` yields ~36px-tall hit targets, below the 44px minimum the new `.bench-tabs__tab` explicitly enforces | On touch devices the Related links are harder to activate / fail the project's own 44px touch-target convention | Set `min-height: 44px` with `display:inline-flex; align-items:center`.

VERDICT: FAIL
