# 站点四轨验收闭环 site-2026-12-15

基线：`7dad27e` 之后的设计/架构批次。
代码提交：`7b7380a`（全路由截图与 320 溢出修复）、`29375d7`、`704e81f`、`d18c60d`、`d18c60d`（独立复审 P1/P2 收口）。
部署：gh-pages `8f4d506`（导出 `d18c60d`）。

## 变更

- 全站 14 路由 × 4 视口 × 双主题截图矩阵（116 张）；发现并修复 changelog 卡片在 320px 被长 token 撑出容器。
- Docs 的 cf_clearance 复用段落独立成节（新增“凭据复用/Clearance reuse”标题），消除无标题孤立段落。
- E2E 新增 320 全路由与 200% 根字号回归；`verify:site` 的 forced-colors / contrast-more 扩到全部 14 路由。
- 线上 E2E 扩到复制（内容精确比对）、FAQ、页脚、CTA、场景按钮、移动菜单真实点击。
- 验收汇总加入新鲜度门禁：`code_sha`/`export_sha`/`deploy.gh_pages`/`docs/facts.json@code_sha`/未提交生产改动/审查覆盖，旧汇总直接红。
- site-ci 取 50 深度历史并 fetch gh-pages，供 SHA 校验。

## 验证

- 本地：typecheck/lint、content 22/22、build、CSP 17 文件 18 hash、tokens 39 文件 0 硬编码、contrast、SEO 18 行、bundle 203,799 + 243,420 + 7,575 B。
- Playwright **54/54**；verify:site 14 路由 axe 0 + forced-colors/contrast-more 全路由；matrix 6/0；basepath 14 页 27 链 0 失败。
- 压测 6000 请求 / 32 并发：0 错误、2,333 RPS、p95 20.58ms、p99 27.48ms。
- Lighthouse 桌面与移动：98–100 / 100 / 100 / 100，LCP 1.2–1.6s、CLS 0。
- 线上 `test:live`：14 路由 / 39 视口 / failures=0，导航、语言、404、主题、步进器、复制、FAQ、页脚、CTA、场景、移动菜单全部真实点击通过。
- 独立复审：`review_diff.py --base 7dad27e --paths site`（claude -p），轮次与最终 VERDICT 见 `evidence/code-review-site-2026-12-15-r4.md` 与 workflow_status。

## 回滚

- 代码：`git revert 7b7380a 29375d7 704e81f`（按实际失败范围）。
- 部署：gh-pages revert `8f4d506`，或对 `654b2a3`/`d18c60d` 重跑 `scripts/deploy-gh-pages.ps1`。

## 附件

- `evidence/site-acceptance.json`（四轨汇总，含新鲜度字段）
- `evidence/site-ui-acceptance.json`、`plans/证据/site-v2-2026-12-14/`
- `evidence/live-e2e-2026-12-15.json`
- `evidence/code-review-site-2026-12-15-r4.md`
