# 独立代码复审

- generated_at: 2026-12-28T09:29:25
- duration_sec: 1222.4
- diff_bytes: 35481
- untracked_included: solver/flaresolverr_compat.py
- exit_code: 0

---

Reviewed the diff (FlareSolverr `/v1` compatibility layer: handler, replay fetch, session store, auth token).

Findings:

P2 | solver/service.py:~3290 (`_flare_request_get`) | `only_cookies = bool(payload.get("returnOnlyCookies"))` treats any truthy value as true, including the string `"false"` | a client that emits `{"returnOnlyCookies": "false"}` (curl/jq-driven scripts) silently skips the replay and gets `solution.response == ""` with status 200, so the caller believes the page was empty | only honor literal booleans (e.g. `payload.get(...) is True`, or explicitly parse `"true"`/`"false"`).

P2 | solver/service.py:~3460 (`_flare_replay` / `_check_peer`) | the direct-connection peer-IP check runs only after the request has already been sent and only on the final response; intermediate redirect hops and env/system-proxied connections (`direct_only` false whenever `getproxies()` has any entry, even if `proxy_bypass` makes urllib connect directly) are never peer-validated | a rebinding host resolves public at `guard_hop`/`_check_target`, connects to `127.0.0.1`: the GET has already hit the internal service, and if that service answers 302 back to a public host the chain completes with no refusal at all; on a machine with an unrelated system proxy configured, `_check_peer` is skipped entirely even though the bypassed connection is direct | resolve once and connect to the validated IP (custom HTTP(S)Connection), or validate the peer on every hop and whenever the effective connection is direct, not based on `getproxies()` presence.

P2 | solver/foresolverr_compat.py:44 (`MAX_REPLAY_BYTES`) / solver/service.py:~3500 | replay bodies are silently truncated at 5 MiB and returned as a normal status-200 `solution.response` | an indexer/download client parsing a larger HTML/JSON page gets a half document with no truncation signal and fails with an opaque parse error (or worse, acts on partially-read data) | fail with a FlareSolverr error envelope when the cap is hit, or at minimum surface the truncation (e.g. non-2xx envelope) rather than returning a complete-looking 200.

P2 | solver/service.py:~3380 (`_flare_request_get` session handling) | replay uses only this solve's `cookie_list` (session cookies are consulted only if that list is empty), and `Set-Cookie` headers from the replay response are never merged back into the session | a session used for multi-step flows loses both previously stored session cookies (when the fresh solve returns a different set) and any cookies the target sets on the replayed response, so the session silently diverges from FlareSolverr semantics despite the "sessions persist cookies" docstring | build the replay cookie jar from `session.cookies` merged with the solve result, and merge replay response `Set-Cookie` values into `store.update` (bounded).

P2 | solver/service.py:~3270 (`_handle_flare_v1` generic `except Exception`) | the catch-all branch calls `_log_internal(e)` but emits no `flare_v1` event record, unlike the `FlareError`/`SolveError` branches | an unexpected failure (e.g. a `TypeError` in result plumbing) returns a 500 envelope (`TypeError: ...`) while the event ring/audit shows no `/v1` request at all, misleading operators triaging failures | add the same `_log(event="flare_v1", ok=False, ...)` call in the generic branch.

P2 | solver/flaresolverr_compat.py (no test file in diff) | the new module has no tests despite non-trivial logic: TTL purge-at-read, concurrent merge in `update`, `(name, domain)` merge collisions, `cookie_header_for` domain suffix/domainless rules, `proxy_to_str` credential encoding, and `string "false"` style payloads | regressions in cookie scoping (e.g. accidentally leaking domainless cookies cross-host) or session races would go undetected; nothing verifies the redirect cookie re-scoping or the replay SSRF guard | add unit tests for `FlareSessionStore` (create/ensure/update/destroy + TTL + threading) and `cookie_header_for`/`proxy_to_str`/`timeout_seconds`, plus an integration-level test that a cross-host redirect drops domainless and `cf_clearance` cookies and rejects a private-IP redirect target.

VERDICT: PASS
