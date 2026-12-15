# 独立代码复审

- generated_at: 2026-12-15T08:37:14
- duration_sec: 827.1
- diff_bytes: 32604
- untracked_included: (none)
- exit_code: 0

---

P0: none

P1 | site/scripts/check-acceptance.mjs:88 | The freshness scope (`PROD_PATHS`) covers only shipping code, not the harness that produces the accepted evidence — `site/scripts/live-e2e.mjs`, `site/tests`, `site/playwright.config.ts`, and `site/package-lock.json` are outside both the `git diff code_sha..HEAD` and the `git status --porcelain` checks | Edit `live-e2e.mjs` in the working tree to skip the new copy/FAQ/footer/CTA/scene assertions, run it, write `evidence/site-acceptance.json` with PASS, then run the checker: it passes because the harness dirtiness is invisible, even though the committed harness would fail — the "self-declared pass cannot land silently" property the script claims is defeated | Add `site/scripts`, `site/tests`, `site/playwright.config.*`, and the lockfile to `PROD_PATHS` (and reject dirty harness paths), or run the harness from the checker itself.

P2 | site/scripts/check-acceptance.mjs:100 | The new checks assume `code_sha` and `deploy.gh_pages` commits are present in the local object DB, but the script never fetches them and reports `execFileSync` failures as summary defects | In a normal `actions/checkout` shallow clone (fetch-depth 1) or a checkout without a local `gh-pages` ref, every run fails with "code_sha is not in this checkout" / "deploy.gh_pages not in history" no matter how fresh the evidence is, so operators regenerate valid evidence repeatedly | Fetch `--unshallow` and the `gh-pages` ref in site-ci (or inside the script), and emit a distinct "checkout lacks history" diagnostic instead of blaming the summary.

P2 | site/scripts/live-e2e.mjs:302 | `page.waitForFunction(fn, { timeout: 5_000 })` passes the object as the *function argument*; the signature is `(pageFunction, arg, options)`, so the 5 s timeout is never applied | If the copy button label never changes, the wait blocks for the default 30 s before being swallowed by `.catch()`, and the options object is serialized into the page for nothing | Call `page.waitForFunction(fn, undefined, { timeout: 5_000 })`.

P2 | site/scripts/live-e2e.mjs:330 | `[href^="/"]` also matches protocol-relative URLs (`//host/...`), which pass the `startsWith(`${basePath}/`)`/`startsWith('/')` assertions, and `fetchStatus` then requests that host | A footer or CTA link written as `//example.com/x` is certified as an internal, 200 link and CI makes a cross-origin request, so the "prefixed/internal" guarantee is meaningless for it | Use `[href^="/"]:not([href^="//"])` and additionally assert `new URL(href, BASE).origin === new URL(BASE).origin`.

P2 | site/scripts/ui-shots.mjs:24 | The screenshot matrix is a hand-maintained copy of the route list while the e2e tests derive routes from `PAGES`, so the two gates drift | Adding a page to `content/site` updates `robustness.spec.ts` automatically but `ui-shots` never captures it, leaving the manual review evidence and the new H1/overflow checks blind to the page | Import `PAGES` and derive the page list the same way the test does.

P2 | site/scripts/verify-site.mjs:133 | `modePage.route('**/axe.min.js', …)` is registered inside the per-route loop; expanding from 2 routes to all `ROUTES` multiplies handlers on a single page | Every navigation stacks another handler (newest shadows earlier ones), so a mode page accumulates dozens of routes and behavior depends on registration order | Register the axe route once after `newPage()`, outside the loop.

VERDICT: FAIL
