# 独立代码复审

- generated_at: 2026-12-17T02:55:28
- duration_sec: 196.9
- diff_bytes: 31062
- untracked_included: (none)
- exit_code: 0

---

Findings

P2 | site/scripts/live-e2e.mjs:495 | The viewport check derives the breakpoint branch from `document.documentElement.clientWidth`, but the site's `@media (max-width: 640px)` rule is evaluated against the viewport width including any classic scrollbar. | At the deliberately tested 641px width with a ~15px scrollbar, `cw=626 <= 640` makes the script expect mobile padding (`cw - 28 = 598`) while CSS applies the desktop 40px padding (`~586`), producing |586-598| = 12 > 1.5 and a false FAIL on a healthy build. | Decide the breakpoint from `window.innerWidth` (or `matchMedia('(max-width: 640px)').matches`) and keep `clientWidth` only for the expected arithmetic.

P2 | site/scripts/live-e2e.mjs:165 | Favicon/nav probes call `fetchWithRetry(url)` with the default `timeoutMs = 0`, so the request has no abort timeout at all. | If the Pages edge accepts the TCP connection but never responds, the run hangs indefinitely; the surrounding 5-attempt retry loop only reacts to rejections, so it cannot recover from a stalled socket. | Pass an explicit timeout (e.g., `10_000`) in the favicon loop, or default `timeoutMs` to a sane value instead of 0.

P2 | site/scripts/live-e2e.mjs:118 | The entire interactions section (stepper, copy, FAQ, footer/CTA, scene, mobile menu, screenshots) and the 39-cell viewport matrix all run inside one `try`, with a single `catch` at the end. | An early throwing call — e.g., `page.locator('h1 em').first().innerText()` timing out on a layout change — jumps to the catch, so screenshots and `report.viewports` are silently never produced; the JSON then shows `viewports: []` and only one generic "interactions: ..." failure, making partial coverage look like a completed run. | Wrap each sub-section (screenshots, viewport matrix) in its own try/catch or record a `skipped` marker in the report on early abort.

P2 | site/scripts/load-test.mjs:9 | `TOTAL` and `CONCURRENCY` are taken straight from `Number(argv[...])` with no validation. | A typo such as `node scripts/load-test.mjs http://127.0.0.1:3101 abc` yields `TOTAL = NaN`, the workers exit immediately, and `latencies[latencies.length - 1].toFixed(2)` throws `TypeError` before any JSON report is written; `CONCURRENCY=0` behaves the same. | Reject non-finite / non-positive values with a clear error message (or fall back to the defaults) before starting workers.

P2 | site/scripts/load-test.mjs:78 | `errors` counts every non-200 response, but `errorKinds` is only populated in `failWith` (transport errors/timeouts). | A run where the server returns 500 for every request reports `errors: 4000` with `errorKinds: {}`, hiding the actual failure kind from whoever reads the evidence file. | Record `http_${status}` in `errorKinds` when `res.statusCode !== 200`.

P2 | site/scripts/serve-static.mjs:62 | `existsSync(file)` / `statSync(file)` sit outside any try block inside the request handler. | During the acceptance workflow `out/` is rebuilt; if a file is removed between `existsSync` and `statSync` (or `statSync` races with the rebuild), the exception is uncaught in the server callback and the whole server process exits mid-test, failing the load test for an unrelated reason. | Wrap the stat call in try/catch and respond 404 (or retry once) on `ENOENT`, as is already done for the stream's `error` event.

P2 | site/scripts/serve-static.mjs:58 | A request for a directory without a trailing slash (e.g., `/docs` when `out/docs/` exists) serves `docs/index.html` with 200 instead of redirecting. | Any relative `asset`/link in that page resolves one segment up (`/style.css` instead of `/docs/style.css`), so the local acceptance run shows an unstyled page at `/docs` while the real host (which redirects) does not — misleading when debugging. | If `pathname` maps to a directory and does not end with `/`, reply `301` to `${pathname}/${` before appending `index.html`.

P2 | site/scripts/serve-static.mjs:51 | The traversal guard compares only the lexical path (`normalize(join(ROOT, pathname))`); symlinks inside `out/` are followed by `createReadStream`/`statSync` without a `realpath` check. | If the export or build ever contains a symlink (e.g., a linked asset directory) pointing outside `out/`, requests under it are served despite the `startsWith(ROOT + sep)` test. Low impact for a loopback-only test server, but the guard currently gives false assurance. | Resolve `realpathSync(file)` (after existence check) and apply the same prefix check to the real path.

P0: none
P1: none

VERDICT: PASS
