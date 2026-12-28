# 独立代码复审

- generated_at: 2026-12-29T03:28:57
- duration_sec: 291.7
- diff_bytes: 49899
- untracked_included: (none)
- exit_code: 0

---

P0: none

P1: none

P2 | tests/test_flaresolverr_compat.py:270 | `flare_server` fixture (and the duplicated copy in `test_request_get_ssrf_guard_blocks_private_target`, ~:875) mutates `service.Handler.solver/token/router/flaresolverr_token` and starts the server *before* entering the `try/finally`; if `_make_server`'s health-wait assert or `service.Server(...)`/`Thread.start()` raises, the restore and `solver.close()` never run | e.g. an `OSError` binding the server leaves `service.Handler` pointing at the test solver with `token="test-token"` and a leaked solver worker thread for the rest of the process, so later tests in `test_service.py`/`test_flaresolverr_compat.py` authenticate against and route through the leaked instance and fail for unrelated reasons | set those attributes via `monkeypatch.setattr(service.Handler, ...)` (auto-restored at teardown even on setup failure), create/close the solver inside the `try/finally`, and factor the duplicated fixture body into one helper so both tests use it.

P2 | tests/test_strategies.py:515 | The test no longer pins `wait=45.0` and instead relies on `PydollBackend`'s constructor default while asserting exact `rec["wait"] == approx(35.0)`; its docstring claims "默认 wait=45" but nothing in the test verifies the default | if the default `wait` is later lowered (say 30s), nav wait becomes 20s and this test fails with the message "导航等待 20.0s 应扣掉 COOKIE_GRACE 的 10s 宽限", blaming the grace logic that is actually correct | pass `wait=45.0` explicitly as before, and add a separate small assertion (or test) on `inspect.signature(PydollBackend).parameters["wait"].default == 45.0` if the default contract itself is meant to be guarded.

P2 | tests/test_flaresolverr_compat.py:70 | `FlareSessionStore` is exercised only single-threaded, even though the compat layer serves it from `ThreadingHTTPServer` (overlapping `sessions.*` and `request.get` calls for the same session) | a lost-update in the `update()` merge (two concurrent replays each merging their own `Set-Cookie`, one overwriting the other's cookies) or a `MAX_SESSIONS` cap overrun from a check-then-insert `create()` would ship silently, since no test ever calls the store from two threads | add a test that runs N threads concurrently doing `update(same_session, [distinct cookies])` and asserts all cookies survive, plus a concurrent-`create()` test asserting `len(names()) <= MAX_SESSIONS`.

P2 | tests/test_flaresolverr_compat.py:636 | Proxy validation is only tested for the request-body `proxy` field; the session-stored proxy path (`sessions.create` with `proxy`, then `request.get` with `session` and no `proxy`) is only exercised with a valid `http://` value | a session created with `proxy: "socks5://…"` or `"ftp://…"` that later needs a replay could bypass both the scheme whitelist and the "回放仅支持 http:// 代理 → 求解前就拒" rule (or fail only after burning a full solve), and the suite would stay green because that combination is never posted | add a test creating a session with a `socks5://`/`ftp://` proxy and a `request.get` using that session (no `returnOnlyCookies`), asserting the error envelope is returned and `router.calls == []`.

VERDICT: PASS
