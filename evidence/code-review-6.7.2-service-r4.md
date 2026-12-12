# 独立代码复审

- generated_at: 2026-12-12T18:52:47
- duration_sec: 594.2
- diff_bytes: 17949
- untracked_included: (none)
- exit_code: 0

---

P0: none
P1: none

P2 | solver/challenges.py:133 | `low.isdigit()` maps *every* numeric Turnstile error-callback code to "configuration error" → `retryable=False`; documented codes such as 300xxx are generic client-execution errors (browser/extension/environment) and 110200 is "unknown error", neither is a sitekey/domain mismatch | a transient widget failure gets marked permanent and the operator is told to re-check the sitekey while retries that would have succeeded are suppressed | whitelist only known sitekey/domain codes as config (or keep 300xxx/110200 retryable) and keep the hint consistent with the classification.

P2 | solver/cfsolve_backend.py:249 | the TRANSPORT test now runs on the full unstructured stderr and *before* the Blocked/Rejected branches; the new `progress` guard only suppresses `"answered http"` | stderr such as "…negotiated TLS… answered HTTP 403 … running its orchestrator" (crash) or "blocked … connection reset by peer" is now reported as retryable `网络错误` instead of crash/Blocked, so operators keep retrying an IP-level block or a killed process | compute the transport match on progress-stripped text (or only when `structured`), and keep Blocked precedence when both markers match.

P2 | solver/cfsolve_backend.py:251 | dropping `"unsupported"` from the page/unsupported branch also removes the actionable "升级 cfsolve" classification for genuine unsupported-page errors | "Error: unsupported challenge version" now falls through to the generic `cfsolve 失败（exit=）` with no hint, losing the upgrade guidance | keep the unsupported branch and instead order the TLS/transport check before it (e.g. match transport first, then `"unsupported"`).

VERDICT: PASS
