# CF Solver public site

Static product site for `CF-Bypass-Research`. Next.js App Router, static export,
CSS-driven reveals, and two WebGL scenes with a static fallback.

This directory is independent of the Python solver. It never calls `/solve`,
`/detect`, `/health`, or any other service endpoint. It is an entry point plus a
dated evidence surface; the repository `docs/` remains the source of truth.

## Stack

| Item | Version |
|---|---|
| Next.js | 16.4.5 |
| React / React DOM | 19.3.1 |
| three / @react-three/fiber | 0.187.0 / 9.8.2 |
| Tailwind CSS | 4.3.4 |
| TypeScript | 5.9.3 |

`@react-three/drei` and `motion` were removed: the scenes only needed HTML labels
and one line primitive, while the remaining reveals run through CSS. Labels are
DOM overlays; connectors are mesh boxes.

## Commands

```bash
npm ci
npm run dev            # local dev
npm run build          # prebuild env check -> static export -> postbuild OG freeze + artifact check
npm run preview        # python -m http.server 3000 --directory out
npm run lint
npm run typecheck
npm run test:content   # locale parity, title/description limits, benchmark schema, keyword freshness
npm run test:tokens    # no hardcoded colors outside the token / 3D whitelist
npm run test:contrast  # WCAG contrast for dark/light tokens
npm run test:seo       # keyword rows + 120-day freshness
npm run csp            # add CSP meta to every HTML, write cache-aware out/_headers
npm run verify:csp     # reject unsafe-inline/eval, missing hashes, external resources or cache rules
npm run verify:out     # canonical/hreflang/sitemap/robots/JSON-LD/OG/placeholder scan
npm run verify:site    # Playwright routes, hreflang, JSON-LD, axe, reduced-motion, no-WebGL
npm run test:e2e       # Playwright runtime errors, keyboard focus, reduced-motion, CLS
npm run serve:out      # node static server for out/ (backlog 511; python http.server defaults to 5 and fails at 32 concurrency)
npm run test:live      # live acceptance against the deployed site: 14 routes axe + 13-viewport matrix (39 checks) + stepper/language interactions
npm run test:load      # local static-site load test (6000 requests / 32 concurrency against 127.0.0.1:3101)
npm run test:basepath  # rebuild with SITE_BASE_PATH, serve under the prefix, follow every internal link
npm run test:matrix    # click every interactive control, assert its state change, keep screenshots + JSON
node scripts/ui-shots.mjs http://127.0.0.1:3100 ../plans/证据/site-ui-shots  # 16 exported routes x 4 viewports x dark/light + interactive states (132); pass the output dir as the 2nd arg
npm run test:bundle    # gzip budget gate (initial <=155000 / three <=266240 / css <=12000 / fonts <=90000 B)
npm run lighthouse     # desktop preset（error 级硬门禁）
npm run lighthouse:mobile  # mobile preset（性能/TBT warn，a11y/BP/SEO error）
```

Current acceptance summary: `../evidence/site-acceptance.json` (gate / ui / realcalls / e2e / review, bound to code_sha and the gh-pages deploy commit; checked by `scripts/check-acceptance.mjs`). Earlier snapshots `../evidence/site-frontend-2026-12-11.json` and `../evidence/site-ui-acceptance.json` are historical. Viewport matrix lives in
`tests/e2e/viewport.spec.ts` (11 widths x 3 routes + CDP notch simulation +
touch targets). Builds require a standard `NODE_ENV=production`; a global
`NODE_ENV=development` in the shell breaks Next 16 prerender of `/_global-error`.

`npm run build` runs three gates in order: `scripts/check-env.mjs` (public origin),
`next build`, then `scripts/gen-og.mjs` + `scripts/gen-llms.mjs` + `scripts/check-out.mjs`
(stable `/og/{zh,en}.png` paths, `llms.txt`, sitemap and SEO artifact assertions). A missing or placeholder
`NEXT_PUBLIC_SITE_URL` stops the build instead of silently shipping `localhost`
canonical URLs.

