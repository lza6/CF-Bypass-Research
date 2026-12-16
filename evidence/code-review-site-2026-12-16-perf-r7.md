# 独立代码复审

- generated_at: 2026-12-16T21:00:29
- duration_sec: 196.9
- diff_bytes: 27424
- untracked_included: (none)
- exit_code: 0

---

P0: none
P1: none

P2 | site/scripts/live-e2e.mjs:47-56,171-178 | `fetchWithRetry` defaults `timeoutMs = 0` and the favicon call site passes no timeout, so a stalled TCP connection has no per-attempt abort; combined with the outer 5-attempt loop this is 5×4 fetches with no overall deadline. Also each dead link in `fetchStatus` now costs up to 4×10 s + 0.8/1.6/2.4/3.2 s sleeps (~49 s) instead of ~10 s. | If the Pages edge blackholes the favicon connection, the script blocks inside `fetch` indefinitely and never reaches the retry backoff the helper was added for; a run with several failing links inflates the live matrix wall time by minutes. | Pass an explicit timeout (e.g. 10_000 ms) at the favicon and 404 call sites, cap total attempts/time per probe, and skip the trailing sleep after the final failed attempt.

P2 | site/scripts/gen-llms.mjs:8 | `SITE_URL` silently falls back to `http://localhost:3000`; every link in `out/llms.txt` is built from it. `prebuild` gates `next build`, but `npm run gen:llms` (exposed as its own script) or a postbuild environment that differs from Next's env loading can rewrite `llms.txt` with localhost URLs. | If gen-llms runs without `NEXT_PUBLIC_SITE_URL` exported (e.g. env came from a file Next read itself, or a manual `gen:llms`), `out/llms.txt` ships `http://localhost:3000/...` links; `check-out` only catches this if its own `SITE_URL` differs, so a matching fallback lets the placeholder pass. | Fail fast when `NEXT_PUBLIC_SITE_URL` is missing/not https, mirroring `check-env.mjs` and check-out's `/:3000` placeholder rule.

P2 | site/scripts/gen-llms.mjs:22-64 | New generator and the new llms assertions in `check-out.mjs` are untested; the only added test (`cache-headers.test.mjs`) covers gen-csp/check-csp. The basePath `stripBase` branch and the title-splitting label logic have no coverage. | A regression in `stripBase` under a prefixed origin (the actual GitHub Pages deployment `/CF-Bypass-Research/`) or a title format change would only surface in `test:basepath`/live runs instead of unit tests. | Add a fixture test that creates `out/` with root/en pages plus a `sitemap.xml` (including a prefixed origin case), runs `gen-llms.mjs`, and asserts basePath stripping, title labels, and check-out's llms checks (including the missing-llms.txt failure path).

P2 | site/content/site.ts:443,850 vs site/data/benchmarks.ts:129 | The 6.8.2 changelog entry dated `2026-12-14` claims acceptance figures `pytest 1440 … rerun on HEAD`, while the benchmark for the same 1440 count records `measuredAt: "2026-12-16"`. | Auditors comparing the dated benchmark with the release note see the cited evidence dated two days after the release it verifies; any freshness/ordering check keyed to the changelog date will mis-order the claim. | Either record the rerun date in the changelog note (e.g. "rerun on HEAD 2026-12-16") or keep `measuredAt` at the date the release figures were actually taken.

VERDICT: PASS
