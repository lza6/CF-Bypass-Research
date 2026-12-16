# 独立代码复审

- generated_at: 2026-12-17T01:26:56
- duration_sec: 206.0
- diff_bytes: 44887
- untracked_included: (none)
- exit_code: 0

---

Reviewed the diff against the stated facts (export verified single basePath prefix, site r6/r7 PASS, gates run). No security boundary, data-loss, or core-path issue found; the static-export/`basePath` plumbing (`lib/paths.ts`, `next.config.ts` env inlining, `SiteShell` extraction, server-component `Reveal`) is internally consistent and idempotent where it must be.

P0: none

P1: none

P2 | site/components/SiteHeader.tsx:10 | `languageTarget` only maps exact matches in `PAGES`; any route present in the filesystem but not listed in `PAGES` (or future nested pages) silently falls back to the other locale's home instead of the previous path-preserving behavior | adding a route and forgetting `PAGES` sends language-toggle clicks to `/` / `/en/` with no build error or warning | either add a test asserting every exported route exists in `PAGES`, or keep the old prefix-swap as fallback for paths not in `PAGES`
P2 | site/app/globals.css:282 | `.scene--static .scene__labels { display: none; }` hides overlay labels at all widths, while the comment only establishes that the *narrow* static SVG carries node names | if the desktop static SVG lacks text labels, no-JS/reduced-motion desktop users lose the node names entirely (visibility/a11y regression) | verify the desktop static SVG contains the node names, or scope the hide rule to the same `@media (max-width: 640px)` block
P2 | site/lib/metadata.ts:26 | basePath handling is asymmetric: `icons` is manually prefixed with `withBasePath('/favicon.svg')` while `ogImageFor` relies on Next auto-prefixing (per the comment) | a Next upgrade that starts prefixing `icons` (or stops prefixing OG images) silently yields double or missing prefixes; the current pass depends on undocumented framework behavior | add an assertion in the basepath gate for both `<link rel="icon">` and `og:image` in exported HTML (or route both through one documented helper)
P2 | site/playwright.config.ts:15 | `reuseExistingServer: true` combined with the new `node scripts/serve-static.mjs 3100 out` command means a stale server from the old `python -m http.server` command (or any process on 3100) is reused | the basePath/trailing-slash/404 behavior of the new static server is then not exercised, and test results depend on local process state | use `reuseExistingServer: !process.env.CI` and/or a dedicated port for the basepath suite

VERDICT: PASS
