# 独立代码复审

- generated_at: 2026-12-15T13:43:28
- duration_sec: 1080.9
- diff_bytes: 38183
- untracked_included: (none)
- exit_code: 0

---

Reviewed the working-tree diff. Findings below (only P2 items; no P0/P1 defects found).

P2 | site/scripts/live-e2e.mjs:385 | The new mobile-menu evidence clicks `nav a` `.first()` on the home page; when that link is Home (`/`, the current URL) `waitForURL` matches immediately and `menuLanded` is trivially true | A mobile menu whose links never navigate (e.g. a click handler calling `preventDefault`, or a broken `Link`) still produces `menuOk: true`, so the accepted evidence certifies a broken menu | Pick a nav link whose target differs from `mobilePage.url()`, assert the URL actually changed and that the `<details>` collapsed, or fail when `menuTarget === url('/')`.

P2 | site/scripts/check-acceptance.mjs:170 | `deploy.gh_pages` is validated only with `git cat-file -e <sha>^{commit}`, which succeeds for any commit object present in the clone; nothing ties it to `code_sha`, the export, or even to the `gh-pages` branch | A summary can cite a gh-pages commit left over from a previous release (still in the object DB) and pass every freshness check, certifying a deployment that does not contain the accepted code — the very staleness the new block is meant to prevent | Record the deployed tree/build id (`git rev-parse <gh_pages>^{tree}` or the `_next` build id) and compare it with the export built from `code_sha`, or require the gh-pages commit to descend from `code_sha`/postdate `generated_at`.

P2 | site/scripts/check-acceptance.mjs:127 | `summary.export_sha !== summary.code_sha` uses raw string equality while shas elsewhere are accepted as any 7–40 hex prefix | A summary that records the same commit as `abc1234` for `export_sha` and the full sha for `code_sha` fails with "export_sha must equal code_sha" even though the commits are identical | Normalise both through `git rev-parse <sha>^{commit}` before comparing.

P2 | site/data/benchmarks.ts:128 | The published fact was bumped to 1397, but the new acceptance check only compares `summary.facts.python_tests` with `docs/facts.json@code_sha`; nothing compares `BENCHMARKS` (what users actually see) with facts.json | Editing the benchmark number without touching `docs/facts.json` (or the reverse) still passes the gate, and the site publishes a test count that disagrees with the repo's canonical facts | Add a check that reads `site/data/benchmarks.ts` (or the rendered `/benchmarks/` HTML) and compares `tests.python` with `docs/facts.json@code_sha`.

P2 | site/scripts/ui-shots.mjs:75 | `FULLPAGE` now returns true for every route at 1024 in both themes, so the matrix goes from 3 full-page captures to ~28 full-page JPEGs up to ~9000 px tall, contradicting the "keep the matrix light enough to review" comment | On a slow CI runner the capture step becomes the long pole and can hit Playwright's default screenshot timeout, producing missing evidence for the screenshot gate | Restrict full-page to the routes/viewports where the whole document matters (home at 320/1440 plus the table page at 1024) and keep the rest viewport-only.

VERDICT: PASS
