# 子路径部署 P0 修复批次收口报告（2026-12-13 晚）

## 1. 任务目标与上下文重建

真实目标：把 12-12 架构审查已诊断、但四类验收全绿掩盖的三类系统性缺陷真正修掉并上线验收——子路径部署链接层（线上全站导航 404）、子页 H1 与正文同权、无 JS 时 Reveal 内容不可见；同时补齐 320 场景标签裁切、指标日期断行、部署脚本 PS5 不可解析，并把"部署形态下的导航"变成门禁。

显式需求：全量落地、真实 E2E、四类验收、独立复审、提交推送、部署热更新、压测、结构化汇总。

隐式需求：不破坏既有 50 条断言与视觉批次；站点零后端约束不变；不引入新框架；所有声明附证据；文档与状态源同步。

非功能：可回滚（e215765 / 80f32f8）、可复跑（test:basepath/test:live/test:matrix）、可维护（单一链接层）、可访问（wcag21a、无 JS 可见）。

## 2. 任务拆解与并行执行

| 子任务 | 角色 | 执行 | 状态 |
|---|---|---|---|
| 链接层修复（L-1） | Builder | 手动实现（单一共享层，无需并行） | Done |
| 部署脚本 BOM（L-6） | Builder | 执行 | Done |
| H1 / Reveal / 场景标签 / 日期（L-2..L-5） | Builder | 执行 | Done |
| 子路径门禁 `test:basepath` + CI | Builder/CI | 写入 site-ci 并跑绿 | Done |
| 线上验收扩展（导航点击 + favicon） | QA | live-e2e 扩展并部署后跑 | Done |
| 回归用例 robustness（4 条） | QA | 新增 + 50/50 | Done |
| 按钮矩阵工具 `test:matrix` | QA | 新增脚本（运行待常规构建） | 工具完成，出证待跑 |
| 独立复审 | Reviewer | 只读子代理（见 §8） | 进行/结论见 §8 |
| 文档与状态 | Scribe | README/CHANGELOG/workflow_status/test_ledger/审查指南回填 | Done |

并行说明：站点构建/out 目录是单点资源（`test:basepath` 会重建 out），因此构建类任务串行；文档与脚本可与浏览器验收并行。

## 3. 需求追踪矩阵

| 需求 | 实现 | 证据 | 状态 |
|---|---|---|---|
| 线上导航不再 404 | `lib/paths.ts::withBasePath` + 全调用点接入 + 404 页修复 | 线上 nav href 全带前缀；`test:basepath` 25 内链 0 裸路径；live 6 导航点击 200 | 已闭环 |
| 部署形态进 CI | `check-basepath.mjs` 接入 site-ci | run 49109403645 / 49109928396 success | 已闭环 |
| 子页 H1 层级 | `.section__head h1` | 线上 44px/700 vs 16px/400；robustness 断言 | 已闭环 |
| 无 JS 可见 | Reveal → CSS animation-timeline | 禁 JS 3 卡 opacity 1（线上实测） | 已闭环 |
| 320 标签裁切 | 静态/≤640 隐藏 overlay | 线上 320 可见标签 0 | 已闭环 |
| 日期断行 | `nowrap` span | 线上截图日期单行；用例断言 | 已闭环 |
| PS5 部署 | UTF-8 BOM | PS5/pwsh 解析均 0 | 已闭环 |
| 压测 | 本地 Node 静态服务器 | 6000 请求 / 32 并发 / 0 错误 / ≈2.5k RPS / p99≈30ms | 已闭环（下限口径） |
| 独立复审 | 只读子代理 | §8 | 见 §8 |

## 4. 最强自我反驳与盲点

- 最危险点：**验收只直访 URL**。12-11 至 12-13 的三轮四类验收全部绿，而线上导航 404 两天未被任何一轨捕获；根因是断言"页面存在"而非"站内可达"。已用 `test:basepath`（逐条跟随）+ `test:live`（真实点击）补网。
- 次危险点：CI 构建在域根、部署在子路径——构建态与部署态不同构。门禁必须在部署形态上跑，这一点现在是硬步骤。
- 已由复审前自检抓到的漏网点：404 页两个返回链接仍根绝对，已修并纳入 `test:basepath` 的 404 断言。
- 未覆盖未知：真机 iOS/Android 观感（无设备）；Safari 的 `animation-timeline` 降级为静态（有意，内容始终可见）；GitHub Pages 的响应头能力（B-14）。

