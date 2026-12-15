# 独立代码复审

- generated_at: 2026-12-16T06:23:57
- duration_sec: 986.0
- diff_bytes: 27746
- untracked_included: (none)
- exit_code: 0

---

P0: none

P1: none

P2 | site/tests/e2e/site.spec.ts:222 | `expect(canvas count).toBe(0)` right after `waitUntil: "load"` races `SceneShell`'s new 7.5 s ceiling (which is measured from effect mount, not from `load`) | on a slow CI host where the `load` event resolves late (or hydration happens >7.5 s before `load`), the ceiling has already armed the scene, so a correctly-behaving page fails the assertion — an intermittent red gate | assert an explicit state instead of canvas absence (e.g. add `data-armed="…"` to the wall container and check it), or skip the assertion when `performance.timing.loadEventEnd - navigationStart` exceeds the ceiling.

P2 | site/scripts/verify-site.mjs:97 | `settleAnimations` waits on `document.getAnimations()`, but an infinitely-looping animation never resolves, so the 2 s race simply expires and axe still samples an arbitrary frame; and `live-e2e.mjs` (which loads axe and scans too) never got this helper | the contrast flake the comment describes can still fire for looping animations, and can still fire in the live-e2e gate, which is exactly the "contrast failure the settled UI does not have" case | filter to finite animations (`a.effect.getTiming().iterations !== Infinity`) and call the same helper in live-e2e before running axe.

P2 | site/scripts/check-bundle.mjs:46 | `resolveAsset` returns `null` for any `src` that does not contain `/_next/`, and the caller pushes that into `broken`, which exits 1 | adding a legitimate script served from `public/` (analytics, a vendor file, an absolute-URL script) turns the *size* gate into a hard failure with the misleading message "unresolved script" | skip non-`/_next/` sources (or report them as informational) rather than treating them as a broken export.

P2 | site/scripts/check-bundle.mjs:159 | `fontsRawBytes` sums every `.woff2` in the export, unlike the per-route JS/CSS budgets added in the same change | an unused weight/variant, or a font only one route loads, is charged to a budget that claims to represent first-visit cost, so the gate can trip with no user-visible regression | derive fonts from the CSS/HTML a route actually references (or demote it to a trend diagnostic like `cssExportGzipBytes`).

P2 | site/components/SiteHeader.tsx:13 | the normalizations disagree for the root: `clean` maps `/` to `"/"`, while `page.zh.replace(/\/+$/, "")` maps the home entry to `""`, so the home pair never matches the lookup | today the mismatch is masked because the fallbacks happen to be the right destinations, but any change to the home entry (e.g. an `en` home that is not `/en/`, or a new `PAGES` entry keyed at the root) silently sends the language switcher to the locale home instead of the counterpart, with no test covering it | normalize both sides identically (e.g. `const norm = (p: string) => p.replace(/\/+$/, "") || "/"`) and add a unit test for `/` ↔ `/en/`.

VERDICT: PASS