`verify:site` and `test:e2e` expect a server at `SITE_BASE_URL` (default
`http://127.0.0.1:3100`); Playwright reuses an already-running one. Set
`CHROME_PATH` to a Chromium binary if Playwright's own browser is not installed.
`verify:site` writes `../plans/证据/ui-v1/site-verify.json`.

`test:live` targets the deployed GitHub Pages origin by default; override with
`npm run test:live -- <baseUrl> <jsonOut> <shotDir>`. It writes repo-relative
paths and exits 1 on any route/interaction/viewport failure. `test:load`
targets `http://127.0.0.1:3101`, so start `npm run serve:out` first; numbers are
a local floor, not a capacity claim for the CDN. `test:basepath` and `scripts/deploy-gh-pages.ps1` both rebuild `out/` with the
deploy prefix; rebuild with an empty `SITE_BASE_PATH` before running
`verify:site`/`test:e2e`/`test:matrix`, which serve the export at the domain
root. A prefixed export served at the root 404s every asset, so clicks land
before hydration and the matrix reports misleading interaction failures.

## Environment

| Variable | Use |
|---|---|
| `NEXT_PUBLIC_SITE_URL` | Required for a production build. Canonical/OG/hreflang/sitemap origin. A path prefix is allowed only when it equals `SITE_BASE_PATH` (GitHub Pages project pages); a mismatch fails the build. |
| `SITE_ALLOW_PLACEHOLDER` | Set to `1` for a local-only build: `NEXT_PUBLIC_SITE_URL` may be unset, canonical uses `http://localhost:3000`, and the footer renders a "local preview" notice. |
| `SITE_BASE_PATH` | Build-time asset and link prefix for sub-path hosting (GitHub Pages project pages). When set, `check-env` rejects a disagreement with the path inside `NEXT_PUBLIC_SITE_URL`, and rejects a path URL with an empty `SITE_BASE_PATH` as well. In-site links are prefixed through `lib/paths.ts` (`withBasePath`), and `npm run test:basepath` rebuilds with a prefix and follows every internal link (including the 404 page). |
| `SITE_BASE_URL` | Base URL used by `verify:site` and `test:e2e`. |
| `CHROME_PATH` | Chromium executable for Playwright/Lighthouse when not installed by the package. |

## Security model

- Static export: no server, no cookies, no accounts, no form, no third-party scripts.
- CSP is generated after the build. `scripts/gen-csp.mjs` hashes every inline script
  and injects a meta policy into each HTML file, then writes `out/_headers` for hosts
  that support response headers. The file revalidates HTML and marks hashed
  `/_next/static/*` assets immutable; `verify:csp` rejects omissions.
- `script-src` is `'self'` plus `'sha256-…'` hashes, with single quotes. An unquoted
  hash is ignored by the browser and blocks every inline script; `verify:csp` checks
  for the quoted form.
- `style-src` keeps `'unsafe-inline'` because Next/R3F write inline style attributes.
  No user-controlled content reaches the DOM.
- The two Python pages (`GET /`, `GET /console`) keep their own CSP and their
  "no `<link>`, no external resource" invariant. A favicon was deliberately not added
  there; the public site has one.

## Deployment status

The site is live on GitHub Pages at <https://lza6.github.io/CF-Bypass-Research/>.
No Cloudflare Pages token or custom domain is configured. GitHub Pages ignores
`out/_headers`, so the immutable policy and response-header CSP are generated and
locally validated but **not active in production**. GitHub Pages currently sends
HSTS and `Cache-Control: public, max-age=600`; the meta CSP remains the only page
policy there, without `frame-ancestors`. Cloudflare/Custom-domain response headers
remain pending external credentials.

## Content rules

- Every number on `/benchmarks/` comes from `data/benchmarks.ts`, with `measuredAt`,
  `conditions`, and `source`. Do not hardcode a number in a page component.
- Known limitations stay visible: managed challenge replay can return the challenge
  page; the 2026-11-03 script has a stage2 blocker; clearance is bound to the egress IP.
