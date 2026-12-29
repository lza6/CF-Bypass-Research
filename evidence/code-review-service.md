# 独立代码复审

- generated_at: 2026-12-29T22:00:55
- duration_sec: 429.7
- diff_bytes: 38713
- untracked_included: (none)
- exit_code: 0

---

P0: none
P1: none

P2 | solver/service.py:3523 | `_mono()` was added as the injectable clock seam, but `_flare_replay` builds `deadline = _mono() + timeout` while the unchanged `_read_bounded()` (receives that absolute `deadline`) and the handler's `remaining = deadline - time.monotonic()` still read the real clock; one deadline is thus compared against two clocks. | A test monkeypatches `service._mono` to a fake counter starting near 0 (as the docstring invites), calls `_flare_replay`; `_read_bounded` sees real `time.monotonic()` (~1e5) > fake deadline (~30) and raises `TimeoutError` on the first chunk, so every replay read appears to time out (false TIMEOUT assertions / no way to test redirect budget deterministically). | Route all deadline consumers through the same seam: `_read_bounded` should compute remaining via `_mono()` (or accept a duration), and the request.get handler should compute `deadline`/`remaining` with `_mono()` too.

P2 | solver/service.py:3499 | Rollback is keyed on `sess_was_new` only: if a second request joins the same brand-new session while the creator is still solving, the creator's `discard_if_empty` sees `active > 0` and skips, while the joiner (`sess_was_new=False`) never discards. | Two concurrent `request.get` calls on the same new session name, both failing before persisting (e.g. solver timeout): creator releases (active 1→0 guard is still 1 because joiner is active), joiner releases but skips rollback, leaving an empty session. If it was created with a `proxy`, `_evict_lru_locked` refuses to evict it and TTL defaults to 0, so it permanently consumes a `MAX_SESSIONS` slot until a manual `sessions.destroy`; repeated racing fills the table and all new sessions fail with "Too many sessions". | Mark a session as "provisionally created, never persisted" on the instance (`_new_session_locked`), and let the last outstanding lease release discard it when it is still empty and token-matching, regardless of which request created it.

P2 | solver/flaresolverr_compat.py:341 | `_purge_locked` skips expired sessions with `active > 0`, so an expired session is still visible to `_ensure_locked` (lookup path unchanged) and to `names()` (docstring says "未过期的会话名"). | Session TTL 1 min; request A runs 100 s (maxTimeout 120). At t=70 s request B with the same session name calls `ensure_created`: purge skips the expired entry, B gets A's pre-expiry cookies, and with `session_ttl_minutes>0` `expires_at` is refreshed, so credentials that should have been dropped at t=60 s are reused and retained; `sessions.list` also reports an expired session as live. | Treat expired entries as absent for new lookups/leases (create a new token instance; the in-flight old instance can stay until release with its writes made no-op by the token guard), and exclude expired entries from `names()`; at minimum do not refresh `expires_at` when joining an already-expired session.

VERDICT: PASS
