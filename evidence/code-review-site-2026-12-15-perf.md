# 独立代码复审

- generated_at: 2026-12-15T19:39:57
- duration_sec: 227.5
- diff_bytes: 14914
- untracked_included: (none)
- exit_code: 0

---

P1 | site/scripts/check-bundle.mjs:66-92 | The new primary metric has no sanity guard: `maxRouteInitialJsGzipBytes` is `rows.length ? rows[0].bytes : 0`, and `resolveAsset` silently drops any `src` it cannot map to a file (returns `null`), so both an empty `htmlPages` and a basePath/URL-shape change yield 0–tiny numbers that pass the gate | The export emits `_next/...` relative or CDN-absolute script URLs (or CI runs against a partial `out/`), every route reports ~0 bytes, and the log prints `bundle OK: max route 0 / 155000 B` while a real first visit ships hundreds of KB — a false green on the exact regression this gate exists to catch (the old code had the analogous `threeChunkGzipBytes === 0` guard) | Fail with exit 1 when `htmlPages.length === 0`, and when a page resolves zero scripts or the resolved-script count is implausibly low; also error on a `src` containing `/_next/` that does not exist on disk instead of dropping it.

P2 | site/scripts/check-bundle.mjs:99 | `cssGzipBytes` is still an export-wide sum over every `.css` in `out/_next/static`, but it is now checked next to a per-route JS budget and tightened 25600 → 12000, while the header comment claims each asset class is budgeted in the new per-route shape | With both locales exported, two route stylesheets plus a shared chunk can sum over 12000 B even though no single visit downloads more than before → CI fails on an unchanged build, or passes while one route's CSS is over budget | Measure CSS per route the same way as JS (from each HTML's `<link rel="stylesheet">`), budget on the max route, and keep the export-wide sum as trend-only.

P2 | site/scripts/check-bundle.mjs:100 | `fontsGzipBytes` is `statSync(f).size` (raw, uncompressed bytes) but is named and reported as a gzip figure and compared against a gzip-flavoured budget, and only `out/_next/static` is scanned | Operators read the report as if all numbers are gzip -9 and misjudge headroom/regressions; a large `woff2` set trips a "gzip" budget that was never measured in gzip terms | Rename to `fontsRawBytes` (woff2 is already compressed) or drop the misleading `method` wording, and state the unit explicitly in the budget table.

P2 | site/scripts/check-bundle.mjs:104-110 | The report schema changed incompatibly: `initialJsGzipBytes` / `initialJsFiles` were removed and `totalExportJsGzipBytes` is not the equivalent quantity — it sums per-route totals, so every shared chunk is counted once per route | Anything consuming the ledger shape (the `plans/证据/ui-v1/bundle.json` consumers referenced by the removed comment) reads `undefined` or a much larger "export sum" and reports a false regression/improvement when trending | Keep emitting a unique-chunk sum under its own key (or keep the old key as an alias) and label the per-route sum explicitly as double-counting shared chunks; update the ledger docs in the same change.

P2 | site/scripts/check-bundle.mjs:78-84 | A referenced chunk that is missing from disk makes `gz()` call `readFileSync` on a non-existent path, throwing ENOENT out of the reduce | A stale HTML referencing a renamed chunk (partial/interrupted export) crashes the check with a stack trace instead of a clear budget failure, which reads like a script bug rather than a broken build | Guard with `existsSync` and emit a named error (`route X references missing chunk Y`) plus exit 1.

P2 | site/components/SceneShell.tsx:262-275 | Arming the 3D scene now depends entirely on the window `load` event (or `readyState === "complete"` at effect time); there is no upper-bound fallback as the removed `requestIdleCallback({timeout: 2000})` provided | On a slow connection where any subresource (hero image, font, third-party beacon) stalls, `load` is delayed by tens of seconds or never fires, so the hero permanently shows the static SVG even after the main thread goes idle — the scene silently never upgrades for exactly the users on bad networks | Add a safety bound, e.g. arm on `load` + 1500 ms *or* at an absolute deadline measured from effect start (or keep `requestIdleCallback` as the fallback), so arming cannot be blocked indefinitely by one hung request.

P2 | site/components/SiteHeader.tsx:18-24 | `nav` is now a required prop, but only `SiteShell` is updated in this diff; any other renderer of `SiteHeader` (custom `not-found`, a layout that bypasses `SiteShell`) becomes a TypeScript error | The static export build fails on a call site not covered here, or a caller passes a partial object and the header renders `undefined` labels | Make `nav` default to a `DICT[locale].nav` fallback inside `SiteHeader`, or grep/update all call sites in the same commit.

VERDICT: FAIL