- English copy is model-written. `content/EN-REVIEW.md` is the human review sheet; it
  has not been signed off by a native speaker.
- No search-volume numbers are claimed. `seo/keywords.json` is an intent matrix;
  Search Console backfill is pending.

## Verification snapshot (2026-11-08, historical)

> Historical numbers: current budgets live in `scripts/check-bundle.mjs` (initial 155000 / three 266240 / css 12000 / fonts 90000 B) and the current gates are in `../evidence/site-acceptance.json`.

| Gate | Result |
|---|---|
| `npm run build` (no env) | fails: `NEXT_PUBLIC_SITE_URL is required for a production build` |
| `npm run build` (`NEXT_PUBLIC_SITE_URL=https://cf-solver.dev`) | 20 static routes, `out/404.html`, no `localhost`/placeholder leakage |
| `npm run verify:csp` | 17 HTML files, 20 inline-script hashes |
| `npm run verify:out` | 12 indexable pages, 2 noindex pages, 404 noindex, OG 1200×630 |
| `npm run test:content` | 12/12 (legal copy, benchmark-id references, hardcoded-number scan, `import httpx`, version sync) |
| `npm run test:tokens` | 34 files, 0 hardcoded colors |
| `npm run test:contrast` | dark/light text ≥ 4.5, focus ≥ 3 |
| `npm run verify:site` | 14 routes, axe 0, reduced-motion static, no-WebGL static |
| `npm run test:e2e` | 22/22 (runtime errors, keyboard focus ring, reduced-motion, scene controls, static controls, 360px controls, pointer-triggered + idle 3D, CLS, theme persistence, language routes, 360px mobile menu) |
| Lighthouse desktop (2026-11-12 re-run) | Perf 100 / A11y 100 / BP 100 / SEO 100; LCP 0.32s/0.33s, CLS 0, TBT 0ms |
| Lighthouse mobile (2026-11-12 re-run) | Perf 98–99 / A11y 100 / BP 100 / SEO 100; LCP 1.09–1.20s, CLS 0, TBT 113–139ms |
| Initial JS gzip | 227.7 KB (budget 250 KB) |
| 3D chunk gzip | 236.2 KB (budget 260 KB) |
| CSS gzip | 6.7 KB |
| `npm audit --omit=dev` | 0 vulnerabilities |

The initial-JS and 3D-chunk numbers exceed the first draft's 150/220 KB estimates.
The measured framework baseline (Next 16 + React 19 + motion) and three.js make those
caps unattainable without dropping the chosen stack; budgets were later re-set in
`check-bundle.mjs` to 155000 / 266240 B with no regression allowed.

The Lighthouse numbers above were re-measured on 2026-11-12. Desktop assertions are
`error` (Performance/A11y/BP/SEO ≥ 0.9/0.95/0.9/1.0, LCP ≤ 2s, CLS ≤ 0.05,
TBT ≤ 200ms), so the desktop Lighthouse assertions (thresholds 0.9/0.95/0.9/1.0; measured 100) are now a hard gate rather than a release note.
Mobile keeps Performance/TBT at `warn` because runner load moves those two; its
A11y/BP/SEO assertions are still `error`. Mobile baseline thresholds: Performance 0.8,
CLS 0.1, TBT 300ms.

## Known gaps

- Real low-end hardware was not tested. The 3D fallback was exercised with Chromium's
  SwiftShader software renderer and CPU throttling; see `plans/证据/ui-v1/3d-fps.json`.
- Cloudflare Pages response headers were not tested because no account credentials
  exist. GitHub Pages serves the current public deployment and ignores `_headers`.
- `npm audit --omit=dev` is clean. The Lighthouse toolchain (`@lhci/cli` →
  `lighthouse` → `puppeteer-core`/`proxy-agent`/`basic-ftp`) carries 9 high advisories
  that only ship as dev dependencies and never reach `out/`; the published fix is a
  breaking downgrade to 0.13.0, so it is recorded instead of applied.
- Search volumes were not purchased or scraped; only the intent matrix exists.
- The English copy has not had a native-speaker review.
