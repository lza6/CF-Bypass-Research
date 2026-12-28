# 独立代码复审

- generated_at: 2026-12-29T03:17:32
- duration_sec: 1521.3
- diff_bytes: 44327
- untracked_included: (none)
- exit_code: 0

---

P0: none

P1: none

P2 | solver/flaresolverr_compat.py:143 (`cookie_header_for`) and :200 (`cookies_from_set_cookie`) | `expires` is recorded but never honored: `cookie_header_for` sends cookies regardless of expiry, and `cookies_from_set_cookie` stores cookies with past `Expires` / `Max-Age=0` instead of treating them as deletions; `merge_cookie_lists` only overwrites, never removes | A site that logs the session out with `Set-Cookie: sid=; Max-Age=0` leaves a cookie `sid` bound to the session forever; the next `request.get` replay sends `sid=` instead of omitting it, and long-expired cookies (including stale `cf_clearance`) keep being replayed | Skip cookies whose `expires != -1 and expires <= now` in `cookie_header_for`/`solution_cookies`; in `merge_cookie_lists`, treat `Max-Age<=0`/past `Expires` as deletion of the matching `(name, domain, path)` key; drop them in `cookies_from_set_cookie` too.

P2 | solver/flaresolverr_compat.py:110 (`timeout_seconds`) | `float(raw)` accepts `NaN` (Python `json.loads` accepts the non-standard `NaN` token); `ms <= 0` is false for NaN, so NaN is returned instead of the default and can propagate into `_clamp_timeout`/`socket.settimeout`/`deadline` arithmetic depending on clamp implementation | A client posting `{"cmd":"request.get","maxTimeout": NaN, ...}` bypasses the "缺省/非法 → default" fallback and can yield `ValueError`/`OverflowError` inside replay (generic 500 `ValueError: …`) or an effectively unbounded timeout | After the float cast, reject non-finite values: `if not math.isfinite(ms) or ms <= 0: return default`.

P2 | solver/service.py:~3660 (`_flare_replay`, `_GuardedRedirect`/`opener.open`) | `deadline` is only checked in `_read_bounded`; each redirect hop re-enters `opener.open`/connect with the full `timeout=remaining` as socket timeout, so a redirect chain can consume ~N× the maxTimeout budget (up to 10 hops) before failing | A slow server issuing a chain of 302s that each stall ~`remaining` seconds makes a single `request.get` with `maxTimeout=60s` run for minutes; a client that gave up early may already have received the timeout error meanwhile | Compute per-hop timeouts from the absolute `deadline` (e.g. `remaining = max(0, deadline - time.monotonic())` in `redirect_request`/`http_open`, raise `SolveError(TIMEOUT)` when `remaining <= 0`) and pass that to `do_open`/connections.

P2 | solver/flaresolverr_compat.py:240 (`FlareSessionStore.create`/`ensure`/`update`) | `MAX_SESSIONS` limits only the number of entries; session names and per-session `cookies` have no length/count cap, and `merge_cookie_lists` grows the list on every unique `(name, domain, path)` | An authenticated client can create 512 sessions whose names are each close to `MAX_BODY_BYTES`, or repeatedly merge thousands of distinct cookies into one session, consuming hundreds of MB of process memory that never expires (`expires_at == 0`) | Cap session-name length (e.g. 128 chars, reject longer), cap cookies per session (count and bytes) and return a `FlareError`/drop oldest when exceeded.

P2 | solver/flaresolverr_compat.py:~215 (`cookies_from_set_cookie`) | A `Set-Cookie` whose `Domain` attribute does not domain-match the responding host is not rejected; it is rewritten to a host-only cookie for the response host and stored (`host_only = not dom or ... not domain-match`) | A response from `a.example.com` containing `Set-Cookie: x=1; Domain=evil.com` is accepted and stored as `domain=a.example.com; host_only=True` (browsers/RFC 6265 §5.3 ignore it entirely), so the session carries a cookie that a real FlareSolverr/browser flow would never have, and it is replayed on later requests | If `morsel["domain"]` is present and does not domain-match `host`, `continue` (drop the cookie); only default to host-only when the Domain attribute is absent/empty.

P2 | solver/service.py:~3540 (`_flare_request_get` implicit `store.ensure` before solve) | A session is implicitly created (with `expires_at = 0`, i.e. never expires) before solve/replay runs; if solve or replay then fails, the empty/partial session remains in the store | A client probing with fresh `session` names and failing requests (e.g. unreachable target, timeout) fills all `MAX_SESSIONS` slots with dead entries that never TTL out, causing subsequent real `sessions.create`/`request.get` to fail with "Too many sessions" until restart | Create the implicit session only after the solve/replay succeeds, or roll it back/purge it in the error paths when it was newly created by this request (e.g. track `created_implicitly` and `destroy` on exception).

P2 | solver/flaresolverr_compat.py:180 (`merge_cookie_lists`) | The merge key uses the raw `domain` string (`".example.com"` vs `"example.com"`, case-sensitive) while `cookie_header_for` normalizes with `lstrip(".").lower()`; the solve result and `Set-Cookie` parse can produce different spellings of the same cookie | If the solver returns `cf_clearance` with `domain=".example.com"` and a redirect `Set-Cookie` yields `domain="example.com"`, both entries survive and `_cookie_for` emits `cf_clearance=<old>; cf_clearance=<new>`; the server may read the first (stale) value and re-challenge | Normalize the key: `(name, domain.lstrip(".").lower(), path or "/")`, and preserve a normalized `domain` in the stored dict.

VERDICT: PASS
