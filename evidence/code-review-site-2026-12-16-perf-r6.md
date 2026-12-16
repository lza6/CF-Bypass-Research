# 独立代码复审

- generated_at: 2026-12-16T20:37:26
- duration_sec: 547.0
- diff_bytes: 27424
- untracked_included: (none)
- exit_code: 0

---

P0: none
P1: none

P2 | site/scripts/live-e2e.mjs:44 | `fetchWithRetry` sleeps `800 * attempt` ms after the *last* failed attempt before throwing, and the favicon probe nests this 4-attempt helper inside its own 5-iteration loop; default `timeoutMs = 0` also disables any timeout, so a hung socket never reaches the retry path. | A flaky favicon endpoint costs up to 20 requests and ~20s+ of pure backoff (each terminal failure wastes one 800ms×attempts sleep), and a stalled connection blocks the live run indefinitely. | Skip the sleep when `attempt === attempts`; give the helper a default timeout (e.g. 10s) instead of 0; collapse the favicon probe to a single retry layer (or pass `attempts = 1` from the already-looping caller).

P2 | site/scripts/gen-llms.mjs:56 | Link labels come from `title.split(/\s+[—|]\s+/)[0]`, with no test asserting they are meaningful or distinct, and `decodeEntities` only covers five entities. | If any page title uses the site name first (`CF Solver — <page>`), every bullet in `llms.txt` collapses to the same label "CF Solver", degrading the entire machine-readable surface; a numeric entity like `&#x2014;` leaks verbatim into a label. | Take labels from an explicit per-page content map (already in `content/site.ts`) instead of title heuristics, or at minimum assert non-empty/distinct labels in `check-out`; decode generic `&#x…;`/`&#…;` entities.

P2 | site/scripts/gen-llms.mjs:1 | The new build-critical generator has no fixture test, while `check-out`'s llms assertion compares against the same sitemap the generator copied from (plus the sitemap/robots links), so wrong labels, ordering, or duplicate entries cannot be caught. | A regression in `pageLabel`/`stripBase` (e.g., a future title-template change) would ship a malformed `llms.txt` while every existing gate stays green. | Add a `tests/content/llms.test.mjs` fixture (minimal `out/` + sitemap, including a basePath-prefixed `SITE_URL`) asserting generated bullets, stripped base path, and exit-1 paths; extend `check-out` to assert noindex routes like `/styleguide/` are absent.

P2 | site/scripts/check-out.mjs:122 | The llms gate only checks set membership of `https?://` links and anchors (`^# CF Solver`); it never checks that `llms.txt` contains no placeholder origin (the "no /:3000" assertion is described for HTML/JSON artifacts) and never verifies label count matches link count. | Running `npm run gen:llms` standalone without `NEXT_PUBLIC_SITE_URL` writes `http://localhost:3000/...` links into `out/llms.txt`; if the placeholder-origin scan does not include `llms.txt`, such URLs pass this block (failing, if at all, only via unrelated scans). | Reject non-production origins in `llms.txt` explicitly (or make `gen-llms` refuse to default to localhost outside placeholder builds), and assert every bullet has a non-empty unique label.

P2 | site/tests/content/cache-headers.test.mjs:17 | The test assumes `gen-csp.mjs`/`check-csp.mjs` resolve `out/` from `process.cwd()` (only `cwd: dir` is passed), whereas `gen-llms.mjs` added in the same change resolves `out/` relative to its own script location; the fixture also only feeds the no-script case. | If `gen-csp`/`check-csp` are later aligned with `gen-llms`'s `import.meta.url` pattern, the test stops exercising the temp fixture (fails on missing `dir/out/_headers` or silently audits real `site/out`), and a bug in hash generation for pages with inline scripts is never covered here. | Allow an `OUT_DIR` env override used by both scripts and the test (like `gen-llms` should also accept), and include an inline `<script>` in the fixture to assert the hashed CSP + `_headers` round-trip.

VERDICT: PASS
