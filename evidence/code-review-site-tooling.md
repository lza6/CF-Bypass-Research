# 独立代码复审（site-tooling 域，分段合并）

- generated_at: 2026-12-16T19:00:40.441Z
- domain: site-tooling (site/scripts, site/tests, site/README.md, site/package.json, .github/workflows/site-ci.yml)
- base: v6.8.1
- method: 全量 96 KB diff 单次调用在网关 30 分钟请求超时内未返回；改为 5 段独立 claude -p（--effort low）逐段复审，原始报告保留为 evidence/code-review-site-tooling-{a1,a2,a3,a4,b}.md，合并结论取各段最严值。
- parts: a1 (live-e2e/serve-static/load-test) PASS · a2 (verify-site/ui-shots) PASS · a3 (check-bundle/check-acceptance/button-matrix) PASS · a4 (check-basepath/check-csp/check-out/gen-csp/gen-llms) PASS · b (site/tests + README + package.json + site-ci.yml) PASS

---


## 分段 a1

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


## 分段 a2

# 独立代码复审

- generated_at: 2026-12-17T02:55:17
- duration_sec: 185.2
- diff_bytes: 22458
- untracked_included: (none)
- exit_code: 0

---

P0: none
P1: none

P2 | site/scripts/ui-shots.mjs:50-58 | The new route-coverage gate is one-directional: it only aborts when an exported `index.html` is missing from `PAGES`, never when a `PAGES` entry has no matching exported file. | If the export stops emitting `/_not-found/` (or a path is renamed/typoed in the table), the gate passes and the loop still visits that URL and writes screenshot "evidence" for whatever the server returns (typically a 404 page) without flagging the mismatch. | After `discoverRoutes(OUT_DIR)`, also abort for any `PAGES` path not present in the discovered set (or assert a 200 response from `page.goto`).
P2 | site/scripts/ui-shots.mjs:43-49 | `discoverRoutes` returns `[]` when `site/out` does not exist (`if (existsSync(root)) walk(...)`), so the coverage gate silently degrades to a no-op exactly when the build output is missing or stale. | On a clean checkout or after a failed export, the script reports no missing routes and proceeds instead of failing, contradicting the comment that any mismatch aborts the run. | Treat a missing or empty `OUT_DIR` as a hard failure (with an explicit opt-out if a non-exported base URL is intended).
P2 | site/scripts/ui-shots.mjs:64-71 | The old comment block ("keep them only where the whole document matters: the two extreme viewports for the home page, and the 1024 table page. Everything else is viewport-only.") now contradicts the new `FULLPAGE` implementation and the new comment (every route full-page at 1024). | Reviewers/maintainers reading the first comment will misjudge capture cost and coverage; future edits may "restore" the stale rule. | Remove or rewrite the stale comment so only one accurate matrix description remains.
P2 | site/scripts/verify-site.mjs:7 | `OUT` is still resolved against the process CWD (`resolve('../plans/...')`) even though the axe path in the same diff was fixed to be script-relative. | Running `node site/scripts/verify-site.mjs` from the repo root writes `site-verify.json` to `<parent-of-repo>/plans/...` (outside the repo) and may load axe from `site/node_modules` while the rest of the invocation assumes repo-root layout, silently misplacing evidence or crashing. | Resolve `OUT` with `fileURLToPath(new URL('../../plans/证据/ui-v1/site-verify.json', import.meta.url))` (and keep both paths script-relative).
P2 | site/scripts/verify-site.mjs:129-143 | `settleAnimations` filters only `playState === "idle"`, so `paused` animations are included; their `finished` promise never resolves. | If any page has a paused CSS animation (e.g., a hidden/revealed control with `animation-play-state: paused`), every axe scan across the 14 default routes and the 28 forced-colors/contrast routes waits the full 2 s cap (≈84 s added, and the race can still return mid-fade), making the gate slow and timing-dependent. | Exclude `paused` (and `finished`) states, or only wait on animations whose `playState === 'running'`.

VERDICT: PASS


## 分段 a3

# 独立代码复审

- generated_at: 2026-12-17T02:56:08
- duration_sec: 234.8
- diff_bytes: 26165
- untracked_included: (none)
- exit_code: 0

---

P0: none
P1: none

P2 | site/scripts/button-matrix.mjs:22 | Server is spawned with cwd-relative paths (`scripts/serve-static.mjs`, `out`) while every other path in the file is anchored to `REPO_ROOT` via `import.meta.url`; the readiness loop also gives up silently after 40 tries without failing, and child stdio is discarded | Running `node site/scripts/button-matrix.mjs` from the repo root (or any cwd other than `site/`) makes the child exit instantly; the script burns ~10s probing, then records only a generic `exception: fetch failed` and no per-control results, which misleads whoever reads `evidence/button-matrix-*.json` into thinking the UI broke | Resolve the script and `out` paths (or `cwd`) from `REPO_ROOT`; capture child stderr and, if the probe never returns 200 after the loop, record a `server-start` failure and exit before launching the browser.

P2 | site/scripts/check-acceptance.mjs:10 | `ACCEPTANCE_SUMMARY` lets an env variable redirect the gate at an arbitrary JSON file; the whole point of this script is that a self-declared pass cannot land in `evidence/site-acceptance.json` | If any step in `site-ci` inherits env from the job/PR context, the freshness/deploy/facts checks can be pointed at a hand-written summary while the canonical evidence file is stale, silently defeating the gate | Only honor the override outside CI (or drop it entirely / require an explicit flag) and always log which file was validated.

