# 独立代码复审

- generated_at: 2026-12-17T15:57:35
- duration_sec: 72.7
- diff_bytes: 1920
- untracked_included: (none)
- exit_code: 0

---

P2 | solver/service.py:3437 | Only PUT/DELETE/PATCH/TRACE/CONNECT are routed to `_unsupported_method`; HEAD, OPTIONS and extension methods (PROPFIND, MKCOL, …) still hit `BaseHTTPRequestHandler`'s default `501` HTML error and therefore bypass `_track_inflight` (no `X-Request-Id`) and the JSON error envelope. | A monitor doing `HEAD /` or an OPTIONS preflight gets an HTML 501 with none of the envelope fields this diff is normalizing, so clients that parse every error as JSON break and operators see an untraced request. | Bind `do_HEAD`/`do_OPTIONS` as well (or return HEAD-as-GET if `ALLOW_HEADER` includes it), and add a catch-all in `handle_one_request` so any unknown verb produces the same JSON envelope, or explicitly document 501 HTML as the out-of-contract fallback. | Suggested fix: route all remaining verbs to `_unsupported_method` instead of enumerating five.
P2 | solver/service.py:3437-3438 | The new bindings reference `Handler._unsupported_method`, but no definition of that method appears in this diff; the diff context only shows the 405 payload (lines ~2722), not its defining `def`. | If the helper is actually named differently (e.g. `_method_not_allowed`) or was never added, module import raises `AttributeError` at class-body tail and the service cannot start at all. | Confirm the method exists in the working tree (or add it here); a smoke test that imports `solver.service` and issues one PUT would catch it. | Suggested fix: verify/define `_unsupported_method` on `Handler`.
P2 | solver/service.py:2605-2724 | No test accompanies the three added `retryable: False` fields or the five newly bound methods. | A later refactor that re-adds `do_PUT` or drops `retryable` from one of the payloads regresses the 401/404/405 contract silently. | Add request-level tests asserting for 401/404 and for each of PUT/DELETE/PATCH/TRACE/CONNECT: 405 status, `Allow` header, JSON body with `retryable is False`, and matching `X-Request-Id`. | Suggested fix: table-driven test over the five verbs plus HEAD/OPTIONS.

VERDICT: PASS
