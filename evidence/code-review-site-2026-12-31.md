# 独立代码复审

- generated_at: 2026-12-31T22:50:53
- duration_sec: 97.6
- diff_bytes: 27017
- untracked_included: (none)
- exit_code: 0

---

P0: none

P1: none

P2 | site/components/BenchTabs.tsx:64 | `const current = tabs[active]` dereferences `current.items` with no guard; `BenchTabs` is exported as a reusable component but assumes a non-empty `tabs` and that the array never shrinks while mounted | If `tabs` is ever passed empty (e.g. benchmark data filter drops every id on a future edit) or shrinks below `active`, the panel render throws `TypeError: Cannot read properties of undefined` and takes down the client subtree after hydration | Return `null`/fallback when `tabs.length === 0`, and clamp `active` (`Math.min(active, tabs.length - 1)` or reset on prop change).

P2 | site/components/BenchTabs.tsx:89 | `onClick={() => setActive(index)}` only updates state, while arrow/Home/End handling is attached to the tablist and resolves focus from `active`; click does not move DOM focus | In Safari (and Firefox on macOS) clicking a button does not focus it, so after clicking a tab, focus stays on the previous element/body, the keydown never reaches the tablist handler, and Arrow/Home/End appear dead until the user Tabs into the tablist | Route click through `select(index)` (or focus the clicked tab in the handler) so click and keyboard paths converge on the same focus state.

P2 | site/components/pages/Benchmarks.tsx:40 | The "scale" tab uses `value: b.value` while the latency tab and fallback use `b.valueMax ?? b.value`, yet both render `display: formatValue(b, locale)` | If any of `tests.python` / `tests.go` / `findings.total` ever carries an interval (valueMax), the bar length is computed from the lower bound while the printed value shows the interval, so bar and label disagree | Use the same `b.valueMax ?? b.value` expression for both bar value and display, or assert/document that scale metrics are single-valued.

P2 | site/components/pages/Benchmarks.tsx:66 | The static fallback title carries the "数值越低越好 / lower is better" cue, but the interactive latency tab label ("求解延迟（秒）") drops it, and the same bar visual now alternates between lower-is-better (latency) and higher-is-better (scale) | After hydration the guidance disappears; a reader comparing bars across tabs can read a long latency bar as an improvement | Keep the direction hint in the latency tab label (or a per-tab caption) so each panel states its polarity.

P2 | site/components/BenchTabsShell.tsx:24 | The dynamic `import("@/components/BenchTabs")` has no `.catch`, so a failed chunk fetch is an unhandled rejection | Concrete failure: a user holding HTML from before a deploy requests the old chunk hash, gets a 404, sees the console error/unhandled rejection and is silently left on the static chart with no retry or telemetry | Add a `.catch` that logs (or reports) and either retries once or deliberately keeps the fallback with a clear comment that this is the designed degraded state.

P2 | site/components/Related.tsx:32 | Internal navigation uses a raw `<a href>` instead of `next/link` | Clicking any "Related pages" link triggers a full document reload (losing client state, re-fetching the shell) instead of client-side transition with prefetch, unlike the rest of the site's navigation | Use `next/link` with the same `withBasePath(...)` href.

P2 | site/app/globals.css:5 | The token block comment still claims the `oklch()` values "round-trip to the original hexes exactly (per-channel delta 0)", which is no longer true after this palette retune (hues shifted from ~176/293 to ~82/215) | A future maintainer comparing the tokens to the legacy hex palette will trust the comment and mis-reason about color parity when debugging theme/contrast regressions | Update or remove the comment to describe the palette source and how the new values were derived.

P2 | site/package.json:38 | Both `motion` and `framer-motion` 15.1.0 are declared as direct dependencies although `motion/react` re-exports `framer-motion`, which already pins it exactly | If someone later bumps only `framer-motion`, npm resolution conflicts with `motion@15.1.0`'s exact pin, or the two copies drift and duplicate the animation runtime in the bundle | Declare only `motion` (the import surface actually used: `motion/react`) and drop the redundant `framer-motion` entry.

VERDICT: PASS
