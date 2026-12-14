# 独立代码复审

- generated_at: 2026-12-14T07:49:11
- duration_sec: 680.5
- diff_bytes: 71952
- untracked_included: (none)
- exit_code: 0

---

P1 | site/components/SiteHeader.tsx:89 | `withBasePath()` is now applied to `languageTarget(locale, pathname)`, but `pathname` comes from `usePathname()`, which returns the browser path *including* `basePath` after hydration; `languageTarget` was not changed to strip it, so its result already carries the deploy prefix and `withBasePath` adds it a second time | On the GitHub Pages deploy, a user on `/CF-Bypass-Research/docs/` clicks the language toggle and lands on `/CF-Bypass-Research/CF-Bypass-Research/en/docs/` → 404; the same prefixed `pathname` also makes the mobile-nav `aria-current={pathname === path ? "page" : undefined}` (line ~120) never match, so no active-page state. `npm run test:basepath` cannot catch either, because it only scans `href` attributes in the server HTML, not post-hydration values | Normalize once: `const p = BASE_PATH && pathname.startsWith(BASE_PATH) ? pathname.slice(BASE_PATH.length) || "/" : pathname;` and use `p` for `languageTarget`/`aria-current`, keeping `withBasePath` only at the href; add a hydrated check (or a click on the language link) to the basepath gate.

P1 | site/scripts/check-basepath.mjs:46 | The gate rebuilds with `NEXT_PUBLIC_SITE_URL=https://ci.cf-solver.dev/CF-Bypass-Research`, i.e. a URL with a path. The README hunk this diff deletes states `check-env` rejects a path inside `NEXT_PUBLIC_SITE_URL`, and the new README text claims the guard now only rejects *disagreement* — but no change to `scripts/check-env.mjs` (or `verify:out`) is included in this diff | If the build-time guard still rejects any path (its state at HEAD), the new `Base-path deployment check` step dies at `npm run build` (exit 1) on every CI run and the gate never actually follows a link; conversely if the guard was updated earlier, the README's next row is the stale one | Land the `check-env`/`verify:out` change in the same commit as the docs and the gate, or make `check-basepath` pass an origin-only URL plus a separate canonical origin.

P2 | site/README.md:46 | README documents `npm run test:load` as “6000 requests / 32 concurrency”, but `scripts/load-test.mjs` defaults to `TOTAL = 4000` and `package.json` passes no arguments | The resulting `evidence/site-loadtest-*.json` records `requests: 4000` while the acceptance doc it is cited from claims 6000, so the evidence does not match its description | Pass `6000 32` in the `test:load` script or correct the README.

P2 | site/scripts/button-matrix.mjs:17 | The report is written to `../../evidence/button-matrix-<date>.json` but only `SHOTS` is `mkdirSync`'d; `live-e2e.mjs` does create `dirname(JSON_OUT)` | On a checkout with no `evidence/` directory, all six controls execute and then `writeFileSync(EVIDENCE)` throws `ENOENT` after `browser.close()` — the run produces no JSON and exits through an unhandled rejection instead of `report.ok`; a thrown locator error mid-run likewise discards the partial report | `mkdirSync(dirname(EVIDENCE), { recursive: true })` before writing and wrap the control blocks in `try/catch` so a report is always emitted.

P2 | site/README.md:85 | The Environment table now contradicts itself: `NEXT_PUBLIC_SITE_URL` is still “origin only (no path)”, while the `SITE_BASE_PATH` row (line 87) says the guard accepts the URL's path when it matches the prefix, and `check-basepath` depends on that | An operator following the `NEXT_PUBLIC_SITE_URL` row builds the Pages deploy with an origin-only URL, so canonical/hreflang/OG/sitemap point at the domain root instead of `/CF-Bypass-Research` — exactly the state `npm run test:basepath` is written to reject (and a deploy where CI does not run that gate would ship it) | State one rule in both rows (origin, optionally followed by the matching base path) and align it with the actual guard.

VERDICT: FAIL
