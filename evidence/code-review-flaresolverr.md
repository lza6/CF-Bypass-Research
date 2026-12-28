# 独立代码复审

- generated_at: 2026-12-27T20:51:55
- duration_sec: 268.8
- diff_bytes: 42786
- untracked_included: solver/flaresolverr_compat.py, tests/test_flaresolverr_compat.py
- exit_code: 0

---

P0: none

P1 | solver/service.py:~3298 (`_flare_request_get` / `_flare_replay`) | `proxy` is computed from `payload.proxy` or the session and passed only to `router.solve`/`solver.solve`; `_flare_replay` opens the target with a bare `urllib` opener (no `ProxyHandler` for the requested proxy, but default env proxies are picked up). The actual page fetch never uses the proxy | Client supplies a residential proxy in `request.get` (or on the session); the solve goes through it, but `solution.response` is fetched from the solver host's own IP (or `HTTP_PROXY`), leaking origin IP, breaking geo/IP-bound sites, and defeating the proxy the operator thinks is in use | Pass `proxy` into `_flare_replay`, build the opener with an explicit `ProxyHandler({"http": p, "https": p})` (and `ProxyHandler({})` when no proxy), keep per-hop `guard_hop`, and add a test asserting the target request came via the proxy.

P2 | solver/service.py:~3345 (`_flare_replay`) | The solution cookie header (filtered by domain only for the *initial* host in `cookie_header_for`) plus client-supplied `cookies` are added as a `Cookie` header; `urllib`'s `HTTPRedirectHandler.redirect_request` copies request headers to the redirected request, so `cf_clearance`/UA for the original host are sent to any redirect target host | Target replies `302 Location: https://other-host/…`; the clearance cookie of the original domain is forwarded to `other-host` | Override `redirect_request` to drop/rebuild `Cookie` per hop using `cookie_header_for(cookie_list, host_of(newurl))` (and skip client `cookies` on cross-host hops).

P2 | solver/service.py:~3308 + solver/flaresolverr_compat.py:~205 (`FlareSessionStore.update`) | Session cookies/UA are written (`store.update(session_name, cookie_list, ua)`) but never read back into solving or replay — session state is write-only; `update` also replaces the list (`s["cookies"] = list(cookies or [])`) rather than merging, so two concurrent `request.get` on one session keep only the last writer's cookies, contradicting the module docstring's "同 session 并发不丢 cookie" claim | Client solves URL A on session `s` (cf_clearance stored), then `request.get` URL B on `s`: stored cookies/UA are ignored and B is re-solved; two parallel requests on `s` silently lose one request's cookies | Feed session cookies/UA into the solve/replay cookie set, and merge cookie lists by (name, domain) under the lock instead of overwriting; otherwise remove the concurrency claim.

P2 | solver/flaresolverr_compat.py:~185 (`names` / `create`) | `names()` hides expired sessions but never deletes them; `create()` on an expired name returns `(name, False)` ("Session already exists.") without refreshing expiry or applying the newly supplied proxy; `destroy()` succeeds on an expired entry that `sessions.list` doesn't show; there is no cap on session count or name length | Session `s1` with proxy A expires; client re-creates `s1` with proxy B, is told it already exists and B is dropped; the next `request.get` causes `ensure()` to purge and recreate it with empty proxy while the client believes the session/proxy is configured; long-running service accumulates dead entries/cookies | Purge expired entries under the lock in `names()`/`create()`/`destroy()`, treat an expired entry as nonexistent everywhere, and cap session count/name length.

P2 | solver/service.py:~3248 (`_handle_flare_v1`) | `timeout_s` derived from `maxTimeout` is used as the full budget for the solve and again as the full timeout for `_flare_replay`, so a `request.get` can run close to 2× `maxTimeout` before responding | Client sets `maxTimeout=30000`; solve takes 25 s and replay 20 s → client times out at 30 s while the server is still fetching and later logs `ok=True` | Compute an absolute deadline (`started_monotonic + timeout_s`) and pass the remaining budget to `_flare_replay` (fail fast with the timeout envelope when exhausted).

P2 | solver/service.py:~3360 (`_flare_replay`) | The `HTTPError` branch reads the body but never closes `e` (the success path calls `resp.close()`), leaving the response/socket alive until GC | Target returns repeated 403/404 responses with keep-alive → file descriptors/sockets accumulate under load | Use `with e:` (or `e.close()` in `finally`) in the `HTTPError` branch.

P2 | solver/flaresolverr_compat.py:~110 (`proxy_to_str`) | `username`/`password` are interpolated raw into the proxy URL with no percent-encoding; credentials containing `@`, `:`, `/`, or `#` corrupt the URL authority, and the credential-bearing URL string is handed to `router.solve` where it can surface in logs/errors | Credentials `user="a@corp"`, `password="p@ss"` produce `http://a@corp:p@ss@host:8080`, which parses to host `corp` → proxy unreachable or contacted at the wrong host | Encode with `urllib.parse.quote(user, safe="")` / `quote(pwd, safe="")` and ensure any error/log path redacts the credential URL.

P2 | tests/test_flaresolverr_compat.py:~250-330 | No test covers proxy propagation into the replay (the omission above passes unnoticed) or `maxTimeout`→TIMEOUT envelope mapping; the SSRF test accepts either `"受限地址"` or `"拒绝"` in the message, so a wording change weakens it to a near-tautology | Proxy/timeout regressions ship silently; an SSRF guard change that returns a different error for another reason still passes | Add a test with a local proxy (or injected opener) asserting replay traffic uses the configured proxy, a timeout-mapping test, and assert the specific SSRF error code/message.

VERDICT: FAIL
