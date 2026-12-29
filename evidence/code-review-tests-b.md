# 独立代码复审

- generated_at: 2026-12-30T03:50:50
- duration_sec: 171.8
- diff_bytes: 28850
- untracked_included: (none)
- exit_code: 0

---

P0: none

P1: none

P2 | tests/test_flaresolverr_compat.py:733 | The per-hop deadline test calls the private `Handler._flare_replay` with a bare `types.SimpleNamespace(solver=solver)` as `self` and swaps module-private `service._mono` | If `_flare_replay` later reads any other instance attribute or changes its signature/argument order (the positional `[], ""` for cookies/UA is guess-shaped), this test breaks with `AttributeError`/`TypeError` unrelated to deadline logic; and because it bypasses `request.get`, a regression in how the handler computes/passes the timeout budget into `_flare_replay` would not be caught | drive the case through `_post_v1` with a redirecting fixture URL and a short `maxTimeout`, or populate the stub with the same handler double used by the other replay tests.

P2 | tests/test_flaresolverr_compat.py:641 | Hit-count assertions on the shared `seen` list (`n+2`, `n+3`, `n+4`) encode incidental probe-cache behavior | The `"0"` and `0` steps assume the probe result cached by the earlier `"false"` call stays valid (message even says 探测走缓存), while `"false"` itself assumes it does not; any change to cache key/TTL or to probe policy makes these fail with a message blaming `returnOnlyCookies` parsing while parsing is actually correct | assert the observable outcome per request (response empty vs contains the page) and, where replay count matters, use a fresh URL per case or clear the cache explicitly instead of chaining relative counts.

P2 | tests/test_flaresolverr_compat.py:591 | Exact `set(c) == {"name","value","domain","path","expires","httpOnly","secure","sameSite"}` equality on `solution.cookies` entries | Adding any harmless additive field (e.g. `hostOnly`) will fail the test even though the security intent is only that the internal `delete` tombstone marker not leak | keep the exact-set pin only if the shape is a frozen public contract; otherwise assert the required keys are present and `"delete" not in c` explicitly, which tests the stated intent without forbidding additive fields.

VERDICT: PASS
