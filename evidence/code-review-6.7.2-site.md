# 独立代码复审

- generated_at: 2026-12-12T17:49:57
- duration_sec: 231.0
- diff_bytes: 50041
- untracked_included: (none)
- exit_code: 0

---

P0: none

P1: none

P2 | site/components/MetricCountUp.tsx:56 | the count-up `requestAnimationFrame` loop is never cancelled — the effect cleanup only disconnects the IntersectionObserver | navigating away (client-side route change) mid-animation keeps the rAF loop running and calls `setDisplay` on an unmounted component for the remainder of the 600ms | store the rAF id in a ref and `cancelAnimationFrame` it in the effect cleanup.

P2 | site/components/MetricCountUp.tsx:44 | the layout effect unconditionally rewrites the displayed value to `format(0)` on mount, but the only path back to the real value is a ≥40% IntersectionObserver hit | if the callback never fires (metric inside a container that is zero-height/hidden at hydration, or IO is unavailable and `new IntersectionObserver` throws in the effect), the page permanently renders a fabricated `0` for latency/QPS metrics while the sr-only text says the real value | only zero the value inside the IO callback, and restore `value` if the effect tears down without having played.

P2 | site/components/MetricCountUp.tsx:33 | `format` rebuilds the string as ``${text} ${parsed.suffix}``, inserting a space that the source value may not have | a value like `99.9%` is rendered as `99.9 %` for the whole animation and then snaps back to `99.9%` at `t>=1`, producing a visible jitter | splice the formatted number into the original string (e.g. `value.replace(match[1], text)`) instead of re-concatenating prefix/suffix.

P2 | site/components/CodeBlock.tsx:23 | `legacyCopy` appends a textarea to `document.body`, calls `textarea.select()` and removes it, which steals focus and leaves focus on `<body>` afterwards | a keyboard user whose clipboard API call was denied (non-secure origin/denied permission) presses Enter on the copy button and loses their tab position, having to re-tab through the page | capture `document.activeElement` before selecting and restore focus to the button after `removeChild`.

P2 | site/components/SceneLink.tsx:33 | the benchmark-id → scene-node mapping is duplicated from `WALL_NODES` in SceneShell.tsx:29 | renaming/adding a benchmark id in one place leaves the table-to-scene highlight silently broken (rows simply never highlight) with no test or type error | export the mapping from SceneShell and derive `NODE_FOR_BENCHMARK` from `WALL_NODES`.

P2 | site/components/PipelineStepper.tsx:40 | `stages[active].name` (and the `aria-pressed` row) assume a non-empty array | an empty `stages` array from content/config throws a TypeError during render and takes out the whole page via the error boundary | return `null`/static fallback when `stages.length === 0`.

VERDICT: PASS