## 5. 全量问题清单

| ID | 级别 | 问题 | 根因 | 处理 |
|---|---|---|---|---|
| L-1 | P0 | 线上全站站内链接 404、favicon 404 | Next basePath 不重写手写 `<a href>`；CI 域根构建 | 已修 + 门禁 |
| L-2 | P1 | 12 个子页 H1 16px/400 | preflight 重置后无 `.section__head h1` 规则 | 已修 |
| L-3 | P1 | 禁 JS 时能力卡片不可见 | Reveal SSR `opacity:0` | 已修（CSS 渐进增强） |
| L-4 | P2 | 320 场景标签被 overflow 裁切 | overlay 标签 `nowrap` + 容器 hidden | 已修 |
| L-5 | P2 | 指标日期断行 | 无 `nowrap` | 已修 |
| L-6 | P1 | `deploy-gh-pages.ps1` PS5 解析失败 | UTF-8 无 BOM + 中文注释 | 已修 |
| L-7 | P2 | 404 页返回链接根绝对 | 同类遗漏 | 已修 + 断言 |
| L-8 | P2 | 测试配套脚本未入 CI 触发面（证据-only 提交不跑 site-ci） | workflow paths | 已加 workflow_dispatch；本轮由 site/** 触发覆盖 |
| L-9 | P3 | 首访 JS 曾含整套 motion | Reveal/motion | 本轮随 Reveal 移除，initial 241.8→203.1KB gz；依赖清理待做 |

## 6. 实际修复与补齐

- 新增 `site/lib/paths.ts`（`BASE_PATH` + `withBasePath`）与 `next.config.ts` 的 `NEXT_PUBLIC_BASE_PATH` 注入；`check-env` 已要求 `SITE_BASE_PATH` 与站点 URL 路径一致（既有逻辑，本轮验证）。
- 接入点：SiteHeader（品牌/桌面导航/语言切换/移动导航）、SiteFooter、`ButtonLink`、Home/Benchmarks/Docs/Security 正文内链、两处 layout favicon、`global-not-found` 返回链接。
- `Reveal` 重写为纯 CSS 组件（`animation-timeline: view()` + reduced-motion 短路 + Safari 静态降级），不再输出 SSR `opacity:0`。
- `globals.css`：`.section__head h1`、`.reveal`、`.scene--static/.≤640` 标签隐藏、`.nowrap`。
- `MetricCountUp` note 改 `ReactNode`，日期包 `nowrap`。
- 新增 `check-basepath.mjs`（子路径重建 + 4 页 25 内链 + 404 页断言）、`button-matrix.mjs`（6 类控件点击→状态→截图+JSON）、`robustness.spec.ts`（4 用例）；`live-e2e` 增加 6 导航真实点击与 favicon 断言；`serve-static` 增加 prefix 模式；site-ci 增加 basepath 步骤与证据工件。
- `deploy-gh-pages.ps1` 加 UTF-8 BOM；README basePath 行与命令表同步；CHANGELOG/workflow_status/test_ledger/架构审查指南 §13 回填。

## 7. 验证结果（全部实际执行）

- 本地：lint ✓ typecheck ✓ content 12/12 ✓ tokens 38 文件 0 硬编码 ✓ contrast ✓ SEO 18 行 ✓ build ✓（12 可索引 + 2 noindex + 404，OG 冻结）· verify:site 14 路由 axe 0（含 forced-colors/contrast-more 模式）✓ · **Playwright 52/52** ✓ · bundle initial **203,103** / three 243,420 / css 7,543 B ✓ · `test:basepath` pages=14 links=27 failures=0（含 canonical/og/sitemap/JSON-LD 前缀断言与 404 页链接 200）✓ · `test:matrix` 6 控件 0 失败 ✓。
- CI：`site-ci` run 49109403645（b217aaa）与 49109928396（d56782c）success；`ci` run 49109403772 / 49109928399 / 49110890770 success。
- 部署：`scripts/deploy-gh-pages.ps1` → gh-pages `e0b6429`（source `d56782c`）；Pages build success。
- 线上终验：`test:live` **failures=0**（14 路由 axe 0、39 视口、6 导航点击 200、favicon 200）；独立探测 H1 44px/700 vs lede 16px/400；禁 JS 3 卡 opacity 1；320 静态可见标签 0；导航 href 全部 `/CF-Bypass-Research/...`；截图暗/亮两套人眼核对。
- 压测：6000 请求 / 32 并发 / 0 错误 / 2,516–2,656 RPS / p50≈10ms / p99≈30ms（node 静态服务器、无 gzip，下限口径）。
- 外部受限：真机、GSC、CF Pages 凭证。

## 8. 独立审查记录

- 方式：独立只读子代理，有罪推定，三轮。第一轮 Request Changes（阻塞：404 页链接未提交/未重建；必改：打印可见性）；第二轮 Request Changes（仅证据产物：矩阵 JSON 本机路径、部署 SHA 日志矛盾）；第三轮 **Approve**。
- 采纳的加固：`test:basepath` 覆盖 14 路由/27 内链 + canonical/og/sitemap/JSON-LD 前缀断言 + 404 页链接 200；`live-e2e` 增加 404 页断言与 favicon 重试；`verify:site` 增加 forced-colors/contrast-more 模式 axe；robustness 增加 print 与 WCAG 1.4.12（320px）用例；site-ci 的 actions 固定 commit SHA。
- 详细记录：`evidence/code-review-site-subpath-2026-12-13.md`（VERDICT: PASS）。

## 9. 部署与回滚

- 部署（复审修复后）：`09fd3c5` → gh-pages `26d1004`；此前 `d56782c` → `e0b6429`。回滚：revert gh-pages 的 `deploy: static export 09fd3c5` 并推送，或对 `e0b6429`/`e215765` 重跑脚本。
- 部署后验证：Pages build success；线上 404 页两个恢复链接实测带前缀且 200；`test:live` 两次部署后均 failures=0。
- 压测数据见 §7。

## 10. 提交与发行版

- 提交：`b217aaa`（修复+门禁+文档）、`d56782c`（robustness 用例）、`bffdf5b`（证据）。
- 发行版：站点批次按仓库惯例归 `Unreleased`，不新开 tag；最近 Release 仍为 v6.8.1。

## 11. 文档同步

`site/README.md`（basePath 行、test:basepath/test:matrix）、`CHANGELOG.md [Unreleased]`、`workflow_status.md` 新批次、`test_ledger.md`（50/50、子路径、live 行）、`计划书/站点前端架构与UIUX审查指南-20261212.md` §13 执行回填、`.agent/skills/verification-matrix.md`（子路径教训与命令）。

## 12. 剩余真实风险与边界

- 真机 iOS/Android 未手测（模拟视口 + CDP 刘海注入代替）。
- GitHub Pages 忽略 `_headers`：`frame-ancestors`/COOP 不可用（B-14，待托管决策）。
- `motion` 依赖仍在 package.json 但 Reveal 已不用；Parallax 用原生实现与否需复核后清理（P3）。
- 设计系统第二梯队（语义字号、SiteChrome 抽取、Badge/status）未做（P2/P3，见架构审查 §5/§8）。
- 视觉回归基线（B-13）、livez 拆分（B-12）、GSC（D-2）、英文审校（D-3）、计划文档唯一裁决仍待拍板/外部条件。
- `test:live`/`test:matrix` 仍为人工出证工具（live 依赖外网；已提供 workflow_dispatch 复跑路径）。

## 13. 最终完成度结论

本轮 P0（线上导航 404）与三项 P1（H1/无 JS/PS5 部署）已真实闭环并线上验证；P2 两项（标签裁切、日期断行）与 404 页漏网点同步修复；四类验收在部署形态上补齐并通过；文档与状态源已同步；部署可回滚。未闭环项均为外部条件或明确排期的 P2/P3（真机、托管决策、设计系统二梯队、视觉回归基线），不属于本批次承诺范围。
