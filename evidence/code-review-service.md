# 独立代码复审

- generated_at: 2026-12-30T03:27:38
- duration_sec: 623.2
- diff_bytes: 39525
- untracked_included: (none)
- exit_code: 0

---

P0: none
P1: none
P2 | solver/flaresolverr_compat.py:371 | `create()` returns early for an existing session without clearing `_implicit` or refreshing `last_used`; an explicitly re-created name that was auto-created implicitly is still treated as disposable | Request A starts with implicit empty session `s`; client calls `sessions.create(s)` while A runs (returns `created=False`, `_implicit` stays True); A fails, `release` drops active to 0, `discard_if_empty` deletes the session the client just "created" (and LRU can evict it as stale empty) | On existing sid, set `s["_implicit"] = False` and `_touch_locked(s)` before returning; pin explicit sessions.
P2 | solver/flaresolverr_compat.py:355 | `_evict_lru_locked`/`discard_if_empty` treat any non-empty `cookies` list as credentials, but expired cookies are only filtered at read time in `cookie_header_for` and remain stored | With default `ttl_minutes=0`, sessions whose cookies have all expired (e.g. `cf_clearance` expiry) are never purged, discarded, or LRU-evicted; once such sessions fill `MAX_SESSIONS`, new `create`/`ensure` raises "Too many sessions" even though replay would send no cookies | Prune expired cookies in `update`/`merge_cookie_lists`, or define "empty" as "no unexpired cookies" in eviction/rollback.
P2 | solver/service.py:3610 | The redirect budget recheck runs only inside `redirect_request`, after stdlib `http_error_302` has already executed an unbounded `fp.read()` of the 3xx response body | A slow-drip or huge 302 body can consume arbitrarily more than `maxTimeout` before `remaining <= 0` is ever evaluated, so the total-budget guarantee added here is not enforced for redirect bodies | Override `http_error_302`/equivalent to read the redirect body via `_read_bounded` (byte cap + deadline), then check budget before issuing the next hop.
P2 | solver/flaresolverr_compat.py:395 | `discard_if_empty` and `_evict_lru_locked` both skip every session with `proxy`, including an empty implicit session just created by a failed request with a request-level proxy | Repeated `request.get` calls with unique session names and a request proxy against targets whose solve fails leave empty proxy sessions that never expire (`ttl_minutes=0`), cannot be rolled back or evicted; at `MAX_SESSIONS` all subsequent session creation raises "Too many sessions" | Allow rollback/eviction of empty, credential-less implicit sessions regardless of proxy (keep proxy stickiness only once cookies/UA exist), or give implicit empty sessions an expiry.
VERDICT: PASS