P2 | site/scripts/check-bundle.mjs:86 | HTML is scraped with regexes over the whole document and only matches double-quoted attributes: `<script`/`<link` text inside inline script bodies (e.g. RSC flight payload or comments) is treated as a real external reference, and a single-quoted `src`/`href` is silently dropped from the budget | A page whose inline flight data contains the literal text `<script src="...">` fails the gate with a bogus `unresolved script` error; conversely a hand-authored page under `public/` using `src='...'` quietly reduces the measured route cost and can hide a budget overrun | Strip inline `<script>...</script>` bodies (and comments) before scanning for external tags, accept both quote styles, and fail loudly if a `<script>`/`<link>` tag is present but no attribute could be parsed.

VERDICT: PASS


## 分段 a4

# 独立代码复审

- generated_at: 2026-12-17T02:54:35
- duration_sec: 140.5
- diff_bytes: 16611
- untracked_included: (none)
- exit_code: 0

---

Reviewed the four new/changed site scripts (`check-basepath.mjs`, `check-csp.mjs`, `check-out.mjs`, `gen-llms.mjs`/`gen-csp.mjs`). The CSP/_headers parsing and the llms.txt generation logic are internally consistent with what the generators emit (blank-line block parsing matches the generated `_headers`, the `! Cache-Control` detach is checked, `decodeEntities` decodes `&amp;` last, `stripBase` correctly locates pages in a prefixed build). Findings are edge-case robustness issues only.

P2 | site/scripts/check-basepath.mjs:180-190 | `server.kill()` is fire-and-forget and `restoreOut()` immediately does `rmSync(OUT_DIR)` + `renameSync(OUT_BACKUP, OUT_DIR)` | on Windows the killed child can still hold handles/locks briefly; a `EPERM/EBUSY` from `rmSync`/`renameSync` throws inside `finally`, so `out/` is left deleted and the backup stays stranded (only recovered on a later run), and the JSON report is never written | await the child's `exit` event (with a short timeout) before restoring, and pass `{ maxRetries: 5, retryDelay: 200 }` to `rmSync`/`renameSync`.

P2 | site/scripts/check-basepath.mjs:31-39, 72-74 | `run()` and the `serve-static.mjs` `spawn()` attach only `exit`, not `error`, listeners | if `npm` isn't resolvable (non-shell path) or `scripts/serve-static.mjs` is missing, the unhandled `'error'` event crashes the process asynchronously, skipping `restoreOut()` and leaving `out/` as `out.__basepath_backup` so subsequent `serve:out`/`test:*` runs see no export | add `child.on('error', …)` in `run()` (resolve non-zero) and on the server spawn (record a failure and let `finally` run).

P2 | site/scripts/check-basepath.mjs:120-128 | the link filter skips any href not starting with `/`, so relative internal links (`docs/`, `./en/`, `../x`) are neither prefix-checked nor fetched | a hand-written relative link would silently pass the gate even though on a sub-path deployment it can resolve to the wrong location, contradicting the script's "follows every internal link" contract | resolve non-`/`, non-`//`, non-scheme hrefs via `new URL(href, pageUrl)` and run the same prefix + status checks (or fail explicitly on relative internal links).

P2 | site/scripts/check-basepath.mjs:10, 145-160 | `PREFIX` is accepted verbatim (no leading-slash validation), and metadata checks use `startsWith(siteOrigin)` without a `/` boundary | `node check-basepath.mjs CF-Bypass-Research` yields an unparseable `BASE` and a misleading "server did not become ready" after 10 s; a canonical/sitemap host like `…/CF-Bypass-ResearchX` would also pass the prefix assertion | normalize with `PREFIX = '/' + arg.replace(/^\/+|\/+$/g, '')` (or assert leading `/`) and compare against `${siteOrigin}/` or exact equality in the canonical/og/sitemap checks.

VERDICT: PASS


## 分段 b

# 独立代码复审

- generated_at: 2026-12-17T02:39:39
- duration_sec: 1003.8
- diff_bytes: 27890
- untracked_included: (none)
- exit_code: 0

---

P0: none

P1: none

P2 | site/tests/content/script-paths.test.mjs:12 | The script-existence guard only matches `node scripts/...` without leading `./` or Node flags | A valid script such as `"foo": "node ./scripts/foo.mjs"` or `"node --experimental-strip-types scripts/foo.mjs"` would evade the check, and a missing target would only fail later at runtime | Broaden the extraction to allow `./scripts/` and optional node flags, or resolve the first existing script path in each command

P2 | site/tests/e2e/robustness.spec.ts:50 | WCAG 1.4.12 text-spacing overflow is checked only on `/` and `/benchmarks/`, while the neighboring overflow tests derive all routes from `PAGES` | A text-spacing overflow on `/docs/`, `/how-it-works/`, or localized routes would not be caught by this gate | Reuse the `PAGES`-derived route list so every exported route is exercised under injected spacing

P2 | site/tests/content/check-env.test.mjs:9 | URL/base-path normalization edge cases are not pinned: no case for a trailing slash in the URL path, and no case for `SITE_BASE_PATH` set while `NEXT_PUBLIC_SITE_URL` has no path | A resolver that compares raw path strings could reject `https://example.dev/repo/` with `/repo`, or accept a mismatch depending on implementation, without a failing test | Add explicit cases for trailing-slash URL paths and for base path set with an origin-only URL, asserting the documented accept/reject behavior

VERDICT: PASS

VERDICT: PASS
