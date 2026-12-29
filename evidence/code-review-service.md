# 独立代码复审

- generated_at: 2026-12-29T19:07:57
- duration_sec: 258.4
- diff_bytes: 32551
- untracked_included: (none)
- exit_code: 0

---

P0: none

P1: none

P2 | solver/flaresolverr_compat.py:333 | `_purge_locked` still deletes TTL-expired sessions while `active > 0`, contradicting the new "在途请求不淘汰" invariant that `_evict_lru_locked` enforces | A session created with `session_ttl_minutes=1` serves a request that legitimately runs 90s (maxTimeout allows up to 120s); another request on the same name calls `ensure` at t=61s, purges the in-flight session and recreates it with that request's proxy, so the first request's credentials and final `store.update` land on the wrong/nonexistent session | Skip `active > 0` entries in `_purge_locked` (or refresh `expires_at` in `release`), matching the eviction rule.

P2 | solver/service.py:3379 | `sess_was_new` is a non-atomic check (`names()`) taken before `ensure`; ownership is not tracked under the store lock | (a) `sessions.create("s", proxy=...)` racing with a failing `request.get("s")` → this request still thinks it owns "s" and `discard_if_empty` deletes the explicitly-created session; the next `request.get("s")` recreates it with `proxy=""`, silently switching egress to direct. (b) Two requests both create/join new "s" and both fail: creator's discard is skipped because joiner is active, joiner's `sess_was_new` may be False → empty ghost session remains | Have `ensure` return `(snapshot, created)` atomically under `self._lock`, and only `discard_if_empty` when this request is the actual creator.

P2 | solver/service.py:3428 | `persisted = True` is set unconditionally after `store.update(session_name, cookie_list, ua)`, even when both are empty, so the "empty ghost session" rollback never fires | `no_challenge` path where `probe_user_agent()` returns `""` leaves an implicitly created session with no cookies/UA occupying a `MAX_SESSIONS` slot until LRU eviction | Set `persisted = bool(cookie_list or ua)`.

P2 | solver/service.py:3360 | Strict `returnOnlyCookies` parsing silently treats any non-`true`/`"true"` value (including the previously truthy `1` / `"1"`) as false | A client that sent `returnOnlyCookies: 1` (which worked under `bool()`) now gets full replay: an extra outbound HTTP request to the target and up to the entire maxTimeout, instead of the cookie-only response | Either reject non-boolean values with a 400 (misleading callers get a clear error) or explicitly accept numeric `1` as true.

VERDICT: PASS
