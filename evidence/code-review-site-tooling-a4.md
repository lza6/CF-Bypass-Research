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
