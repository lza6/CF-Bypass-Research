# 独立代码复审

- generated_at: 2027-01-01T18:14:39
- duration_sec: 260.6
- diff_bytes: 12867
- untracked_included: (none)
- exit_code: 0

---

P0: none
P1: none

P2 | solver/service.py:3656 | The new manual 307/308 POST continuation relies on urllib dispatching 308 (and on `redirect_request` accepting 308 for GET/HEAD) — `HTTPRedirectHandler.http_error_308` and 308 in the allowed-code set only exist on Python ≥3.11. | If this service still runs on Python 3.10 or older, a 308 response to a `request.post` replay is not routed to `_GuardedRedirect` at all: urllib raises `HTTPError`, which `_flare_replay`'s 4xx/5xx handling turns into a completed solution with status 308 instead of following the redirect (the body is silently never delivered to the final URL), contradicting the new docstring claim in `_flare_replay`. 307 is unaffected. | Verify the minimum supported Python and, if <3.11 is supported, alias `http_error_308 = HTTPRedirectHandler.http_error_302` on `_GuardedRedirect` (guarded by `hasattr`), or assert Python ≥3.11 at startup.

P2 | solver/service.py:3660 | The manual 307/308 branch builds the next-hop request from `req.headers` only, dropping `req.unredirected_hdrs` (unlike the default `Content-Length` it explicitly filters, any unredirected header a future change adds to the replay request — e.g. if `Cookie` or `Content-Type` were ever switched to `add_unredirected_header` — would vanish only on this redirect path but not on the `super()` path). Currently harmless because `_flare_replay` adds `Content-Type`/`User-Agent`/`Cookie` via `add_header`, so this is a latent inconsistency only. | If `_flare_replay` moves any header to `add_unredirected_header`, POST 307/308 continuations lose it while GET redirects keep working, producing hard-to-diagnose upstream rejections. | Merge `req.unredirected_hdrs` (excluding `Content-length`/`Cookie`) into `base_headers`, or add a short comment stating that only `headers` is intentionally propagated, matching `super().redirect_request`.

VERDICT: PASS
