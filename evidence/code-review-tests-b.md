# 独立代码复审

- generated_at: 2026-12-29T22:14:45
- duration_sec: 231.5
- diff_bytes: 26962
- untracked_included: (none)
- exit_code: 0

---

P0: none
P1: none

P2 | tests/test_flaresolverr_compat.py:931 | The HTTPError-timeout injection matches any `_read_bounded` call receiving an HTTPError whose URL is `target + "/status-404"`, not specifically the replay stage; the probe request hits the same URL first and produces the same HTTPError type. | If the probe handles/short-circuits the 404 via `_read_bounded`, the injected timeout fires in the probe; the test then passes even if `_flare_replay`'s HTTPError branch regresses back to a 500 internal, so the claimed "回放 404" fix is not actually pinned. | Force the replay stage in this test (patch `_probe_for_route` to return None, as in the ghost-session test), or count/assert that `_flare_replay` actually issued the 404 request before asserting the envelope.
P2 | tests/test_flaresolverr_compat.py:886 | The HTTPS peer-check test calls `lsock.accept()`/`recv()` only after `_post_v1` returns, so in the regression case (check after TLS wrap) the client blocks inside the TLS handshake while the test thread is still blocked in `_post_v1`; `accept()` is never reached and no ClientHello is ever observed. | With the check moved after handshake, the test hangs until the request's default `maxTimeout` (~60s) then fails on the message assertion, and the comment "这里会先收到 ClientHello 字节" is false; on slower CI this reads as a hang rather than a clear regression. | Set a short `maxTimeout` (e.g. 2000) on this request and run `accept()` + `recv()` in a helper thread (or accept before calling `_post_v1`) so a ClientHello is captured immediately and the regression fails fast.
P2 | tests/test_flaresolverr_compat.py:93 | The new tombstone/delete tests only exercise exact `(name, domain, path)` matches; there is no negative case where a `Max-Age=0`/expired cookie with a different path (e.g. `Path=/app`) or non-matching domain must leave an existing cookie alone. | An implementation of `merge_cookie_lists`/`update` that deletes by `name` only would pass all current assertions while wrongly dropping e.g. the `Path=/` cookie when a site expires `Path=/app`, silently logging users out on other paths. | Add assertions that `Max-Age=0; Path=/app` does not remove a `Path=/` cookie (and that a delete for a non-existent cookie does not insert an empty/tombstone entry into the snapshot).
P2 | tests/test_flaresolverr_compat.py:626 | The expected `seen` counts for `"0"` (`n + 3`) and `0` (`n + 4`) depend on the probe cache populated by the earlier `"false"` request still being valid across the intervening `returnOnlyCookies=true` requests (per the inline comment "探测走缓存"). | If the probe cache TTL is short or CI slowness/interleaving causes the `"0"` request to re-probe, `len(seen)` becomes `n + 4` and the subsequent assertion cascades into a failure unrelated to the parsing behavior under test. | Make the test independent of cache lifetime: clear/pre-seed the probe cache explicitly for each sub-case, or assert on replay-only hits (or per-request deltas with cache state forced) rather than on a count that assumes the cached probe entry survives.

VERDICT: PASS
