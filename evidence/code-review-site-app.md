# 独立代码复审

- generated_at: 2026-12-14T09:40:55
- duration_sec: 468.4
- diff_bytes: 28981
- untracked_included: (none)
- exit_code: 0

---

P0: none
P1: none

P2 | site/components/Reveal.tsx:19 | the stagger is emitted as `animation-delay` on a scroll-driven animation; progress timelines don't advance with wall-clock time, so a time-based delay is not honoured (and `both` fill keeps the `opacity:0` first keyframe for any subject whose `view()` timeline is inactive, e.g. an element that never intersects/clips inside a container) | `delay` becomes a silent no-op (all blocks rise together), and content in a non-intersecting container stays invisible | express the offset via `animation-range: entry <delay>% entry 40%` (or drop the prop), and keep the static `opacity:1` path for the inactive-timeline case.
P2 | site/components/SiteHeader.tsx:18 | `stripBasePath` matches a raw string prefix, while `withBasePath` correctly requires a `${BASE_PATH}/` segment boundary | any pathname that merely shares the prefix (e.g. `BASE_PATH="/cf"`, route `/cfa/`) is sliced into a bogus path, giving a wrong language target / `aria-current` | use `path === BASE_PATH || path.startsWith(BASE_PATH + "/")` as in `withBasePath`.
P2 | site/lib/paths.ts:9 | `withBasePath` assumes `BASE_PATH` starts with `/`; otherwise it returns a document-relative value | if `NEXT_PUBLIC_BASE_PATH` is supplied directly by CI/deploy env without the leading slash (the config-level `SITE_BASE_PATH` is validated by Next, the public var is not), every link becomes relative and `/x/docs/` resolves to `/x/docs/docs/…` | normalize with a leading `/` or throw when the value is not absolute.
P2 | site/app/(en)/en/layout.tsx:14 | the icon URL is hand-prefixed with `BASE_PATH` but resolved against `metadataBase` built from a different env var (`SITE_URL`); the two can disagree | a project-page deploy that sets `NEXT_PUBLIC_SITE_URL=https://user.github.io/CF-Bypass-Research` (the natural value) produces `…/CF-Bypass-Research/CF-Bypass-Research/favicon.svg` → icon 404; setting it origin-only leaves canonical/JSON-LD URLs without the subpath | derive icon/canonical URLs from one source, strip an already-present prefix in `withBasePath`, and assert `SITE_URL`/`BASE_PATH` consistency in `check-basepath.mjs`.
P2 | site/app/globals.css:281 | `@media (max-width: 640px) { .scene__labels { display: none } }` is not scoped to `.scene--static` | if the interactive scene still renders at ≤640px, its node names (which live only in this HTML overlay, not in the canvas/SVG) vanish with no replacement, so phone users lose the pipeline explanation | scope the rule to `.scene--static .scene__labels` or render the names inside the SVG/canvas for the interactive scene.

VERDICT: PASS
