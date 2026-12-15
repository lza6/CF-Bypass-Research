# 独立代码复审

- generated_at: 2026-12-15T09:51:28
- duration_sec: 936.7
- diff_bytes: 33789
- untracked_included: (none)
- exit_code: 0

---

P0: none

P1 | site/scripts/check-acceptance.mjs:79 | The new "freshness" checks still trust a contributor-authored summary. `code_sha` only has to be an ancestor of the PR `HEAD`, and `evidence/` (and `plans/`) are not in `PROD_PATHS`, so a commit that only adds `evidence/site-acceptance.json` + fake pointers after a feature commit produces an empty `git diff code_sha..HEAD -- PROD_PATHS` and passes every new assertion. | A contributor can point `code_sha` at their own feature commit, hand-write `site-acceptance.json` (`export_sha`/`review.covered_sha` = that sha, `facts.python_tests` copied from `docs/facts.json@sha`, any real gh-pages sha, `VERDICT: PASS` pointer files) and land a self-declared green acceptance — exactly what the script header claims cannot happen. | Require `code_sha` to be an ancestor of the protected base branch (e.g. `origin/main`), or have CI regenerate the summary into `ACCEPTANCE_SUMMARY` and reject committed ones; sign/hash the evidence artifacts so a hand-written summary can't validate.

P2 | site/scripts/check-acceptance.mjs:146 | The `docs/facts.json` lookup uses `summary.code_sha` directly, but the `^[0-9a-f]{7,40}$` guard lives in a separate `else` block and does not cover this path. | A malformed/crafted value like `HEAD` or `-…` reaches `git show` as an option-like argument (`HEAD:docs/facts.json` even succeeds), producing confusing "cannot read docs/facts.json" failures or unintended git option parsing rather than a clean "bad code_sha" error. | Validate `code_sha` once up front and use the validated value (or skip the facts check) for every git call.

P2 | site/scripts/check-acceptance.mjs:79 | `PROD_PATHS` is a fixed allowlist; build-affecting config such as `site/tsconfig.json`, PostCSS/Tailwind config, `site/next-env.d.ts`, or production `.env` files are not covered. | Editing `site/tsconfig.json` (or another omitted build input) after `code_sha` leaves `git diff`/`git status` empty, so the exported artifact can differ from the commit the acceptance was run against while the gate stays green. | Include all build inputs in the freshness pathspec (or use a negative allowlist that excludes only evidence/output dirs).

P2 | site/scripts/check-acceptance.mjs:139 | `generated_at < commitMs` is compared with zero tolerance against the committer timestamp (`%cI`). | A developer/CI clock a few minutes behind the commit author's clock makes a genuinely fresh summary fail with "generated_at predates code_sha"; a commit amended/rebased after generation fails too. | Allow a skew window (e.g. 10–15 min) or compare against author date with slack.

P2 | site/scripts/ui-shots.mjs:10 | Importing `../content/site.ts` from an ESM `.mjs` script depends on Node's TypeScript type-stripping. | On Node 20 (still common for Next 15 CI) or 22.6–22.17 without `--experimental-strip-types`, `node scripts/ui-shots.mjs` throws `ERR_UNKNOWN_FILE_EXTENSION: Unknown file extension ".ts"` and aborts screenshot/evidence generation. | Export the route manifest as JSON (or a plain `.mjs` data module) and import that, or run the script through `tsx` / add the flag explicitly.

P2 | site/data/benchmarks.ts:128 | The displayed Python-test count is a hand-maintained duplicate of `docs/facts.json`; acceptance validates `summary.facts` against `docs/facts.json@code_sha` but never against `BENCHMARKS`. | Bumping this to 1397 without matching `docs/facts.json` (or vice-versa) lets the page show a number that contradicts the checked facts while the gate stays green. | Derive the displayed value from `docs/facts.json` at build time, or add a check comparing `BENCHMARKS` values to the facts file.

P2 | site/tests/e2e/robustness.spec.ts:73 | The 200% text test injects `html { font-size: 32px }` but never asserts the rule took effect, and only covers `/` and `/docs/` (unlike the sibling "every route" test that derives from the manifest). | If the site sets font-size via `:root` (specificity 0,1,0 beats `html` 0,0,1), the injected rule is ignored and the test passes without any scaling; new manifest routes are never checked at 200%. | Assert `getComputedStyle(document.documentElement).fontSize === '32px'` after injection and iterate the same manifest-derived route list.

VERDICT: FAIL
