# 独立代码复审

- generated_at: 2026-12-14T09:24:02
- duration_sec: 446.0
- diff_bytes: 28769
- untracked_included: (none)
- exit_code: 0

---

## Findings

P0: none

P1 | site/components/Reveal.tsx:19 | The cast `as React.CSSProperties` references the React UMD namespace, but the file only has `import type { ReactNode } from "react"` — there is no `React` import or global declaration in scope. | `next build` runs the type checker (no `typescript.ignoreBuildErrors` in `next.config.ts`), so this fails with TS2686 / "Cannot find namespace 'React'" and the static export for the deploy is never produced — the whole site goes down on the next build, not just the reveal effect. | `import type { CSSProperties, ReactNode } from "react";` and cast with `as CSSProperties`.

P2 | site/lib/paths.ts:8 | `withBasePath` prefixes unconditionally: it has no guard for input that already contains `BASE_PATH` and no guard for scheme-relative URLs, because the only test is `path.startsWith("/")`. | Any future caller that passes a value derived from the router (which already carries the base path) produces `/CF-Bypass-Research/CF-Bypass-Research/docs/` → 404; a `//cdn.example/x` href becomes `/CF-Bypass-Research//cdn.example/x`. | Return `path` early when `path === BASE_PATH || path.startsWith(BASE_PATH + "/")`, and when `path.startsWith("//")`.

P2 | site/package.json:28 | The five new scripts (`serve:out`, `test:live`, `test:load`, `test:basepath`, `test:matrix`) point at `scripts/serve-static.mjs`, `live-e2e.mjs`, `load-test.mjs`, `check-basepath.mjs`, `button-matrix.mjs`, none of which appear in this change set (contrast `site/lib/paths.ts`, which is added as a `new file` in the same diff). | `npm run test:basepath` / `test:matrix` / `test:live` fail with `MODULE_NOT_FOUND`, and the "hydrated click regression" cited in the 6.8.2 changelog never actually runs in CI, so a language-toggle/basePath regression would ship unnoticed. | Commit the script files in the same change (or drop the entries until they exist).

P2 | site/data/benchmarks.ts:128 | The `tests.python` benchmark is bumped 1377 → 1394, but its declared source `docs/facts.json` is not touched anywhere in this diff, while the changelog now publicly asserts "1394 pytest 项 / 91% coverage". | `npm run test:seo` (freshness/source check) fails against the stale facts file, or — if it doesn't check counts — the page publishes a number that its own cited source does not back, which is exactly the kind of unverifiable claim the benchmarks table exists to prevent. | Update `docs/facts.json` (and any other count-backed entries) alongside the benchmark, or remove the `source` claim.

VERDICT: FAIL
