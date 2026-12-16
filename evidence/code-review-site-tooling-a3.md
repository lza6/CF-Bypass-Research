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
