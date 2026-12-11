# 独立代码复审

- generated_at: 2026-12-11T18:05:54
- duration_sec: 851.9
- diff_bytes: 13575
- untracked_included: (none)
- exit_code: 0

---

P1 | site/tests/e2e/site.spec.ts:228 | the "returns to copy label" assertion uses `/复制/`, which also matches `已复制`, and the initial assertion on line 223 has the same problem (it would pass even if the button were stuck in the copied state) | the label could never revert after the timeout and this test would still pass instantly, so the state machine it claims to cover is untested and CI gives false confidence | use `toHaveText('复制', { exact: true })` (or `/^复制$/`) for both assertions and let the 4s timeout actually exercise the revert; also assert the `已复制` state is not present before the click.

P2 | site/tests/e2e/viewport.spec.ts:103 | the safe-area test unconditionally opens a CDP session and sends `Emulation.setSafeAreaInsetsOverride` | on any Firefox/WebKit project in the Playwright config (or an older Chromium that lacks this override), `newCDPSession`/`send` throws and the whole suite fails with a protocol error unrelated to CSS | gate with `test.skip(({ browserName }) => browserName !== 'chromium', ...)` and detect `setSafeAreaInsetsOverride` support before sending.

P2 | site/scripts/ui-shots.mjs:78 | the scene control is selected by hard-coded index `.nth(2)`, and the script has no try/finally around `browser` | if the scene renders fewer than three controls or their order changes, `click()` times out and the process dies mid-run with a headless Chromium left running and no summary output | select by role/name or a stable `data-*`/`aria-label`, and wrap the run in `try { ... } finally { await browser.close(); }`.

P2 | site/scripts/ui-shots.mjs:66 | the theme loop seeds `localStorage.cf-theme` but never verifies the page actually applied it before capturing | if the storage key or inline theme bootstrap changes, the "light" images are silently identical duplicates of the dark ones and the human-reviewed evidence is wrong while the script still exits 0 | after each `goto`, assert `document.documentElement.dataset.theme === theme` (or the real theme source) and count a failure otherwise, including the theme name in the filename check.

P2 | site/scripts/check-bundle.mjs:32 | the 3D/initial split is a bare substring match for `WebGLRenderer` with no sanity check on the result | if minification/splitting changes so no chunk contains the literal (e.g. three re-exported through a shared chunk), `threeChunkGzipBytes` silently becomes 0 and the large initial budget absorbs it — or an eagerly loaded vendor chunk is misclassified as lazy, hiding a real first-visit regression | assert `threeChunkGzipBytes > 0` and print the matched chunk filenames in the report so a misclassification is visible; consider reading the Next build manifest for the true dynamic chunk instead of content sniffing.

P2 | site/tests/e2e/site.spec.ts:219 | the test is named "…and announces it" but only checks visible text; no live region/`role="status"` or `aria-live` update is asserted | a screen-reader announcement could be removed and the test would still pass, leaving the accessibility claim in the test name unverified | assert the announcement element (e.g. its `role`/`aria-live` and text content) transitions when the button is clicked.

VERDICT: FAIL
