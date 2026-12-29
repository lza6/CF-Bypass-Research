# 独立代码复审

- generated_at: 2026-12-29T22:08:41
- duration_sec: 251.5
- diff_bytes: 29237
- untracked_included: (none)
- exit_code: 0

---

P0: none

P1 | scripts/bp21_tls_ab.py:181 | `check_egress` passes if **any** entry in the solver's `proxies.entries` matches `--proxy` host:port, while the script's stated invariant is "solver egress == replay proxy". With more than one proxy configured (a list is explicitly supported), `/solve` may exit through a different entry than the replay arms; the resulting 403/200 differential is an exit-IP difference, not a TLS-fingerprint signal | Solver configured with `p1,p2`, run with `--proxy p1`: check returns True, solve uses `p2` (blocked IP), arm A gets 403 (challenge) and arm B gets 200 → evidence records `trigger_observed: true` / `conclusion` "触发条件出现" for a false positive | Require exact set equality (reject when `configured` has any entry with `_host_port != wanted`, or only allow a single configured entry equal to `wanted`), or have `/solve` report the proxy actually used and compare that to `--proxy`.

P2 | scripts/bp21_tls_ab.py:174 | `((health.get("proxies") or {}).get("entries"))` assumes `proxies` is a dict, but only the HTTP call is inside the `try`; a `/health` payload where `proxies` is a list/string (or `health` itself is non-dict) raises `AttributeError` out of `check_egress` | `/health` shape changes or returns `"proxies": []` as an array → traceback and process exit 1 instead of the documented fail-closed `return 2`, bypassing the egress gate copy | Validate `isinstance(health, dict)`, `isinstance(health.get("proxies"), dict)` and `isinstance(entries, list)`; return `(False, ...)` on any mismatch.

P2 | scripts/bp21_tls_ab.py:390 | `out_path.write_text(...)` runs unguarded inside `finally`; an `OSError` here escapes `main` and replaces the intended partial-evidence handling, and no fallback exists | Budget fully spent, then disk fills / file locked → traceback, no evidence on disk and no JSON on stdout, directly violating the in-code invariant "已花掉的预算不能白烧：部分样本必须落盘" (the "已把部分样本落盘" message is never reached, so it would also lie if reached) | Wrap the write in `try/except OSError`, print the JSON to stderr as fallback, and preserve the `crashed`/exit-3 path.

P2 | scripts/bp21_tls_ab.py:22 | Exit-code contract in the docstring says `0 = 有配对样本且非触发`, but the code returns 0 for both trigger and non-trigger (`if triggers: return 0`) and returns an undocumented `3` on crash; `trigger_observed` is only discoverable by parsing the JSON | A wrapper script/CI that treats exit 0 as "no trigger" silently classifies a positive TRIGGER run as negative; exit 3 has no documented meaning | Either return a distinct non-zero code for TRIGGER (e.g., 0 only for paired+non-trigger) or update the docstring to state 0 = run completed (incl. trigger) and document 3.

P2 | scripts/bp21_tls_ab.py:169 | `configured` raw strings read from `/health` are interpolated into `egress_detail`, which is persisted in `evidence["egress_check"]` and printed to stderr, without applying `mask_proxy`; this relies entirely on `/health` having stripped userinfo, contrary to the file's own "evidence 不落代理凭据" discipline | If `/health` ever returns `http://user:pass@host:port` (or the service changes its masking), proxy credentials land in `evidence/bp21-tls-fingerprint-ab.json` and the operator's console | Format `configured` through `mask_proxy` before building the detail message (comparison can still use `_host_port`, which already strips userinfo).

P2 | scripts/bp21_tls_ab.py:108 | `mask_proxy` does not handle scheme-less proxies the way `_host_port` does: `urlsplit("localhost:10808")` parses `localhost` as the scheme and returns `"localhost://"`; `urlsplit("user:pass@host:10808")` returns `"user://"` | `--proxy localhost:10808` (accepted by `_host_port`) is recorded in dry-run output and `evidence["proxy"]` as `localhost://`, misidentifying the proxy the evidence was produced against | Normalize the input first (`u if "://" in u else "//" + u`, or split on `@` before scheme parsing) and only emit `scheme://hostport` when a real `scheme://` was supplied.

VERDICT: FAIL
