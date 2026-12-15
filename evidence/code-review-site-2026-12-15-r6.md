# 独立代码复审

- generated_at: 2026-12-15T15:03:21
- duration_sec: 318.1
- diff_bytes: 8056
- untracked_included: (none)
- exit_code: 0

---

P0: none

P1 | site/scripts/check-acceptance.mjs:189 | The deploy-binding check is now wrapped in `if (deploySha)`, so when `fullSha()` cannot resolve `summary.deploy.gh_pages` (the same helper's result is explicitly null-checked for `code_sha` and `covered_sha`), the whole subject check is silently skipped instead of failing. | A summary naming a well-formed but nonexistent/typo'd `deploy.gh_pages` sha passes acceptance with no binding to `code_sha`; previously `git show` threw and the catch reported "cannot read deploy.gh_pages subject". | Fail on a falsy `deploySha` (e.g. `if (!deploySha) fail(...)`) before reading the subject, matching the `!reviewFull` convention already used below.

P1 | site/scripts/check-acceptance.mjs:192 | The record regex is fully anchored (`^...$`), but `git show -s --format=%s` emits a trailing newline and nothing at the call site trims it; the replaced `subject.includes(...)` check was newline-tolerant. | If the `git()` helper returns raw stdout (untrimmed), every legitimate `deploy: static export <sha>` subject fails as "is not a deploy record", so the acceptance gate fails for all valid deploys. | `const subject = git([...]).trim()` before matching, or tolerate `\s*$` in the pattern.

P2 | site/scripts/check-acceptance.mjs:233 | Splitting on `/\n\s*\{\s*\n/` only separates multi-line object literals; single-line/differently formatted entries leave the file as one block. | If `benchmarks.ts` is reformatted to one entry per line (`{ id: "tests.python", value: 123 },`), `.find()` returns the whole file and `/value:\s*(\d+)/` picks whichever benchmark appears first, reintroducing exactly the neighbouring-value bug the change intends to fix. | Match `id` and then a bounded `value` within the same window, or parse the array structurally, and add a fixture with single-line entries.

P2 | site/scripts/check-acceptance.mjs:238 | `facts` was hoisted out of the `try`; if the facts read/parse throws and `fail()` accumulates instead of aborting, `facts` stays `undefined` and the benchmarks comparison reports `rendered tests.python X != docs/facts.json@<sha> undefined`. | A corrupt/missing `docs/facts.json` produces a second, misleading mismatch error blaming `benchmarks.ts` rather than the real cause, confusing whoever triages the gate. | Only run the benchmarks comparison when `facts` is defined, or make `fail()` throw.

VERDICT: FAIL
