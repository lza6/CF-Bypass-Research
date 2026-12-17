# 独立代码复审

- generated_at: 2026-12-17T13:43:58
- duration_sec: 57.2
- diff_bytes: 4156
- untracked_included: (none)
- exit_code: 0

---

P0: none

P1: none

P2 | site/tests/content/check-env.test.mjs:30 | The new test only asserts the throwing branch; nothing locks in that `pathPrefix` is normalized to an empty string for root URLs. | The new guard `if (pathPrefix && !envBase)` is correct only if `resolveSiteUrl({ NEXT_PUBLIC_SITE_URL: 'https://example.dev/' })` yields a falsy `pathPrefix`. If that normalization is ever missing/changed so root yields `'/'`, every default production build (root URL, no `SITE_BASE_PATH`) would start throwing "SITE_BASE_PATH is empty" and fail the build. | Add a positive test such as `assert.doesNotThrow(() => resolveSiteUrl({ NEXT_PUBLIC_SITE_URL: 'https://example.dev/' }))` and one for the matching case `{ NEXT_PUBLIC_SITE_URL: 'https://example.dev/repo', SITE_BASE_PATH: '/repo' }` so the guard's boundary is pinned.

P2 | site/scripts/check-env.mjs:46 | `SITE_BASE_PATH='/'` (explicit root) is reduced to `''` by the trailing-slash strip, so with a path URL the new branch reports `SITE_BASE_PATH is empty` even though the operator did set a value. | An operator who exports `SITE_BASE_PATH=/` with `NEXT_PUBLIC_SITE_URL=https://example.dev/repo` gets a message claiming the variable is unset, which misdirects debugging. | Mention the normalized value in the error (e.g. "SITE_BASE_PATH resolves to empty after normalization") or normalize `'/'` to `''` explicitly and treat it as unset before the check.

VERDICT: PASS
