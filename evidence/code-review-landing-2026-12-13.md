# 独立复审：站点线上验收工具与头部可访问性修复（2026-12-13）

- 复审方式：独立子代理（只读、有罪推定），两轮。
- 对象：`site/scripts/live-e2e.mjs`、`site/scripts/load-test.mjs`、`site/scripts/serve-static.mjs`、`site/scripts/verify-site.mjs`（axe 口径）、`site/components/SiteHeader.tsx` 与 `site/package.json` 差异、证据 JSON 一致性。

## 第一轮（Request Changes）

| 级别 | 发现 | 处置 |
|---|---|---|
| Critical | `320-light` 截图实为暗色：ThemeScript 优先读 `localStorage.cf-theme`，`emulateMedia` 被此前主题切换用例写入的 dark 覆盖；截图名与内容不符且已写入交付物 | 每张截图独立 context + `addInitScript` 钉住 `cf-theme`，拍前断言 `dataset.theme` 等于期望值，不符即记失败且不落盘；context 在 `finally` 关闭 |
| Required | 证据文件名硬编码日期 | 由运行时日期生成默认文件名 |
| Required | 证据内截图路径为本机绝对路径 | 改为仓库相对路径 |
| Required | axe 标签集漏 `wcag21a`（漏 `label-content-name-mismatch`，正是头部图标按钮的作用面） | `live-e2e.mjs` 与 CI 门禁 `verify-site.mjs` 同步补 `wcag21a` |
| Required | `serve-static` 前缀守卫缺目录分隔符（`out` 与 `out2` 同前缀可越界） | 改为 `file === ROOT || file.startsWith(ROOT + sep)`；`decodeURIComponent` 非法输入 400；绑定 `127.0.0.1` |
| Suggestions | 视口矩阵缺 640/641 断点；header 断言口径；axe 源 CWD 相对；证据目录预创建；压测 timeout 归类与 res error；p99 取值 | 全部采纳 |

## 第一轮暴露的真实缺陷（已修）

补 `wcag21a` 后，线上 14 路由均报 `label-content-name-mismatch`：语言切换（可见 `EN`/`中`，aria-label `English`/`中文`）与 GitHub（可见 `GH`，aria-label `GitHub`）两个图标按钮的可访问名称不含可见文本。修复为「可见文本 — 说明」命名（`SiteHeader.tsx`），本地 `verify:site`（口径已同步补 `wcag21a`）0 违规，Playwright 46/46 无回归。

## 第二轮（Approve）

复审逐项复验：截图改为真·浅色（肉眼确认）、日期运行时生成、证据 JSON 无本机路径、axe 标签两处一致、本地 axe 0、相邻用例不依赖旧 label 文本；`node --check` 与 `eslint` 四脚本通过。唯一附带条件：部署新版后重跑 `test:live` 覆盖旧的预期失败证据——已执行。

VERDICT: PASS（第二轮 Approve；附部署后重跑条件已满足）
