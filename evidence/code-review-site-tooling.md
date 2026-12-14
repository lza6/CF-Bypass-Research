# 独立代码复审

- generated_at: 2026-12-14T09:49:29
- duration_sec: 514.4
- diff_bytes: 65352
- untracked_included: (none)
- exit_code: 0

---

## Findings

P1 | site/scripts/check-basepath.mjs:31 | The gate rebuilds `out/` **in place** with `NEXT_PUBLIC_SITE_URL=https://ci.cf-solver.dev<PREFIX>` and `SITE_BASE_PATH=<PREFIX>` and never restores it (no temp dir, no restore in `finally`); the README only warns to rebuild before `verify:site`/`test:e2e`. | In a build → test → deploy pipeline, or simply running `npm run test:basepath` before `serve:out` / `test:load` / `test:matrix`, the downstream step consumes artifacts whose canonical/OG/sitemap/JSON-LD point at `ci.cf-solver.dev/CF-Bypass-Research`, or serves the prefixed export at the domain root so every page/asset 404s — the matrix/report then shows "site bugs" that are really stale output. | Build the prefixed export into a separate directory (e.g. `out-basepath`) or snapshot and restore `out/` in a `finally`; use the real deploy origin rather than a fake CI host.

P2 | site/scripts/serve-static.mjs:50-59 | `createReadStream(file).pipe(response)` has no `'error'` handler and the `200` header is written before the file is opened; a read error becomes an unhandled `'error'` event that terminates the server process, and a partial read still leaves a `200` header with no `Content-Length`. | If `out/` is replaced/rebuilt (or one file becomes unreadable) while `serve:out` is running, the server dies mid-run and the remaining load-test/matrix workers fail with `ECONNREFUSED`, which is reported as a capacity/acceptance failure. | Attach `stream.on('error', () => response.destroy())` for both branches and send `Content-Length` from `statSync` before `writeHead`.

P2 | site/scripts/live-e2e.mjs:120 | The entire interaction section (h1 copy check, nav clicks, language toggle, 404 recovery, stepper, theme persistence, screenshots **and** the 39-check viewport matrix) is wrapped in a single `try/catch`. | One selector/text change (e.g. `h1 em` renamed) makes the first `innerText()` time out; everything below is skipped, the report ends up with `viewports: []` and one opaque `interactions: …` failure, so 39 checks silently never ran. | Give each interaction/group its own `try/catch` and record a `skipped` marker with the reason, as `button-matrix.mjs` does per control.

P2 | site/tests/content/script-paths.test.mjs:8 | The hand-rolled `fileURLToPath` only strips the slash before a drive letter and never percent-decodes; the regex also only matches `node scripts/*.mjs`. | A checkout under a path containing a space or non-ASCII (`C:/Users/John%20Doe/...`) makes every `fs.existsSync` false, so the guard fails claiming scripts are missing even though they exist. | Import `fileURLToPath` from `node:url` (it decodes correctly) and resolve entries generically from `pkg.scripts`.

P2 | site/tests/content/paths.test.mjs:5 | Imports `lib/paths.ts` directly from a `.mjs` test, which only works when Node's type-stripping is available (Node ≥22.18/23.6+); no case covers the prefix boundary. | On an older pinned Node the file dies with `ERR_UNKNOWN_FILE_EXTENSION` before any assertion; conversely a naive `startsWith(base)` implementation passes all three tests while leaving `/repository` un-prefixed in production. | Run the helper through the app's TS toolchain (or a compiled copy) and add a `/repository` / `/repo-other` boundary assertion.

P2 | site/tests/e2e/robustness.spec.ts:27 | Asserts `Number(opacity) === 1` for every `.reveal` after `scrollIntoViewIfNeeded`, which assumes a scroll-driven animation is already at 100% at mid-viewport. | With `animation-timeline: view()` over the default `cover` range a centered card sits near 50% progress, so a section-height tweak flips this green test red with `hidden without JS: 0.5,…`. | Assert `opacity > 0.99` (or that the CSS pins `animation-range`/`fill-mode`), and scroll to the animation's end rather than "into view".

P2 | site/tests/e2e/robustness.spec.ts:104 | `toHaveCount(1)` on a `.first()` locator is only an existence check, and `height < 22` hard-codes today's font-size/line-height; only the first metric note is examined. | If the note font becomes 15px/1.6 (≈24px line) the check fails while the date is correctly unbroken, and a genuinely wrapped second note is never detected. | Assert `getClientRects().length === 1` for every `.metric__note .nowrap` instead of a pixel threshold.

VERDICT: FAIL
