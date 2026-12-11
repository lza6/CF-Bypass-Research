# 独立代码复审

- generated_at: 2026-11-30T18:29:21
- duration_sec: 212.9
- diff_bytes: 11453
- untracked_included: (none)
- exit_code: 0

---

P0: none

P2 | solver/service.py:615 | `self._browser_disabled` is first assigned in `start()`, but it is read in the `solve()` admit path (~line 1691) and in `status()` (~line 2038) | constructing a `Solver` and calling `status()` or `solve()` before `start()` (the library direct-call path the new comment explicitly targets) raises `AttributeError` instead of returning a clean status or the intended `SolveError(BROWSER_UNAVAILABLE)` | initialize `self._browser_disabled = os.environ.get("CF_BROWSER_DISABLED") == "1"` in `__init__` instead of (or in addition to) `start()`

P2 | solver/service.py:961 | the wait-timeout hint now claims a request-timeout cap of 300s, but no corresponding change to `_clamp_timeout` (still applied on the router path at ~2810) appears in this diff | if the effective clamp is still 120s, an operator who follows the hint sets `timeout=300`, it is silently clamped, and the identical wait-timeout recurs — the hint misleads instead of helping | confirm the clamp ceiling is actually 300s (and raise it if not), otherwise revert the hint to 120s

P2 | solver/service.py:2811 | the router path now forwards `proxy=req_obj.proxy`, but no router/backend selection change accompanies it in the diff; only the non-router branch enforces the stated "explicit rejection, never silent drop" contract | if the router routes a proxy-bearing request to the browser backend (which only has process-level `--proxy`), the request-level proxy is silently ignored — the exact "caller believes egress changed" failure the new else-branch rejects; if `Router.solve` lacks a `proxy` parameter entirely, every routed call raises `TypeError` | implement proxy-aware backend selection/rejection inside `Router.solve` and add a test covering proxy + browser-backend routing

P2 | solver/service.py:2058 | in browser-disabled deployments `status()` reports `browser_alive:false` and `worker_alive:false` while `state:"ready"` | existing monitors/dashboards keying on the legacy `browser_alive`/`worker_alive` fields will page on a healthy pure-protocol deployment until they learn to check the new `browser_disabled` field | either emit `worker_alive:true`-neutral values in disabled mode (e.g. omit the legacy fields) or bump the status schema version / document the field addition for consumers

P1: none

VERDICT: PASS
