# 独立代码复审

- generated_at: 2026-12-30T08:37:48
- duration_sec: 208.7
- diff_bytes: 5188
- untracked_included: (none)
- exit_code: 0

---

P0: none
P1: none
P2 | tests/test_flaresolverr_compat.py:634 | Changing `len(seen) == n` to `n + 1` removes a direct check that no replay happened; the single allowed request could be the new probe or a stray replay, and the test never distinguishes them. | A regression that skips the probe and still replays would also satisfy `n + 1` while returning an empty response, so this case would stay green. | Track `_probe_for_route` invocations separately and assert `probe == 1` and replay count is zero, or stub the probe out and assert `seen` does not grow.
P2 | tests/test_flaresolverr_compat.py:1017 | The new unprotected `returnOnlyCookies` assertion allows `len(seen) in (before, before + 1)`, but claims “不得回放”; with a probe-cache hit, one replay also falls inside that range. `solution["response"] == ""` cannot catch it because `returnOnlyCookies` intentionally blanks the response. | If the implementation regresses to replaying after a cache hit while still clearing the response, this test passes. | Force a cache miss with a unique path/query or spy on probe versus replay and assert zero replay requests explicitly.
VERDICT: PASS
