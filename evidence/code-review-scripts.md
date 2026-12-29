# 独立代码复审

- generated_at: 2026-12-29T18:01:23
- duration_sec: 146.4
- diff_bytes: 21552
- untracked_included: (none)
- exit_code: 0

---

P1 | scripts/bp21_tls_ab.py:88 | `solve()` posts only `{"url", "timeout"}` and never forwards `--proxy` to `/solve`, yet the evidence records that single `proxy` as shared across solve and both replay arms | if the solver service was started with no proxy (or a different one) while `--proxy` is passed, `cf_clearance`/UA are minted on exit A and replayed on exit B, so a 403/200 split can be caused by exit mismatch rather than TLS fingerprint — a false TRIGGER (or false "same") with evidence that asserts same-exit | include the exit proxy in the `/solve` body (the router already accepts `proxy=`) or refuse to run / mark the entry invalid when the solver's exit cannot be confirmed.

P1 | scripts/bp21_tls_ab.py:250 | `conclusion` says "未观察到触发条件（两臂结果一致）" whenever `triggers` is empty, even when every site was `solve-failed`, `inconclusive`, `diff`, or `reverse` (and `status` is still hardcoded `"done"` at line 184) | a run where all solves fail (bad token, solver down) still emits a conclusion claiming both arms agreed, which an operator reads as a completed negative result for the T-13 hypothesis | compute the conclusion from the verdict histogram: only emit "两臂结果一致" when at least one site has verdict `same`/`diff`/`reverse` and report a distinct "无有效样本" status otherwise; return a non-zero exit code when no site produced a `same`/`TRIGGER` verdict.

P2 | scripts/bp21_tls_ab.py:257 | The evidence file is written only after all budgeted real requests have been spent, and the parent directory is never created or validated | `--out evidence/subdir/new.json` with a missing directory raises `FileNotFoundError` after solve+replay traffic has consumed exit-IP reputation and the whole budget, and nothing is persisted | `Path(args.out).parent.mkdir(parents=True, exist_ok=True)` and a writability probe before entering the budget-consuming loop (and surface it in `--dry-run`).

P2 | scripts/bp21_tls_ab.py:78 | `read_token` returns the raw value of a `CF_SOLVE_TOKEN=` line: quoted `.env` values (`CF_SOLVE_TOKEN="abc"`) are sent as `Bearer "abc"`, and an empty `CF_SOLVE_TOKEN=` line returns `""` and suppresses the `os.environ` fallback | every `/solve` returns 401 and the run produces "solve-failed" evidence that looks like a solver outage | strip surrounding quotes and only return the line value when non-empty, otherwise fall through to `os.environ`.

P2 | scripts/bp21_tls_ab.py:57 | The full `Cookie` header (including `cf_clearance`) is passed to `tlsab` as an argv element | on a shared host the live clearance is readable from `ps`/`/proc/*/cmdline` and shell/process auditing for the duration of both replay arms | pass the cookie via stdin or an environment variable / temp file that `tlsab` reads, keeping it out of argv.

P2 | scripts/loadtest.py:409 | `run_flare` mutates `service.Handler.solver/token/router/flaresolverr_token/_log` and `CF_BROWSER_DISABLED` before the `try/finally` is entered (the `try` starts only after `service.Server(...)` and thread start) | if `service.Server(("127.0.0.1", 0), ...)` raises (e.g. socket/bind failure), the handler class keeps `token="loadtest-token"` and the no-op `_log`, and the env var stays set, poisoning any later in-process use of `service` (tests, second invocation) | open the `try` before the first mutation, or guard the mutation+server setup with an inner try that restores state on setup failure.

P2 | scripts/bp21_tls_ab.py:221 | `cf_clearance_len` is recorded only from `sv.get("cf_clearance")`, while the cookie actually replayed is assembled from `sv.get("cookie_list")` | if `/solve` returns the clearance only inside `cookie_list`, the evidence reports `cf_clearance_len: 0` for a perfectly valid solve, misleading readers about whether a clearance was obtained | derive the length from the `cf_clearance` entry in `cookie_list` as a fallback (or from the same helper that builds the header).

VERDICT: FAIL
