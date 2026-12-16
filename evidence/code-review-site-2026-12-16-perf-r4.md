# 独立代码复审

- generated_at: 2026-12-16T18:18:04
- duration_sec: 196.6
- diff_bytes: 14598
- untracked_included: (none)
- exit_code: 0

---

P1 | site/scripts/gen-csp.mjs:70 | `/_next/static/*` sets `Cache-Control: public, max-age=31536000, immutable`, but the `/*` rule above it also sets `Cache-Control: public, max-age=0, must-revalidate`. Cloudflare Pages `_headers` rules are additive (headers from every matching block are applied unless detached with `!`), so hashed assets under `/_next/static/*` receive both Cache-Control values; `check-csp.mjs` only regex-matches each block independently, so it still prints "cache rules OK". | In production every hashed JS/CSS/font asset comes back with the revalidating directive mixed with `immutable`; clients/CDNs revalidate on each load and the long-lived caching the change was meant to add does not take effect, while operators see a green build check. | Add `! Cache-Control` in the `/_next/static/*` block before the immutable header (Pages detach syntax), or stop setting Cache-Control on `/*` and scope `max-age=0` to HTML/JSON paths; extend `check-csp.mjs` to assert no path matches two Cache-Control rules.

P2 | site/components/SiteHeader.tsx:12 | The `languageTarget` normalization change and the new `gen-llms.mjs` URL/basePath/entity logic ship with no tests in this diff, yet the changelog/benchmarks claim updated counts (pytest 1437, UI 70, E2E 40) and a "hydrated click regression". | A regression in `norm` matching (e.g. `/`, `/en/`, `/en`, unknown routes) or in `stripBase`/`pageLabel` (basePath-prefixed `SITE_URL`, trailing slashes, entity-encoded titles) would only surface during a full static build or as an untested language-switch misroute. | Add unit tests for `languageTarget`/`norm` covering the four path shapes, and a fixture-based test for `gen-llms.mjs` with a basePath in `NEXT_PUBLIC_SITE_URL` plus an HTML title containing an entity.

VERDICT: FAIL
