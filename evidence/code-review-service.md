# 独立代码复审

- generated_at: 2026-12-16T23:45:04
- duration_sec: 3475.0
- diff_bytes: 61267
- untracked_included: (none)
- exit_code: 0

---

P0: none

P1: none

P2 | solver/multicaptcha.py:validate_request (`pre_actions[].timeout`) | Only `isinstance(t, (int, float))` is checked, so non-finite values pass, unlike the top-level timeouts which go through `_clamp_timeout` for finiteness | A request containing `{"pre_actions":[{"type":"wait","timeout":NaN}]}` is accepted by Python's default `json.loads` and fails only at execution time in the solver (or behaves undefined), surfacing as 500 INTERNAL instead of 400 | Validate `math.isfinite(t)` and apply the same range policy as `clamp_timeout`/`_clamp_timeout`.

P2 | solver/multicaptcha.py:validate_request (`raw_type = body.get("type") or body.get("want")`) | A falsy non-string `type` (e.g. `0`, `false`, `[]`) silently falls back to `want` and bypasses the new "type/want 必须是字符串" check | `{"type": false, "want": "datadome", "url": "https://example.com"}` is accepted although the contract says `type` must be a string; `effective_url` applies the same `or` fallback so the two agree on the wrong value | Check `type` explicitly: if the key is present and not `None`, require `isinstance(..., str)` before falling back to `want`.

P2 | solver/multicaptcha.py:_assert_sub_url | `if not raw: return` silently treats falsy non-strings (`0`, `False`, `[]`) as "field absent" while truthy non-strings are rejected | `{"type":"turnstile_x","sitekey":"k","url":"https://ok","verify_url":"https://ok/v","page_url":0}` passes validation and `_dispatch` forwards `page_url=0` into `solve_and_verify`, where non-string handling is undefined (possible 500) | Only treat `None`/`""` as absent; reject any other non-string with `INVALID_REQUEST`, matching the top-level `raw_url` check.

P2 | solver/multicaptcha.py:handle_compat_bypass and solver/compat.py:536 | Top-level URL scheme/host validation is now duplicated in `validate_request`, `handle_compat_bypass`, and `compat._run_mc` (which also re-checks `_host_of(_eff)` after `validate_request`), despite `effective_url` being introduced specifically to avoid drift | A future change to the URL policy (e.g. scheme set or host parsing rule) in `validate_request` but not the bypass/compat copies makes one of the three entries accept a different set of targets | Make `validate_request` + `effective_url` the single owner of URL shape checks, and have bypass/compat only add the `_check_target(host)` call on the resolved effective host.

P2 | tests (not in diff) | No tests accompany the new SSRF/validation paths: non-string `url`/`type`, empty host (`http://`), sub-URL guard in the `route=auto` entry, the compat `_run_mc` guard, and the arkose `page_url`-as-origin fallback | A later refactor can reinstate the route=auto/compat sub-URL bypass (the exact class of bug this diff fixes) with no failing test to catch it | Add unit tests invoking `handle_compat_bypass`, `validate_sub_urls`, `compat._run_mc` (or the service auto path), and `effective_url` with a fake `check_target` asserting the expected hosts are checked and the 400 cases raise `INVALID_REQUEST`.

VERDICT: PASS
