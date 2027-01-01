# 独立代码复审

- generated_at: 2027-01-01T11:26:15
- duration_sec: 228.3
- diff_bytes: 62515
- untracked_included: (none)
- exit_code: 0

---

P0: none

P1 | site/components/pages/Benchmarks.tsx:21-34 | Latency weights are computed as `fastest / value` with the no-shield autopass row (0.55 s) setting `latencyMin`, so cfsolve (18.43 s), Camoufox (19.56 s) and turnstile render as ~3 % bars that are visually indistinguishable; the inline comment claims this keeps "fast-side differences readable", which is the reverse of what the ratio does (a linear-to-max ramp gave 0.94 vs 1.00) | On /benchmarks/ the chart that exists to compare cfsolve vs Camoufox now shows both as near-zero stubs while an unrelated auto-pass row owns the full bar, and `bench-tabs.spec.ts` (`latencyScales[0] < 0.1`) locks the distortion in | Either log-scale latency like the "Scale" tab or normalize the latency rows against the slowest value (19.56 s → 100 %, 18.43 s → 94 %) and drop `route.auto.no-shield` from the solve-latency series.

P2 | site/components/BenchTabsShell.tsx:38-59 | `window.setTimeout(load, 800)` is never cleared by the effect cleanup; if the component unmounts while a retry is pending, `load()` still runs and issues a dynamic-import request, with the `alive` guard only suppressing the resulting `setState` | Navigating away from /benchmarks/ within 800 ms of a chunk failure produces a stray chunk fetch after teardown | Keep the timer id and `clearTimeout` it in the cleanup, plus an early `if (!alive) return` at the top of `load`.

P2 | site/tests/e2e/bench-tabs.spec.ts:99-118 | The chunk-failure test asserts the fallback right after `networkidle`, which resolves roughly 500 ms after the last request — before BenchTabsShell's 800 ms retry has fired; it only observes the pre-retry state | If the retry logic were broken (retrying forever, or recovering and swapping in the tabs) this test would still pass because it asserts before the retry request happens | Wait for the retry itself (assert the aborted chunk URL is requested a second time) or advance `page.clock` past the retry delay before asserting `.bench-tabs` stays absent and the static chart remains visible.

P2 | site/scripts/check-seo-freshness.mjs:45-52 | PAGES is scraped out of `content/site.ts` source with `/(\w+):\s*\{\s*zh:\s*"([^"]+)",\s*en:\s*"([^"]+)"/g`, which depends on exact key order, quoting and spacing; a formatter pass or an added field (e.g. `title`) silently empties the map | The anchor check then fails every row with "unknown page", blocking CI for a formatting-only edit in site.ts | Parse the module properly (esbuild/tsx) or move the route table to a JSON/TS module the script imports, and assert the parsed pair count matches the number of PAGES entries.

P2 | site/scripts/live-e2e.mjs:341-349 | The `waitForFunction` compares `panels[0].textContent` against `firstPanelText` captured via `innerText()`, which differ by whitespace normalization, so the "text differs" clause is effectively always true and the wait only checks `panels.length === 1` | The wait resolves after the exit animation even if the click did not change content, so the documented synchronization ("its text differs") is not what is actually verified | Compare normalized text on both sides (`innerText` or collapse whitespace), or drop the text clause and rely solely on the post-wait `switched` comparison.

VERDICT: FAIL
