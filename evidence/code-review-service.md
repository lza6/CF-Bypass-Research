# 独立代码复审

- generated_at: 2026-12-17T13:35:26
- duration_sec: 86.9
- diff_bytes: 1920
- untracked_included: (none)
- exit_code: 0

---

P2 | solver/service.py:3438 | Only five verbs (PUT/DELETE/PATCH/TRACE/CONNECT) are wired to `_track_inflight(Handler._unsupported_method)`; any other unknown verb (e.g., `PROPFIND`, `FOOBAR`, or `HEAD`/`OPTIONS` if not separately defined) still falls into `BaseHTTPRequestHandler.handle_one_request`, which replies `501 Not Implemented` with the default HTML `send_error` body, bypassing `_track_inflight` | a client sending `PROPFIND /solve` gets an HTML 501 with no `X-Request-Id` and no JSON `retryable` field, contradicting the comment's stated contract that unsupported-method responses use the same request-id/envelope as 401/404 | route all unknown `do_*` lookups through `_unsupported_method` (e.g., define `__getattr__` on `Handler` for `do_*` names, or override `send_error`/`handle_one_request`) so every verb gets the JSON envelope and request id.

P2 | solver/service.py:2607,2672,2727 | `"retryable": False` is added piecemeal to three specific error bodies (404/401/405) rather than at the shared error-emission helper, so any other error path (e.g., 400 bad body, 413, 429, 500/503 from `_track_inflight`'s exception handler) still omits the field | an operator's client that branches on `retryable` gets `KeyError`/`None` on a 500 or 400 response while it behaves correctly on 404/401/405; if `docs/API.md` advertises `retryable` as part of the error envelope, the docs and code disagree for those paths | emit `retryable` centrally in the common JSON-error writer (derived from `ErrorCode`/status, with explicit overrides for the few special cases) and update the docs/schema and tests in one place.

VERDICT: PASS
