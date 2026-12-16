# 独立代码复审

- generated_at: 2026-12-16T18:55:41
- duration_sec: 170.7
- diff_bytes: 14887
- untracked_included: (none)
- exit_code: 0

---

P0: none

P1 | site/scripts/live-e2e.mjs:143 | `fetchStatus` passes a single `AbortSignal.timeout(10_000)` inside `init` to `fetchWithRetry`, and the same (eventually aborted) signal is reused on every retry attempt | after attempt 1 times out at ~10 s the signal is permanently aborted, so attempts 2–4 reject immediately with AbortError; the retry never rescues the timeout case it was added for and instead adds 0.8+1.6+2.4 s of dead sleeps per probe (the favicon loop's 5 outer attempts multiply this to ~70 s) | create the timeout signal per attempt inside `fetchWithRetry` (e.g., take `timeoutMs` and build `AbortSignal.timeout(timeoutMs)` in each `try`), and only sleep/retry on retriable network errors rather than any thrown exception.

P2 | scripts/site-http-matrix.mjs:59 | The header parser stores values in a `Map` via `set`, so duplicate header lines (e.g., two `cache-control` values) collapse to the last one; the asset check at ~line 124 only logs `cache` into `detail` and never asserts it | a regression that re-introduces stacked `Cache-Control: public, max-age=0, must-revalidate` + `max-age=31536000, immutable` on `/_next/static/*` would be recorded as one plausible-looking value and pass all checks — the evidence artifact cannot prove the fix it accompanies | accumulate values per header name (e.g., array or joined list with a count), and add an asset assertion that fails when more than one `Cache-Control` value is emitted or when it differs from the expected immutable policy.

P2 | scripts/site-http-matrix.mjs:137 | "404 language link" only asserts that some `<a hreflang="zh-CN|en" href=…>` exists while `detail` hard-codes `falls back to locale home`; the companion `missingChrome` test matches the bare substring `theme` anywhere in the HTML | a 404 page whose language link points back to the missing route (or any non-home URL) still passes, and `themed=true` is logged even if only a `theme-color` meta or a `ThemeToggle` script string is present | extract the anchor's href and assert it equals `base + '/en/'` or `base + '/'` as appropriate, check for the actual theme toggle control rather than the word "theme", and derive `detail` from the computed booleans.

P2 | scripts/site-http-matrix.mjs:38 | The retry loop only fires when `curl` exits non-zero (transport failures); HTTP-level transient responses (429/5xx from the Pages edge) make curl exit 0 and are recorded as hard failures on the first attempt, and transport retries have no backoff | a transient 503/429 during an edge hiccup fails evidence generation even though one retry would succeed, while six back-to-back retries hammer the edge during a reset | also retry (bounded, with backoff) when the parsed status is `>= 500` or `429`, and add a short delay between transport-failure retries.

P2 | site/tests/content/cache-headers.test.mjs:28 | The negative path mutates the generated file with a literal `headers.replace('  ! Cache-Control\n', '')` and the positive `gen-csp.mjs` run asserts only `status === 0`, discarding stdout/stderr | if generator indentation changes, `replace` silently no-ops, `check-csp` still exits 0, and the test fails at `assert.equal(bad.status, 1)` with no diagnostic; a real `gen-csp` failure surfaces only as `0 !== 1` | assert the replacement actually changed the string before re-running `check-csp`, include `stdout`/`stderr` in failure messages, and assert the `! Cache-Control` detach appears before the `Cache-Control:` set line.

VERDICT: FAIL
