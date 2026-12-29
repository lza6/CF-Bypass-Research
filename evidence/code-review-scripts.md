# 独立代码复审

- generated_at: 2026-12-29T21:36:30
- duration_sec: 313.3
- diff_bytes: 29237
- untracked_included: (none)
- exit_code: 0

---

P0: none

P1: none

P2 | scripts/bp21_tls_ab.py:174 | `check_egress` treats a missing/`None` `health["proxies"]` as an empty proxy list, so with no `--proxy` it returns True ("均为直连") — contradicting its own stated "字段缺失一律 fail closed" rule | Scenario: a service build that doesn't expose `health.proxies` (older/renamed field) actually routes /solve through a proxy; replay runs direct, the obtained `cf_clearance` is bound to the proxy IP, both arms receive a challenge → verdict `same` counted as a paired sample → evidence concludes "未观察到触发条件" | Fix: require `isinstance(health.get("proxies"), dict)` and a list `entries`; return `(False, reason)` when either is absent.

P2 | scripts/bp21_tls_ab.py:181 | Same-egress guard passes when *any* configured proxy matches `--proxy`, and /solve is never told which proxy to use | Scenario: solver configured with `[A, B]`, `--proxy A`, /solve picks B → clearance bound to B's IP, replays via A get 403 in both arms → `same` counted as a pair with `egress_check` reported as passed | Fix: require the solver's proxy set to be exactly the one matching `--proxy` (refuse otherwise), or pass the chosen proxy to /solve and verify it was used.

P2 | scripts/bp21_tls_ab.py:190 | `cookie_header_from` only reads `cookie_list`, while `clearance_len` explicitly anticipates a top-level `cf_clearance`-only response | Scenario: /solve returns top-level `cf_clearance` with no `cookie_list` → arms replay with an empty Cookie header → 403/403 → `same` counted as a paired sample → misleading "no trigger" conclusion (evidence shows `cookie_len: 0`) | Fix: fall back to `cf_clearance=<top-level value>` when `cookie_list` is empty, and/or treat an empty cookie header as solve-failure rather than a valid pair.

P2 | scripts/bp21_tls_ab.py:147 | The `HTTPError` branch assumes the error body is a JSON object; a JSON array/string body makes `body["_status"] = e.code` raise `TypeError` outside any handler | Scenario: solver returns 401 with body `["unauthorized"]` → exception aborts the whole site loop, evidence marked `partial`, exit 3, remaining sites never attempted | Fix: `if not isinstance(body, dict): body = {}` before setting `_status` (mirror the success path's broad guard).

P2 | scripts/bp21_tls_ab.py:171 | `health.get(...)` / `proxies.get(...)` run outside the try block; non-object JSON or a non-dict `proxies` raises `AttributeError` | Scenario: /health returns `[]` or `"proxies": [...]` → traceback and exit 1 (the code documented as "no valid paired sample") instead of preflight refusal 2, with no "拒绝执行" message | Fix: validate `health`/`proxies` shapes inside `check_egress` and return `(False, detail)`.

P2 | scripts/bp21_tls_ab.py:397 | Exit-code contract mismatch: docstring says `0 = 有配对样本且非触发`, but a TRIGGER also exits 0, and the crash code 3 is undocumented | Scenario: `python scripts/bp21_tls_ab.py ... && echo "no trigger"` treats a TRIGGER run as a pass | Fix: align docstring and codes (e.g., document 0 = completed with paired samples, give TRIGGER a distinct code, document 3).

P2 | scripts/bp21_tls_ab.py:117 | `mask_proxy` (unlike `_host_port`) does not prepend `//` for scheme-less input, so `127.0.0.1:10808` masks to `""` | Scenario: `--proxy 127.0.0.1:10808` → dry-run prints "直连" and evidence records `"proxy": "(direct)"` even though tlsab was launched with a proxy | Fix: use the same normalization as `_host_port` (`urlsplit("//" + proxy)` when `"://"` is absent).

P2 | scripts/bp21_tls_ab.py:73 | The proxy URL (which may embed `user:pass`) is passed to tlsab via argv, unlike the cookie which is deliberately routed through a temp file | Scenario: authenticated proxy → credentials visible in `ps`/Task Manager command lines for every replay arm | Fix: pass proxy via env var or a 0600 temp file (same pattern as the cookie), or strip userinfo from argv.

VERDICT: PASS
