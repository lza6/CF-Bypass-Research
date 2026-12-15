# 独立代码复审

- generated_at: 2026-12-16T05:31:09
- duration_sec: 1108.4
- diff_bytes: 27640
- untracked_included: (none)
- exit_code: 0

---

## Review

**P0: none**

**P1: none**

**P2 findings**

`P2 | site/components/SiteHeader.tsx:9 | languageTarget now only matches paths that exist in PAGES; anything else silently falls back to the other locale's home | a nested or later-added route (e.g. /docs/install/, a sub-page of the styleguide) loses the user's location when they press EN/中 — the old prefix rewrite kept it | keep the previous prefix rewrite as the fallback and special-case only /404 and /_not-found, instead of falling back to "/" for every unknown path.`

`P2 | site/scripts/check-bundle.mjs:82 | the gate hard-exits when an exported HTML has zero non-nomodule <script src> or zero <link rel="stylesheet">, and marks any src not under /_next/ as "broken" | adding an inline-CSS route or a third-party script URL (analytics, consent) fails the build for a non-regression and the message says "export references are broken" | only treat unresolved local `/_next/` references as fatal and warn/skip for external or intentionally script-less pages.`

`P2 | site/scripts/check-bundle.mjs:150 | the JSON report renames initialJsGzipBytes / cssGzipBytes (and the matching budget keys) to new names, while the comment claims trend continuity with the existing ledger | any consumer, doc, or CI step still reading `initialJsGzipBytes` or `budgets.initialJsGzipBytes` now gets `undefined` and compares nothing, so a size regression can go unnoticed | keep emitting the legacy keys alongside the new ones, or update plans/证据/ui-v1/bundle.json and its consumers in the same change.`

`P2 | site/scripts/verify-site.mjs:97 | settleAnimations awaits `a.finished` for every entry of `document.getAnimations()`, including infinite animations | a single looping/pulsing element (spinner, skeleton, pulse) never resolves `finished`, so every axe scan burns the full 2 s cap — 2 s × routes × 3 emulated modes added to the gate, risking CI timeouts on slower agents | filter with `a.effect.getComputedTiming().iterations !== Infinity` (and skip `playState === "idle"`) before awaiting.`

`P2 | site/tests/e2e/site.spec.ts:221 | the assertion "no canvas right after load" is a wall-clock sample against a fixed 1.5 s arm delay | on a loaded CI runner the roundtrip between the `load` event and `locator.count()` can exceed 1.5 s, so the canvas is already mounted and the test fails although the behaviour is correct | measure inside the page (record `performance.now()` when the canvas mounts via a MutationObserver and assert it is ≥ ~1500 ms after the load entry) instead of sampling once.`

VERDICT: PASS
