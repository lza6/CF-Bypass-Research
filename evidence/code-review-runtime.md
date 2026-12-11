# 独立代码复审

- generated_at: 2026-12-11T19:17:54
- duration_sec: 168.2
- diff_bytes: 12880
- untracked_included: (none)
- exit_code: 0

---

P2 | site/scripts/check-env.mjs:47 | the SITE_BASE_PATH↔URL cross-check is skipped whenever the env var normalizes to empty (`SITE_BASE_PATH='/'` or unset), even though `NEXT_PUBLIC_SITE_URL` carries a path prefix | operator deploys with `NEXT_PUBLIC_SITE_URL=https://host/CF-Bypass-Research` and leaves `SITE_BASE_PATH` unset (or `/`); `next.config.ts` then emits asset URLs at `/…` while canonical/sitemap point at `/CF-Bypass-Research/…`, and the guard that exists precisely to catch this stays silent | always compare normalized values: treat `''`/`'/'` as root and fail when `pathPrefix` is non-empty and `envBase` is empty (or derive `SITE_BASE_PATH` from the URL).
P2 | site/scripts/check-out.mjs:102 | `stripBase` returns the pathname unchanged when it does not start with `BASE_PATH`, so an `og:image` that omits the deployment prefix still satisfies the `/og/(zh|en)\.png` regex | on the project-scoped host the generator emits `https://host/og/zh.png` (prefix lost); the checker passes but the image 404s under `/CF-Bypass-Research/`, making every shared link show a broken preview | when `BASE_PATH` is set, require `pathname === BASE_PATH + '/og/…'` (fail otherwise) instead of stripping leniently.
P2 | .github/workflows/ci.yml:126 | Windows coverage is selected by `-k "family_pids or janitor or headed"` substrings, so coverage can silently shrink when test names change | a rename such as `test_janitor_*` → `test_win_janitor_*` reduces the selected set (or empties it); partial matches keep the job green with the Windows-specific paths no longer exercised | pin explicit node ids, or add a `--collect-only -q` count assertion so the step fails when fewer than the expected number of Windows tests is selected.
P2 | site/data/benchmarks.ts:128 | the `tests.python` benchmark is bumped to 1312 with `source: "docs/facts.json"`, but no corresponding change to the fact file appears in this diff | if `docs/facts.json` still records the old count, the site's stated source of truth and the rendered metric disagree, and any facts-vs-benchmark consistency check will flag or (worse) mask the drift | confirm/update `docs/facts.json` in the same change, or point the benchmark at the artifact the count was actually measured from.

VERDICT: PASS
