# 独立代码复审

- generated_at: 2026-12-17T13:37:48
- duration_sec: 90.9
- diff_bytes: 1414
- untracked_included: (none)
- exit_code: 0

---

P0: none

P1: none

P2 | solver/client.py:212 | The new `except (TimeoutError, OSError)` does not cover `http.client.HTTPException` subclasses that `urlopen`/`getresponse()`/`read()` can raise outside the wrapped connection phase (e.g. `IncompleteRead` on a truncated body, `BadStatusLine`/`LineTooLong` from `getresponse()`); the comment claims all post-connect read failures are normalized, but they aren't. | If the solver service closes the connection mid-body (Content-Length not fulfilled), the caller gets an uncaught `IncompleteRead` instead of `SolverClientError`, so `resources/read` falls through to the protocol `-32603` path and operators see an internal error rather than "求解服务不可达". | Widen the handler, e.g. `except (OSError, http.client.HTTPException) as e:` (import `http.client`), or add a second clause, and keep the structured message; note `TimeoutError` is already a subclass of `OSError` in 3.10+ so the tuple entry is redundant.

P2 | solver/mcp_server.py:207 | (Pre-existing behavior now documented by the added comment) A failed `resources/read` returns a JSON-RPC *success* (`ok(...)`) with `contents: []` and a non-standard `error` field, instead of a JSON-RPC error; the comment about `-32603` applies only to non-`SolverClientError` exceptions. | An MCP client that only inspects `result.contents` per the MCP `resources/read` schema will see an empty resource and cannot distinguish "backend unreachable" from "resource is empty", hiding the outage. | Return a proper JSON-RPC error object (or at minimum document/enforce the `error` field at the client contract), or raise/translate to `-32603`/`-32000` on `SolverClientError` so callers see failure explicitly.

VERDICT: PASS
