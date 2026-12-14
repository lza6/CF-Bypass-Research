# 独立代码复审

- generated_at: 2026-12-14T09:33:06
- duration_sec: 132.6
- diff_bytes: 72890
- untracked_included: (none)
- exit_code: 0

---

P0: none

P1 | run.py:461 | 把原来的 `("runtime", [..., "site"])` 拆成 `runtime-go` / `site-app` / `site-tooling` 后，`site/` 变成白名单枚举，`site/package-lock.json`、`site/tsconfig.json`、`site/next-env.d.ts` 以及 site 根目录下的 playwright/lighthouse/eslint/postcss 配置都不在任何领域里；旧写法用整目录 `site` 时是被覆盖的 | 一个 PR 同时改了某个组件和 `site/package-lock.json`（依赖升级/供应链相关）：`site-app` 有 diff 被判 PASS，lockfile 从未进入任何领域的 diff，汇总仍输出 `VERDICT: PASS`，复审门禁给出"已审"的假信号；若只改 lockfile，则全部领域 EMPTY-DIFF 判 NOT-REVIEWED，与实际"有改动"矛盾 | 补上这些根级配置文件，或改为 `("site-config", ["site/package-lock.json", "site/tsconfig.json", "site/next-env.d.ts", "site/playwright.config.ts", ...])`，并在 `scripts/review_diff.py` 侧对比"改动文件集合 − 已覆盖路径"输出未覆盖清单，非空即判 FAIL

P2: none

VERDICT: FAIL
