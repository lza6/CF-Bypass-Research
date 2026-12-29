# 独立代码复审

- generated_at: 2026-12-29T21:27:33
- duration_sec: 386.1
- diff_bytes: 38713
- untracked_included: (none)
- exit_code: 0

---

P0: none
P1: none

P2 | solver/flaresolverr_compat.py:453 | `_purge_locked` now keeps TTL-expired sessions while `active>0`, but `_ensure_locked` then treats that still-present expired entry as a live hit instead of creating a new instance (it only refreshes `expires_at` when the joining request happens to pass `ttl_minutes>0`). Expired sessions therefore remain visible to `names()` and joinable. | ttl=1min, request A is in flight for 70s; at t=65s request B arrives with the same session name, joins the expired instance, solves, persists a login cookie and releases; when A releases (t=70s) the next `_purge_locked` (t=71s) deletes the session including B's cookie — a successful 200 is followed by a silent logout. | In `_ensure_locked`, if an existing entry has `expires_at` and `now > expires_at`, replace it with a new instance (new `_token`) even when `active>0`; the old in-flight request's `update`/`release`/`discard_if_empty` already no-op via token mismatch, so this is safe.

P2 | solver/service.py:3462 | `_flare_replay` now builds `deadline = _mono() + timeout`, but `_read_bounded(e, MAX_REPLAY_BYTES, deadline)` (unchanged in this diff) still interprets the deadline on the `time.monotonic()` clock, and the caller's `remaining = deadline - time.monotonic()` is also on the real clock. The new `_mono()` injection seam therefore only covers the redirect check, not the read path. | A test monkeypatching `service._mono` to a fake clock (`0.0` or any epoch offset from real `time.monotonic()`) gets `deadline = fake + remaining`; `_read_bounded` compares it against real monotonic and immediately raises `TimeoutError` → `SolveError(TIMEOUT)` even for a fast local response, so any fake-clock test that reads a body fails or can't exercise the read-timeout branch deterministically. | Route every replay deadline consumer through the same clock (pass a clock/`now()` callable into `_read_bounded`, or compute `remaining = deadline - _mono()` inside `_read_bounded`), and use `_mono()` for the handler-side deadline/`remaining` as well.

P2 | solver/flaresolverr_compat.py:409 | `discard_if_empty` rollback ignores the proxy invariant that `_evict_lru_locked` explicitly protects ("带 proxy 的会话不淘汰——淘汰后同名再建会以 proxy='' 重建、静默改走直连"). A newly created session with `proxy` and no persisted cookies/UA is deleted on failure, dropping the proxy binding. | `request.get(session=S, proxy=http://p:8080)` is the first request for S and times out before any credential is written; `finally` runs `discard_if_empty` and deletes S. The client's next `request.get(session=S)` (no proxy param, relying on the session's sticky exit) creates S with `proxy=""` and probes/replays directly from the server IP — breaking the same-egress promise the eviction code was careful to preserve. | Exclude proxied sessions from rollback (e.g. `not sess.get("proxy")`), or only discard instances that are still empty *and* proxy-less; same condition `_evict_lru_locked` uses.

P2 | solver/flaresolverr_compat.py:301 | A Set-Cookie whose `Domain` does not domain-match the response host is coerced to host-only instead of rejecting the morsel (RFC 6265 §5.3 step 6). With the new `delete` marker this coercion becomes destructive: a mismatch cookie can now delete an existing host-only cookie. | Host `a.example.com` sends `Set-Cookie: sid=; Max-Age=0; Domain=other.example.com`; `host_only=True` rewrites the entry to domain `a.example.com`, `delete=True`, and `merge_cookie_lists` removes a legitimate host-only `sid` cookie for `a.example.com` (key `sid`, `a.example.com`, `/`), whereas a browser ignores the whole header and keeps the cookie. | Before building `entry`, skip the morsel entirely when `morsel["domain"]` is non-empty and does not domain-match `host` (`dom != host and not host.endswith("." + dom)`), for both normal and delete cookies.

VERDICT: PASS
