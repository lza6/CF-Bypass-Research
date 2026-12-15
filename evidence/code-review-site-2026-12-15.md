# 独立代码复审

- generated_at: 2026-12-15T07:32:03
- duration_sec: 679.4
- diff_bytes: 30925
- untracked_included: (none)
- exit_code: 0

---

P0: none

P1 | site/scripts/check-acceptance.mjs:119 | Freshness only compares `code_sha..HEAD`; uncommitted and staged changes under `PROD_PATHS` are invisible | An operator edits `site/app` or `site/lib` after generating the summary, then runs the gate; it passes for code that was never tested or exported | Also reject non-empty `git status --porcelain -- ...PROD_PATHS` (including untracked files) and `git diff HEAD`/index changes.

P1 | site/scripts/check-acceptance.mjs:143 | `docs/facts.json` is read from the working tree, while the accepted code is `code_sha`, and `docs/` is not in `PROD_PATHS` | After `code_sha`, edit `docs/facts.json` to match a false `summary.facts.python_tests`; the gate passes even though the accepted site/build reported a different number | Read facts via `git show ${summary.code_sha}:docs/facts.json`, or include `docs/facts.json` in the freshness guard.

P1 | site/scripts/live-e2e.mjs:343 | Mobile menu waits for a navigation request before clicking a Next `<Link>`; client-side navigation (or a link to the current route) produces no navigation response | The live E2E waits 15s, gets `menuStatus=null`, and fails the deployed artifact even though the menu link worked | Wait for the target URL (`waitForURL`) or any response matching the href; do not filter on `request().isNavigationRequest()`.

P2 | site/scripts/live-e2e.mjs:281 | Copy test only checks `clipboard.length > 0`, not the expected snippet | A regression that copies the wrong text, or leaves stale clipboard content, still passes acceptance evidence | Read the expected code text from the `<pre>` block, clear the clipboard first, and compare exactly.

P2 | site/scripts/live-e2e.mjs:326 | Scene control asserts `aria-pressed` is `true` both before and after the click, so a no-op click passes | A broken scene selector can leave `sceneOk` true without changing the panel | Capture panel/state before the click and assert it changes to the expected stage, or click a different control.

P2 | site/scripts/live-e2e.mjs:304 | New footer/CTA link checks call `fetch` without an abort timeout | A slow or hanging target link stalls the acceptance run instead of failing fast | Use `AbortSignal.timeout(...)` and report timeouts as link failures.

P2 | site/scripts/check-acceptance.mjs:136 | `deploy.gh_pages` is only regex-validated as hex | A summary can claim a fake SHA such as `deadbeef` and pass the deployment check | Verify the SHA exists with `git cat-file -e`, or verify it against the `gh-pages` ref/deployment record.

P2 | site/tests/e2e/robustness.spec.ts:60 | The new “every route” test hardcodes a route list even though `allRoutes()` exists in the diff | A newly added route is silently omitted from the 320px regression test | Derive the list from the shared route manifest, or assert the hardcoded list equals `allRoutes()`.

VERDICT: FAIL
