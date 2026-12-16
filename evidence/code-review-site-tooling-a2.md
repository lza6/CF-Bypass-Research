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
