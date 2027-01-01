# CF-Bypass-Research 项目总状态与待办清单（单一状态源）

> 审计状态（2026-12-16）：逐点证据与缺口见 [计划文档审计-20261216](计划文档审计-20261216.md)。当前未满足归档删除门，原件保留。
> 收口增量（2026-12-16/17）：见 [计划文档审计-20261216-增量收口](计划文档审计-20261216-增量收口.md) 与 §0.6。

> **本文件是项目唯一状态源与施工图。** 2026-11-30 审计合成版：合并并取代三份文档——原《项目总状态与待办清单》（2026-11-18 重写版）、原《R-1-自建stealth引擎方案》（设计稿 v1）、《下一步改进指南 v6.5.1→v6.6.0》（十五卡施工图）。三份原件已备份于 `plans/archive/audit-2026-11-30-被审计文档/`（含 SHA256SUMS），git 历史可查：`git show ff26a01:计划书/CF-Bypass-Research-项目总状态与待办清单.md`（同理 R-1 方案与改进指南）。
> 逐点审计证据与状态判定：`plans/证据/audit-2026-11-30-三文档验收.md`（86 点：真实完成 62 · 部分完成 6 · 未完成 3 · 文档滞后 11 · 阻塞 3 · 不适用 1）。
> 基线：`master` @ `ff26a01`（`v6.6.0` + 12 commits）。HEAD 实测：pytest **1267 passed / 12 skipped / 0 failed**（1279 收集，隔离环境）、Go **58 Test** `-race` 全绿、覆盖率 solver **90.28%**、CI 三 run success（GitHub API 实查）。**工作树另有未提交开发批次，当前 5 个测试红灯**（见 §3.1）。
> 证据分级：**已验证**（实际运行观察）/ **静态确认**（读代码确认）/ **合理推断** / **待验证**（缺环境或权限）。

---

## 0. 一页速览

v6.6.0（2026-11-18）已发版且证据链完整：tag 存在、CI 双绿三 run（`ci` 44308924245 + `site-ci` 44308806961/44308806993，API 实查 success）、四类验收 70/70 · 46/46 · 40/40 · 复审 PASS、五处版本号同步。v6.5.1→v6.6.0 的十五卡中 **14 张完整落地，T09 部分落地**（ruff 已清零，接入 verify/CI 未做）。

活跃缺口四类：

1. **工作树收口**（P1）：未提交的"纯协议部署"批次带 5 个测试红灯，其中 `_family_pids` 正则匹配不了真实 tasklist CSV 是**真 bug**（win-janitor 静默失效）；geoip 行为被反转为 `CF_GEOIP` 默认关，与启动提示/engines 注释/SKILL.md 四方矛盾；`CF_SOLVER_ALLOW_HEADED` 等新环境变量零文档。→ §3.1
2. **R-1 stealth 回退与记录**（P1）：真机 A/B 实测**未通过**（stealth 臂 0/2 vs 基线 2/2），方案自定"不达标则回退默认关"——未执行，负结果未记录。→ §3.2
3. **R-3 收尾**（P2）：fork 锚点过期（分支头已 633687b）；stage2 快照采集已获授权（≤3 次）但未执行。→ §3.3
4. **T09 尾巴 + 证据勘误**（P2）：ruff 接入 verify/CI；`RELEASE-6.6.0.json` 的"verify 全 15 步"与实际 14 步无 ruff 的冲突需勘误或补做。→ §3.4

待授权（外部凭证/人工）：D-1 公开站部署、D-2 搜索引擎验证、D-3 英文母语审校 → §3.5。真机台账已重置为上限 100（2026-11-19，失败计数清零，已用 69 继续累计）→ §3.5。

---

## 0.1 批次登记：站点视觉/SEO 收口（2026-12-12）

> 本节为增量登记，不改变正文既有结论；细节见 `plans/archive/plans-20261215/站点全貌盘点与四类深度验收编排-20261212.md`。

| 项 | 状态 | 证据 |
|---|---|---|
| 站点 M1–M5 / D1–D3 / S1 / S4 批次（OKLCH、动效、3D、关键词、内链） | 已上线 | main `be089c3`；gh-pages `eb2affa`；线上 9 路由 200 |
| sitemap lastmod 修复 | 已上线 | `SITE.updatedAt` 2026-12-12，线上实测 |
| **C3 拍板偏离登记** | 已登记 | 12-11 拍板"发行并入 6.7.0"，而 v6.7.0 已于其后独立发布；站点批次改打 `site-2026-12-12` 标签并在 release notes 说明，未伪造语义版本 |
| D-01 关键词零承载 | **已修复** | how 页第 6 节承载 bot management/puppeteer/nodriver/curl_cffi/JA3；docs 页补 cf_clearance 复用段；FAQ 增 ScraperAPI 对照（8 条）；e2e `controls.spec` 断言 |
| D-02 SEO 门禁未来日期 | **已修复** | `check-seo-freshness.mjs` 拒绝 `days < -1`（1 天时区容差） |
| D-03 部署 SHA 失实 | **已修复** | `deploy-gh-pages.ps1` 脏 site/ 工作树自动标 `-dirty` |
| D-04 SceneLink 隐性契约 / D-05 hydration 首点 | 已记为已知限制 | 计划文档 §8.6 |
| W2 按钮级矩阵 | 已完成 | `site/tests/e2e/controls.spec.ts` 5 用例 + e2e 46/46 |
| W1 复审轨闭合 | **阻塞（外部依赖）** | `claude -p` 子进程模型 API 连接不可达：300s 与 900s 两次 timeout（非 diff 大小）；四域 PASS、tests 域 FAIL 复验未跑，`site-acceptance.json` overall 保持 partial，不伪造 PASS |
| facts 数字同步 | 已完成 | `docs/facts.json` python_tests 1331 与站点 `benchmarks.ts` 对齐（本轮） |
| 四层沉淀 | ICM ✅；memoir/skill/文档知识库见 W5 | — |

## 0.2 批次登记：v6.7.2 复审闭环（2026-12-12）

| 项 | 状态 | 证据 |
|---|---|---|
| 错误码白名单 | 已发布 | `solver/challenges.py` 按官方 error-codes 表：110100/110110/110200/200100/400020/400021/400070 配置错，110600/110620/200500/300*/600* 瞬态 |
| cfsolve 结构化判据 | 已发布 | 只看最后行首 `Error:`；崩溃兜底后置且 `retryable=True`；`unsupported` 归位 |
| 四类验收 | passed | `evidence/acceptance.json`（UI 70/realcalls 46/E2E 40/review PASS，git_sha 51a2f33） |
| 复审 | PASS | service r4（`evidence/code-review-6.7.2-service-r4.md`）+ site r2；r4 P2 复验 2 STALE + 1 HOLDS（已修） |
| 发布 | `95ca6ad` / tag `v6.7.2` | Release https://github.com/lza6/CF-Bypass-Research/releases/tag/v6.7.2；CI ci@ac4693c、site-ci@95ca6ad |
| 部署 | gh-pages `5e080ef` | 7 路由 200、changelog 6.7.2、benchmarks 1357 |
| 分支清理 | 已删 | `feat/solver-v2`（tip 为 master 祖先，确认全合入）本地+远端 |

---

## 0.3 批次登记：v6.8.1 验收补齐与收口（2026-12-13）

> 增量登记，不改变正文既有结论。背景：v6.8.0 发布时四类验收证据仍是 6.7.3 的（`acceptance.json` mtime 08:11，代码 12:58，Release 13:17），复审走的是子代理通道（项目规则不认）。本批次补齐、修复复审发现的问题并绑定证据。

| 项 | 状态 | 证据 |
|---|---|---|
| 代码 | 已合入 | `b810454`（--review-base/--headed/站点 6.8.1/口径）；复审修复 `8795f60`、`a9822d2`、`7fedd3f`、`612bf35`、`d654486`、`d879ec8` 及测试/文档提交 |
| 四类验收 | **passed** | `evidence/acceptance.json`（2026-12-13 16:17 生成）：UI 70/70、realcalls 46/46、E2E 40/40、复审 PASS |
| 独立复审 | PASS | `evidence/code-review-6.8.1.md`（claude -p，base `v6.7.3`，分域 service/challenges/tests/tooling/site/docs；三次 P1 修复后复验 PASS） |
| UI 截图 | 完成 | 后端 17 张 `plans/证据/ui-*.png`；站点 12 张 `plans/证据/site-6.8.1/local/`（1024/320 × 深浅 × 首页/中英 changelog，failures=0）；线上 12 张 `plans/证据/site-6.8.1/live/`（部署后回填） |
| 站点门禁 | 通过 | `npm run test:e2e` 46/46；`verify:site` axe 0；content 12/12；lint/typecheck/build 0 |
| 有头点击 | 通过 | `scripts/turnstile_click_probe.py --headed`：36.98s 出 token（官方 3x…FF，零真实站流量） |
| 复审修复要点 | 已修 | 首选择器缺失吞后备（P1）；render 同步异常/`api.js` 15s 未加载不落 DOM（P1）；token 与陈旧 error 的优先级（P1）；配置类错误早退；失败/0 尺寸计入尝试上限；`--review-base` 校验与透传；live-shots 单页失败不中断矩阵 |
| 发布 | v6.8.1 | tag `v6.8.1` → 本证据提交；Release https://github.com/lza6/CF-Bypass-Research/releases/tag/v6.8.1 |
| 部署 | gh-pages `e3f76e6`（构建自 `89c87c7`） | 线上首页/`changelog/`/`en/changelog/` 均 200 且含 6.8.1；12 张线上截图 `plans/证据/site-6.8.1/live/`，failures=0 |
| CI | 双绿 | `ci` 49087370847（`83482fc`）success；`site-ci` 49086595205 / 49086599660（`89c87c7`）success；`pages-build-deployment` 49086656047（`e3f76e6`）success。首次 `ci` 49086939273 因新用例依赖本地 tag 在浅克隆失败，已修复并重跑绿 |
| v6.8.0 证据缺口 | 已关闭 | 本批 acceptance 覆盖 `v6.7.3..HEAD` 全部发布 diff（含 6.8.0 功能） |
| 遗留 | 真实站交互点击未打（`policy.md` §2 预算纪律）；服务无生产主机，未做生产部署 | 见 `workflow_status.md` 批次记录与最终报告 |

## 0.4 批次登记：v6.8.2 三入口 SSRF 守卫与四轨验收（2026-12-14）

> 增量登记。本批把万盾接线的开发期审查升级为项目正式 `claude -p` 分域复审（base `v6.8.1`），
> 清掉 12-13 的拼装式 acceptance 证据，并发布 6.8.2。

| 项 | 状态 | 证据 |
|---|---|---|
| 安全修复 | 已合入 | `3599144` route=auto 旁路守卫；`deb0cc6` compat 顶层 URL；`79ba975` pre_actions/形状；`57dd8c6` 部署脚本判定 |
| 版本 | 6.8.2 | `cd07e16` facts/openapi/Dockerfile/compose/项目规格/站点 changelog |
| 四类验收 | passed | `evidence/acceptance.json`：UI 70/70（axe 0、17 截图）、realcalls 46/46、E2E 40/40、正式复审 PASS（代码树 `7dad27e`；三轨证据在服务面未变的同一工作树重跑） |
| 门禁 | 全绿 | pytest 1388 passed/8 skipped（1396 项）、solver 覆盖率 91.04%、Go `-race`/`vet`、compileall、findings、openapi、facts、gates.selftest、repo hygiene |
| 站点 e2e | 52/52 本地；线上 `test:live` 14 路由 axe 0、39 视口、语言切换/ favicon 断言；`test:matrix` 6/6；`test:basepath` 14 页 27 链 0 失败（跑完自动恢复 out/） | `evidence/live-e2e-2026-12-14.json`、`evidence/button-matrix-2026-12-14.json` |
| 部署 | gh-pages `9944895`（导出 `7dad27e`）；回滚点 `90b84e0` | 线上 `/changelog/` 含 6.8.2、`/benchmarks/` 200 且 1396 |
| 发布 | tag `v6.8.2` + Release | 见 GitHub Release 与 `reports/release-6.8.2.md` |
| 遗留 | 真机 stealth 未验证（专有二进制/许可证缺失）；`captchas/` 许可归属待书面确认；backlog B-2/B-3/B-5/B-7/B-12..B-23 | `workflow_status.md` 批次节 |

## 0.5 批次登记：公开站性能与 UI 收口（2026-12-15/16）

> 承继站点性能批次（`site-2026-12-15-perf`）。本批修掉四类验收暴露的 404 可用性问题、补齐 UI 证据、加固门禁与工具。

| 项 | 状态 | 证据 |
|---|---|---|
| 首访按路由 JS | 160,197 → 144,123 B（−10.0%）；three 243,420；css 7,590；fonts 71,580 | `node scripts/check-bundle.mjs` |
| 3D 墙 | `load`+1.5 s 挂载，7.5 s 绝对上限；慢网探针 8.47 s 挂载、CLS 0 | `site/components/SceneShell.tsx` + Playwright 探针 |
| 404 可用性 | 复用 `SiteShell`（主题/导航/页脚）；语言切换未知路由回对方语言首页 | `436d7c1`；basepath 14 页 27 链 0 失败 |
| UI 证据 | 16 路由面 × 4 视口 × 双主题 + 4 交互态 = 132 张，failures=0；逐图目检记录 | `evidence/site-ui-acceptance-2026-12-15.json` |
| 门禁/工具 | CSS 整段 `<link>` 解析；中断备份还原；三脚本 `CHROME_PATH`；axe 只等有限次数动画 | `6da5305`、`68d1ff6` |
| 本地验证 | E2E 55/55；axe 14 路由 0 违规（51 s）；matrix 6/0；load 6000/0（1731.6 rps）；LHCI 桌面 100×4、移动 100·99 | `test_ledger.md` §1.5 |
| 独立复审 | r1 PASS（0 P0/P1，5 P2；1108 s）；2 条 P2 落地 → r2 运行中 | `evidence/code-review-site-2026-12-16-perf-r1.md` |
| 部署 | gh-pages `c38d900`（导出 `be42a96`）；回滚点 `29112d4` | `deploy: static export be42a96` |
| 线上验收 | live-e2e 14 路由 / 39 视口 / failures=0；HTTP 矩阵 24/24 | `evidence/live-e2e-2026-12-16.json`、`evidence/site-http-2026-12-16.json` |
| 发布 | tag `site-2026-12-16` | 见 GitHub Release 与 `reports/release-site-2026-12-16.md`；`ci` 49667285947 / `site-ci` 49667846256 双绿（`c6504a8`） |

## 0.6 批次登记：v6.8.2 收口、四类验收与站点复核（2026-12-16/17）

> 承 §0.4/§0.5。收口代码 `338677a`，站点部署 gh-pages `f633f37`（导出 `016b6de`）。

| 项 | 状态 | 证据 |
|---|---|---|
| 复审门禁修复 | 已合入 | `review_diff.py` 行首 VERDICT；`run.py` 未归属 `-z -uall` + 按域 `--context`（`183af92`） |
| scripts 域 P1 | 已修复 | `check_repo_hygiene.py`（cookie 赋值形态/前缀键/坏 JSON）、`r1_stealth_ab.py` 递归脱敏（`2809392`） |
| 站点 P1/缓存头 | 已修复 | `gen-csp` `! Cache-Control` + `check-csp` + 夹具测试；`live-e2e` 每次尝试新建 `AbortSignal`（`f4a4794`/`183af92`） |
| CI 加固 | 已合入 | `ci.yml` fork checkout `persist-credentials: false` + `permissions: contents: read` + `.cargo/config` 移除断言（`338677a`） |
| 测试/事实数字 | 已同步 | 全量 pytest **1440 项**（1432 passed + 8 skipped）、solver 91.04%；`docs/facts.json`、site content/data、README/CHANGELOG/test_ledger（`016b6de`） |
| 四类验收 | passed | `evidence/acceptance.json`：UI 70/70（axe 0、17 截图）、realcalls 46/46、E2E 40/40、复审聚合 PASS（7 域实审 PASS、5 域空 diff SKIP） |
| 分域复审 | PASS | service/runtime-go/site-app/site-tooling/scripts/tests-a/tests-b；site-tooling 拆 5 段合并；详见 `reports/acceptance-2026-12-16.md` §2 |
| 站点复审 | PASS | r6 PASS（5 P2）、r7 PASS（4 P2）；r4/r5 FAIL 已修复；`evidence/code-review-site-2026-12-16-perf-r*.md` |
| 站点验收 | passed | `evidence/site-acceptance.json`；`ACCEPTANCE_REQUIRE_MAST=1 check-acceptance` OK；线上 live 14 路由/39 视口/0 失败；HTTP 矩阵 24/24 |
| 部署 | gh-pages `f633f37` | 导出 `016b6de`；回滚 `698cbf2`（导出 `183af92`） |
| 发布 | tag `v6.8.2` + Release | `evidence/release-6.8.2.json`、`reports/release-6.8.2.md` |
| 仍阻塞 | 未授权/外部 | D-1 CF Pages 凭证（P-06 缓存头）、D-2 Search Console、D-3 英文母语审校、R-3 stage2 真机快照、历史明文 key rewrite |

## 1. 当前基线（2026-11-30 审计实测）

| 项 | 值 | 口径 |
|---|---|---|
| 版本 | `6.6.0`（`docs/facts.json`；openapi/Dockerfile/compose 同步） | 已验证 |
| Python 用例 | **1279 collected**；HEAD 实跑 1267 passed / 12 skipped / 0 failed（隔离 worktree）；本机工作树 1265 / 9 + **5 红**（未提交改动，§3.1） | 已验证 |
| 覆盖率 | `solver/` floor **80**，实测 **90.28%**（全口径）；`captchas/` floor **28**，豁免口径 **29.17%**（全口径 17.97%，`_scope_exempts` 剔出 13 个真机实验脚本） | 已验证（`docs/coverage-policy.json`） |
| Go | **58 个 `Test*`**，`-race` 全绿（实测 11.4s） | 已验证 |
| findings / openapi | 54 条结论（47 confirmed / 5 needs_validation / 2 rejected）· 14 操作双向一致 | 已验证（本轮实跑） |
| `service.py` | **3266 行**（HEAD；工作树 3279，未提交 +13） | 已验证 |
| 四类验收（v6.6.0） | UI 70/70 · realcalls 46/46 · E2E 40/40 · 发布 diff 复审 PASS（8 域，service 首轮 2 处微调已修） | 证据在案（`evidence/acceptance.json`，未复跑） |
| 门禁自测 | gates.selftest **26/26** · validate-doc-commands 18 份文档（v6.6.0 快照；当前 20 份，见 §9） · repo-hygiene（v6.6.0 时干净；此后未跟踪产物增长，§3.6 S-7） | 已验证 |
| lint | ruff E/F 全仓 0（per-file-ignores 白名单在 `ruff.toml`）；**未接入 verify/CI**（§3.4） | 静态确认 |
| CI | v6.6.0 三 run success（`ci` 44308924245 master + `site-ci` 44308806961 master / 44308806993 v6.6.0） | 已验证（GitHub API） |
| 真机台账 | 上限 **100**（2026-11-19 重置，失败清零，已用 69 继续累计）；首批授权：R-3 stage2 快照（≤3 次，失败即停） | 已验证（`policy.md` §2） |

---

## 2. 已落地能力

### 2.1 服务面 / 客户端 / UI / 站点 / 研究台 / MCP

- **求解链**：cfsolve → pydoll → Camoufox → FlareSolverr，`route=auto`；回落最多 2 跳、`ip-blocked` 不换后端；SQLite(WAL) 缓存热路径零 Python 参与；`/health /stats /metrics /audit` + `X-Request-Id`；`/createTask` `/getTaskResult` 兼容层；按域令牌桶（`solver/ratelimit.py`，默认 `--rate-per-host 1/30`，只对冷求解计数）。
- **Go 客户端**：`SolveWithOptions`（`cfsolve.go:503`）透传 `Want/Route/Sitekey`；240s 探活 client；rate-limited failover 不摘节点（契约用例锁定）。
- **两页 UI**（`/`、`/console`）：共享令牌 `solver/ui_tokens.py`；E-4 五条不变量测试锁死；**42 单测**（console 21 + statuspage 21，本轮实测收集）+ 70 项真浏览器验收（9 状态 + 每按钮 + 键盘 + axe + 320/360 窄屏）。
- **公开站**（`site/`）：14 路由中英双语、axe 0、Lighthouse 桌面 100×4、CSP hash 门禁、移动档 Lighthouse 接 CI；v6.6.0 时 content 12/12、e2e 22/22。
- **研究台**：`scripts/corpus.py` / `scripts/research.py` / `run.py`；6 类 stage2 断言 + 3 条 source 假设，合成样本永不 skip；默认上游 `D:/参考项目/…/chris124567__cfsolve`（2026-11-14 快照，MIT）。
- **MCP stdio**：`python run.py mcp`，5 工具（`docs/MCP.md`）。
- **兼容层**：19 种 task type（主链路 7 真解 + 嫁接层 12 + 图片识别类 8 明确拒绝）。

### 2.2 headed 窗口治理与万号运维实证

- **出生即屏外**：`service.py:434`（HEAD）headed 注入 Firefox 原生 `--window-position=-3200,-3200` + 1440×900。
- **win-janitor 守门线程**：`service.py:602`（HEAD），300ms 枚举 camoufox 进程族可见窗口并 `SetWindowPos` 钉屏外（juggler 忽略命令行参数的兜底）；失效静默退出不影响求解。8892 实例实测 12s 后屏内大窗口 0（v6.5.1）。
- **⚠ 工作树回归**：未提交改动把 `_family_pids` 改出正则 bug（`"camoufox\.exe",(\d+)` 匹配不了 CSV 的 `"camoufox.exe","1234"` 引号形态 → 恒空集 → janitor 静默失效），且 `--headed` 新增 `CF_SOLVER_ALLOW_HEADED=1` 门槛（零文档）。修复与文档化见 §3.1。
- **运维实证**（2026-11-13 Uncensored 万号批量，已进 `docs/运维-压测与自检.md` §2.7 / `项目规格.md` L12 / `00-索引.md`）：managed 挑战无头 100% 解不出、`--headed` 必开；票绑出口 → worker↔solver 1:1 + 每实例 `--proxy` 独占出口；假活判定（`/stats.last_success_at` 超 25 分钟重启）；429 惩罚性限流须立即停；僵尸浏览器进程需先清树再重启。

### 2.3 R-1 自建 stealth 引擎（设计+落地+真机 A/B 已完成，结论：未通过，回退待执行）

> 原《R-1-自建stealth引擎方案》已并入本节；原件在 `plans/archive/audit-2026-11-30-被审计文档/`。

- **目标**：为 CF `managed` 挑战提供不依赖 CloakBrowser 商业 license 的有头求解增强，保持四后端链接入兼容。
- **选型**：camoufox + 应用层注入为主路线（增量最小、复用全部治理）；patchright 作对照臂；cloakbrowser 仅对照；换底座否决。
- **已实现**（`solver/stealth.py`，1aaa737；离线单测 3 条、coverage min 85 登记 eb42dd5）：注入项 1 Canvas 噪声（`getImageData`）、2 navigator 一致性（hardwareConcurrency 等 overrides）、3 WebRTC 防泄漏（吞非出口 srflx）、6 WebGL vendor/renderer 对齐；种子=persona+egress 哈希（稳定可复现）。**未实现**：字体/插件枚举一致性、pointer 事件抖动（humanize 已覆盖鼠标轨迹拟人）。
- **接线**：`service.py _apply_stealth`（`add_init_script`，入 context 即注入）；`--no-stealth` 关闭（默认开启）；注入失败静默降级不影响主链。**注意**：`SolveOptions`/openapi 未加 stealth 字段（方案 §7 第 2 步只完成服务端开关）。
- **真机 A/B（2026-11-19，`scripts/r1_stealth_ab.py`，证据 `evidence/R-1-stealth-20261119.json`，用户已授权批次）**：目标 scrapingcourse.com（managed），同出口 `http://127.0.0.1:10808`、串行 ≥30s。基线臂 2/2 成功（第 2 发为缓存命中，真实求解 1 次 41.2s）；**stealth 臂 0/2**（45s unsolved + 50s 504 超时），按"失败即停"合规终止。
- **判定**：方案自定通过标准 "stealth ≥2/3 且 > 基线"。n=2 无统计力，**归因不可断言**（注入本身 vs 站点当日状态 vs 客户端超时），但负结果成立。
- **待执行**（§3.2）：按方案 §5B"不达标则回退（--no-stealth 默认）"改默认关或给出书面继续决策；DOC/CHANGELOG 回填；本地靶场冒烟（Turnstile 测试 key）无证据，若未做建议补做一次。
- **边界**：CF 对抗是移动靶，任何 stealth 结论只在观测窗口内有效；注入脚本可能触发 CF 新检测，A/B 失败即回退不影响主链路。

### 2.4 研究断言矩阵与 C_encoder_shape 升级（锚点：`plans/证据/research-assertions-*.json` 的 `strength_note` 指向本节）

- 断言强度为**字面量子串存在性**，不是 AST 结构校验；通过 ≠ 结构未变，只说明标记仍出现。
- 2026-11-19 升级（5b068b4）：CF jsd 码表已改为 `charCodeAt/fromCharCode/atob` 运行时构造（`docs/challenges/jsd.md:27` 实证），`C_encoder_shape` 断言改为"运行时构造特征 ∨ 旧字面量形态"，真样本矩阵 **3 pass / 0 fail / 6 skip**。
- 6 条 stage2 断言 skip 原因不变：语料样本 `2026-11-04-6c02e277` 只有入口级 orchestrator，缺 `response.decoded.txt`。

### 2.5 v6.6.0 十五卡对账（W1–W4，全部已审）

| 卡 | 内容 | 状态 | 落点 | 审计结论 |
|---|---|---|---|---|
| T01 | 状态文档恢复被引用内容 + 锚点 | ✅ 6f8660c | 本文件前身 §3.5–3.7/§4.4；`cache.py:401`/`test_service.py:917` 引用有落点 | 属实 |
| T02 | geoip 收口（即 N1） | ✅ b6407c4 | SKILL.md §6.5、`requirements.txt`（`camoufox[geoip]==0.5.8`）、启动提示 | 属实（HEAD）；工作树被 `CF_GEOIP` 反转，见 §3.1 |
| T03 | `--headed` help + engines geoip 分支（N2/N3） | ✅ 2d2b9e6 | `bootstrap.py:87-89`、`engines.py:114-118` | 属实 |
| T04 | PATCHES 计数 4→5 + CHANGELOG 勘误（N4） | ✅ eb57871 | `PATCHES.json` upstream_ref、Unreleased 勘误行 | 属实 |
| T05 | 门禁外数字刷新 | ✅ 0baa51a | test_ledger/README/00-索引 均 1279 | 属实 |
| T06 | NOT-REVIEWED 链路钉死 | ✅ 1298f3e | `test_acceptance_report.py:122`、`test_runpy.py:368` | 属实 |
| T07 | coverage 豁免进 selftest | ✅ 6a93ea5 | `gates.selftest.mjs:451-470`；实测 26/26 | 属实 |
| T08 | moss_batch_200 `t0` + DIRECT 死分支 | ✅ 0e2b5d0 | 行 81/103/170 | 属实 |
| T09 | ruff 全仓清零**并接入 verify/CI** | **部分** | 清零+`ruff.toml` 白名单 c2bb713；**接入未做**（verify 恒 14 步，无 ruff） | RELEASE 证据"15 步"失实，见 §3.4 |
| T10 | fixture 转发 noqa 统一 | ✅（并入 T09） | c2bb713 | 属实 |
| T11 | run-pool `-Headed/-Proxy` + run.ps1 转发 | ✅ b5fd04e | `run-pool.ps1:28-29/66-67`、`run.ps1:33-34/49-50` | 属实 |
| T12 | 运维实证进主文档 | ✅ 215c1f8 | 运维 §2.7 / 规格 L12 / 00-索引 | 属实 |
| T13 | phone 脱敏 | ✅ c94342e | 精确正则 0 命中 | 属实 |
| T14 | 断言证据入库 | ✅ | research-assertions 04/18/19 三份均跟踪 | 属实 |
| T15 | 研究台默认上游路径 | ✅ bf6fde8 | `scripts/research.py:44` | 属实 |

### 2.6 历史对账存档（已闭环，保留备查；完整细节 `git show ff26a01:计划书/CF-Bypass-Research-项目总状态与待办清单.md` 可取回）

- **v7.0 十二卡 × B0–B15**（2026-11-13，全闭环，落点均在 12e35af 及后续）：T-01 smoke 鉴权 / T-02 SSRF 断言 / T-03 verify+doctor-gate / T-04 版本锚点 / T-05 doc-commands / T-06 三类交互 E2E / T-07 cfsolve-setup / T-08 按域令牌桶 / T-09 captchas 回放测试 / T-10 fault_inject / T-11 覆盖率盲区 / T-12 移动 Lighthouse；B0 探活超时 / B1 验收链 / B11-B13 prewarm+token 竞态+want 缓存键 / B14 detect 特征表 / B15 fail-open 等；P1-03/04 许可证合规（NPOSL-3.0 → NOTICE）。
- **工程线九项**（v6.4.x）：A1 facts 单一事实源 / C1 幻影参数 / C2 /detect 审计 / C3 404+405 语义 / C4 openapi 错误分支 / C5 Go Want/Route/Sitekey / D1 两页公共 JS / D2 do_POST 下沉（227→200 行，S-3 残留）。
- **UI/UX 五项**（v6.4.x）：V-1 死 npm 脚本已删 / V-2 文档数字随旧文档消解 / V-3 bundle.json 已覆盖 / V-4 空目录已删 / V-5 证据 README 已更新。
- **headed 窗口治理**（v6.5.1）：`service.py:434` 注入 + `service.py:602` janitor + 4 条离线单测（1272 passed 时点）。

---

## 3. 待办任务卡

> 执行纪律：红灯先行 → 改 → 定向验证；一卡一 commit；证据落 `plans/证据/` 或 `evidence/`；L3 卡须独立 Critic；不许为过门禁放宽断言。**真机动作在台账条款内执行（§3.5）。**

### 3.1 工作树收口（P1，当前唯一红区；一 commit 或按文件拆两 commit）

> 背景：HEAD 之后未提交的"纯协议部署"批次（`solver/service.py` +33 行、`bootstrap.py` +10、`compat.py`、`request.py`、`cfsolve_backend.py`）。实测工作树 pytest **5 failed / 1265 passed / 9 skipped**，HEAD 隔离 worktree **0 failed**——红灯全部由这批改动引入。

> **2026-12-13 回填**：本节 W-1..W-5 已由 v6.7.0 收口批次（`79031b5`）与后续 v6.7.1/v6.7.2 全部落地（`_family_pids` 引号 CSV 正则、geoip 口径统一、timeout/router 测试同步、新行为文档化、RELEASE 勘误——均有 diff 可查）。本节保留为历史记录，**不再作为待办**；当前唯一活跃缺陷见 `workflow_status.md` 的 2026-12-13 批次节。

| # | 做什么 | 精确落点 | 验收 |
|---|---|---|---|
| W-1 | **修 `_family_pids` 真 bug**：CSV 的 PID 带引号，正则需 `rf'"{re.escape(img)}","(\d+)"'`（当前 `,(\d+)` 恒不匹配 → janitor 静默失效） | `solver/service.py` 工作树 `_family_pids` | `pytest tests/test_service.py::test_family_pids_parses_tasklist_csv -q` 转绿 |
| W-2 | **geoip 意图拍板并四方一致**：二选一——a) 回退 `CF_GEOIP` 改动（保持 HEAD 的 `geoip=True`）；b) 确认为"默认关+按需开启"，则同步改 `bootstrap.py:299-302` 打印条件（仅 `CF_GEOIP=1` 时打印"已启用"）、`engines.py:118` 注释、SKILL.md §6.5、本文档 §4.2 | 上述五处 | `rg geoip` 全仓无互相矛盾的"默认"表述；`pytest tests/test_engines_factories.py tests/test_bootstrap.py -q` 绿 |
| W-3 | **timeout 钳制 120→300 与单后端 router 语义的测试同步**：4 条红测试（`test_bypass_clamps_*` 断言 120、`test_single_backend_has_no_router`、`test_cfsolve_bin_without_profile_is_ignored`）按新语义更新——或若 300/新 router 语义非最终意图则回退代码 | `tests/test_multicaptcha.py:922` 附近、`tests/test_bootstrap.py:284` 附近 | 全量 `pytest tests/ -q` 0 failed |
| W-4 | **新行为文档化 + 测试**：`CF_SOLVER_ALLOW_HEADED`（`--headed` 硬门槛，未设置则 exit 2）、`CF_BROWSER_DISABLED`（纯协议部署不启浏览器 worker）、每请求 `proxy` 透传、`MAX_TIMEOUT=300`、compat 超时 45→150——进 `docs/API.md` 与 CHANGELOG Unreleased；`--headed` 门槛与 `--no-stealth` 开关各补至少 1 条单测 | `docs/API.md`、`CHANGELOG.md`、`tests/test_bootstrap.py` | 文档与行为一致；新增测试绿 |
| W-5 | **RELEASE-6.6.0 证据勘误**：`verification.verify_pipeline` 写"全 15 步通过"，实际 14 步且无 ruff。加勘误注记（或完成 §3.4 后在新证据中说明） | `evidence/RELEASE-6.6.0.json` | 证据文字与 `run.py cmd_verify` 事实一致 |

### 3.2 R-1 stealth 回退与记录（P1）

- **回退决策**（方案 §5B 自定条款）：真机 A/B 未达标（stealth 0/2 vs 基线 2/2）。默认口径二选一：a) 改默认关（`bootstrap.py:231` 反转 `--no-stealth` 为默认，或 `service.py:501` 默认 `stealth=False`）——**方案规定的动作**；b) 书面记录继续开启的理由并标注"收益未经证实"。任一选择都要在 `_apply_stealth` 旁加一行注释说明现状。
- **记录回填**：`CHANGELOG` Unreleased 补 1aaa737/eb42dd5/ff26a01 三条与 A/B 负结果；`evidence/R-1-stealth-20261119.json` 在案不动；本节 §2.3 已回填执行结果（本审计完成）。
- **可选补做**：本地靶场冒烟（Turnstile 官方测试 key，零真机预算），验证注入不破坏页面；若做，证据落 `plans/证据/`。
- 验收：改默认后全量 pytest 绿 + 一条断言"默认不注入"的用例；CHANGELOG 有条目。

### 3.3 R-3 研究线收尾（P2）

- **fork 锚点**：`lza6/cfsolve@fix/vm-call-depth-limit` 分支头现为 **633687b**（`a33082b` 在 `refs/pull/1/head`）。更新任何引用旧锚点的文档/JSON（`PATCHES.json` 的 memory_note 未提 hash，无需改；本文档此前版本已更正）。
- **stage2 快照**（已授权，≤3 次求解，失败即停，同站串行 ≥30s）：补一份走到 stage2 的真实会话快照（`response.decoded.txt`），让 6 条 stage2 结构断言脱离 skip；或书面延期。
- **上游结论**（外部事实已实查属实）：chris124567/cfsolve README "Contributions (new policy as of 2026-11-07)"——不收 PR、建议 fork、作者明言数周后停止维护。主项目继续以本地 patch 维护（`PATCHES.json` 5 补丁 `applied`）。
- **构建边界**：本机无 MSVC link.exe（PATH 里的 link.exe 是 Git coreutils），构建/运行需带 MSVC 的 Windows 环境；任何回放/构建必须走 `scripts/run_limited.py --max-mb 2048`（峰值 ~5GB，已有 40GB 打满事故）。

### 3.4 T09 尾巴（P2）

- `run.py cmd_verify` 加 `ruff check solver/ scripts/ tests/ --select E,F`（compileall 之后）；`.github/workflows/ci.yml` python job 同步。完成后 verify 变 **15 步**，届时 §3.1 W-5 的勘误措辞可改为"已补做"。
- 验收：本地 ruff 退出码 0；`python run.py verify --skip-smoke --skip-browser --skip-research-doctor` 15 步绿；CI 绿。

### 3.5 待授权 / 台账（不占开发工时）

| # | 项 | 阻塞点 |
|---|---|---|
| **D-1** | 公开站部署（Cloudflare Pages）+ 域名绑定；落地后根 README 顶部加公开站链接 + `llms.txt` | 域名 + API token（用户决定） |
| **D-2** | Search Console / Bing / 百度验证 + sitemap 提交 + 关键词 volume 回填 | 三平台账号（不在本机） |
| **D-3** | 英文母语审校签字（`site/content/EN-REVIEW.md` Sign-off 仍 pending） | 需人工，AI 不可代签 |
| **台账** | 上限 **100**（2026-11-19 重置：失败计数清零、已用 69 继续累计）；首批授权 R-3 stage2 快照（≤3 次，失败即停）；R-1 类新真机批次须另行报批 | 已批准；纪律见 `policy.md` §2 |
| **R-1 真机** | 若 §3.2 选"继续开启"并想再验，需新批次报批（同站串行、失败即停） | 待报批 |

### 3.6 已知残留（记录在案，按需处置）

| # | 内容 | 位置 | 处置 |
|---|---|---|---|
| S-1 | git 历史 `835723e` 含明文 key（工作树已脱敏，公开仓库历史可见） | git history | 彻底清除需 history rewrite（用户知情，待拍板） |
| S-2 | ~~MOSS 手机号明文~~ **已闭环**（c94342e，精确正则 0 命中） | — | — |
| S-3 | `do_POST` 200 行，超项目自定 50 行标准（状态机本体，拆=重写） | `solver/service.py` | 维持 P3 记录（`docs/项目规格.md` L7），不强行拆 |
| S-4 | geoip 收益无同站双臂 A/B；决策依据为万号运维实证 | `evidence/` 无 geoip 记录 | 保持"决策依据为运维实证"表述；若 §3.1 W-2 选 b，按新口径改写 |
| S-5 | v6.4.1 审查记录不修的 2 条 P3（握手后许可证拒绝→500；cloakbrowser 二进制下载失败→500） | 旧版计划书（git 历史） | 保持记录不修，遇真机再归位 `not-configured` |
| S-6 | 未跟踪运行产物 **40+**：`solver88xx*.log`、`cache_*` 目录、`cfhealth_now.json`、`rotate_logs.ps1`、`local_solver.err.log` 等 | 工作树 | 建议入 `.gitignore` 或按用户既定决策清理（err.log 既定不处理） |
| S-7 | `evidence/R-1-stealth-20261119.json` 与 `evidence/R-2-20261111.json` 含明文 `cf_clearance`（绑出口 IP、短时过期） | `evidence/` | 既有证据惯例，风险有限；若对外公开仓库在意，脱敏后两份一起处理 |
| S-8 | `tests/test_service.py:917` 注释写"§4.1"（文档旧编号，本文件 §4.1 仍有效）；`research-assertions` 的 `strength_note` 指向"§2.4" | 代码注释 / 证据 JSON | 已对齐（本文件保留 §4.1 与 §2.4 编号），无需改 |

---

## 4. 决策与风险存档（仍有约束力）

### 4.1 风险登记

> 被 `solver/cache.py:401`（§4.1 R13）与 `tests/test_service.py:917`（§4.1 批次 C）引用——**本节编号不可变**。

| 编号 | 内容 | 约束 |
|---|---|---|
| **R9b** | glassdoor.co.uk 出口疑似被提分：同站当天连打 12 次后 60s 解不出 | 同一出口不反复打同一站；换出口必须换 `--egress-id`（`policy.md` §2 引用） |
| **R13** | WAL 切换竞态未确定性复现（同进程/跨进程持锁、90 次裸构造均未稳定命中） | 已有有界重试把概率压到观察不到，**不能宣称"不可能再发生"**；回归只覆盖重试逻辑（`solver/cache.py:401` 引用） |
| **R14** | 测试侧 `ResourceWarning: unclosed database` | 已修（v6.3 B4）：conftest 钩住 `solver.cache` 与脚本模式 `cache` 两个模块 |
| **批次 C 抖动** | 超大 body 客户端写一半收到 RST，约 1/30 读不到 413 | `DRAIN_MAX_BYTES`/`DRAIN_TIMEOUT` 有界读；用例同守"拿到 413"与"秒级收尾"（`tests/test_service.py:917` 引用） |
| **R10/R15** | 缓存命中路径 32 并发 p99 ≈1s；读路径串行进锁 | 单进程建议 ≤16 并发；实测无退化（hot 5959.6 QPS / p99 2.72ms） |
| **R-1 负结果** | stealth 注入真机 A/B 未通过（0/2），可能增加页面不确定性 | 默认口径待拍板（§3.2）；注入失败静默降级不影响主链 |

### 4.2 决策记录

| 编号 | 决策 / 现状 |
|---|---|
| **geoip（更新版 + 工作树警示）** | **HEAD 行为**：`service.py:429`（HEAD）自 ff36cc3（2026-11-13）`geoip=True, humanize=True`——万号运维实证指纹与出口 IP 地理脱钩是 CF 提分输入之一；代价：首次下载 ~116MB MMDB + `maxminddb` 依赖（requirements 已声明 `camoufox[geoip]`）。**工作树（未提交）**：已反转为 `CF_GEOIP=1` 才启用（默认关），且启动提示/engines 注释/SKILL.md 未随动——最终口径按 §3.1 W-2 拍板。 |
| **真机纪律** | 台账上限 100（11-19 重置），同站串行 ≥30s，换出口必须换 `--egress-id`，失败即停；CI 永远离线（`policy.md` §2） |
| **依赖取舍** | 生产不引 `prometheus_client`；dev 引 `hypothesis`+`ruff`；不引 `mypy`、FastAPI/pydantic（零新依赖） |
| **405 而非 501** | 该资源不支持的方法回 405+`Allow`（501 语义是"服务不认识方法"，且 501 不在 `STATUS_BY_CODE` 契约内） |
| **`SolveWithOptions` 不碰本地缓存** | 本地缓存键=域+出口，前提是产物恒为 clearance；`want=turnstile` 一次性 token 混入会污染整个 TTL，要求调用方显式单次使用 |
| **明确不做** | captchas 11 求解器全量真机验证；captchas 升主链路；换浏览器底座（含 lightpanda）；在线 demo/账号/支付；全站 3D/滚动劫持/粒子雨；用评分表做高数字；history rewrite（待拍板前不做） |

### 4.3 参考库结论（2026-11-05 重分类 + 2026-11-11 全库对标存档 + 2026-11-30 外部事实复核）

- `captcha-solver` 系已以 `captchas/` 形式接入；`ohmycaptcha`/`cipherwire__disarm`/`FlareSolverr` 已在 v6.2 整合；双档门禁/流量录制思路已落地。
- `lightpanda-io__browser`（Zig 无头浏览器）：P3 观察，JS 覆盖面与反检测未知，不建议换底座。
- 纯协议复现类（`CaptchaFoxChallengeSolver`、`CloudFlareInvisibleSolver`）与 cfsolve 同族，无新增工程手段。
- 付费 API 客户端（`nonecap`/`nopecha`/`cf-turnstile-token`）违反 `policy.md` 红线，排除。
- **Kasada**（2026-12-12 复核后改写）：形态**两族**——①浏览器 mint sidecar（`B00H0O__kasada-solver`：Node 20 + 有头 Chrome + 隔离 context；自述冷启 8.6s / 热 4.4s、2 并发、`ct` ~30min 且绑出口 IP+UA+cookie）；②V8 realm + 录制对象图的二进制 sidecar（`proofofbots__web-re-toolkit`：运行时**不需要**浏览器，`clients/kasada/src/lib.rs` 声明 `needs_v8:true, needs_chrome:false`，但仓库 61.4k 行 Rust、每浏览器 build 一份 ~600KB profile）。另存在**部署级弱配置**路径（`JWally__dfp-redteam-kasada`：裸 GET `ips.js` 即返回 cleared `ct`，`cd/h` 仅存在性检查）——必须逐站实测，不可外推。本项目已可选装 camoufox/pydoll，"与零依赖冲突"不再是主要理由；真实成本是第二运行时 + 每次 mint 秒级 + 30min TTL + 出口绑定。**触发条件**：出现必须解 Kasada 的真实站点，且弱配置探测失败。**结论：暂不立项，保持记录**；立项前先过 SKILL.md 的新增方法判定，检测侧可加"先探弱配置"的前置步骤。
- **cfsolve 上游**：2026-11-07 起不收 PR、建议 fork、作者明言数周后停维护（README 本轮实查复核，属实）。
- `scrapfly/Antibot-Detector`（NPOSL-3.0）与 `captcha-solver`（无 LICENSE）：许可结论已进 `NOTICE`，detect 特征表为自有整理（12e35af）。

### 4.4 审查记录

| 轮次 | 范围 | 结论 |
|---|---|---|
| v6.0 独立复审 ×3 | 研究工程化 | 修 7 条真缺陷（研究指标 schema 错配/三态伪造、脱敏闸门失效、diff 判据回退等） |
| v6.3.1 收口 | 公开站 + 两页 UI | 门禁补齐（check-env/check-out/OG/og:image 12 页）；CI 全绿 |
| v6.3.2 独立审查 | `74c72db..928ab6a` | 3 Critical + 7 Should-fix，逐条核实成立并修复 |
| v6.4 独立审查 | 工作树全部改动（C1–C5、D1–D2、A1、V-1/V-4/V-5、三道门禁） | 1 P1 + 1 P2 + 6 P3，逐条核实成立并已修 |
| v6.4.1 真进程 E2E + 独立审查 | `scripts/e2e_local.py` 全 40 条 | 1 P1 已修（cloakbrowser 无 license → 503）；Verdict: Approve；另 2 条 P3 记录不修（S-5） |
| v6.4.2 站点同步 | `site-ci` 失败日志 | 1 P2 已修（`/changelog` 头条+数字与 facts 同步） |
| v6.4.3 全量验收复核 | 发布候选全量 | 首轮 Request Changes（1 P1+1 P2+4 P3）修复后 Approve；CI 双绿 |
| v6.6.0 发布 diff 复审 | `v6.5.1..HEAD` 四域（service/scripts/tests-a/tests-b） | 全 PASS（service 首轮 2 处微调已修；scripts 模型空输出按等价验证判定并如实记录）（`RELEASE-6.6.0.json`） |
| **2026-11-30 三文档审计** | 三份状态/方案/指南文档 × 仓库实态 | 86 点：62 真实完成 · 6 部分 · 3 未完成 · 11 文档滞后 · 3 阻塞 · 1 不适用；本文件即审计合成产物（`plans/证据/audit-2026-11-30-三文档验收.md`） |

**Approve 语义**：严格审查后未发现阻塞性问题，不是"代码完美"。新节点标 Done 前必须有 Approve 记录（`policy.md` §3 引用）。

---

## 5. 文档地图

| 想知道什么 | 看哪里 |
|---|---|
| **状态 / 待办 / 决策 / 风险** | **本文件（唯一状态源）** |
| 2026-11-30 审计的逐点证据 | `plans/证据/audit-2026-11-30-三文档验收.md` |
| 被合并的三份原件（R-1 方案 / 改进指南 / 旧状态清单） | `plans/archive/audit-2026-11-30-被审计文档/` |
| 系统边界与承诺 | `docs/项目规格.md`（冲突以它为准） |
| 接口契约 | `docs/API.md` + `docs/openapi.json` |
| MCP 接入 | `docs/MCP.md` |
| 质量门禁数值 | `policy.md` |
| 测试数/覆盖率/版本单一事实源 | `docs/facts.json`（`validate-docs.mjs` 把关） |
| 覆盖率盲区逐模块理由 | `docs/覆盖率盲区标注.md` + `docs/coverage-policy.json` |
| 结论库 | `docs/findings.json`（`validate-findings.mjs`） |
| 历史施工图（v1.1→v5.0） | `plans/archive/`（结论勿再引用） |
| 验收证据 | `plans/证据/` + `evidence/` |
| cfsolve 构建/装配 | `docs/纯协议-cfsolve.md`；`python run.py cfsolve-setup` |
| 过盾方法选型 | `.claude/skills/cf-bypass-methods/SKILL.md` |
| 版本变更史 | `CHANGELOG.md` |

## 6. 验证命令速查

```text
python -m pytest tests/ -q                                         # 全量（1279 收集；HEAD 基线 0 红）
python -m pytest tests/test_console.py tests/test_statuspage.py -q # 两页 UI（42）
python scripts/verify_ui_e2e.py                                    # 两页真浏览器验收（需 CHROME_PATH）
cd gocfsolve && go test -count=1 -race ./...                       # Go 58
node scripts/validate-docs.mjs --coverage-json=coverage.json       # 文档数字一致
node scripts/validate-findings.mjs; node scripts/validate-openapi.mjs
node scripts/gates.selftest.mjs                                    # 门禁自测 26/26
node scripts/validate-doc-commands.mjs                             # 文档命令对账（18 份）
python scripts/check_repo_hygiene.py
ruff check solver/ scripts/ tests/ --select E,F                    # 本地 0 告警（尚未进 verify）
cd site && npm run build && npm run csp && npm run verify:csp && npm run verify:site && npm run test:e2e && npm run test:content
```

---

## 7. 2026-11-30 实施记录（v6.7.0 工作树批次）

- **已落地**：G-01（请求级 proxy×Camoufox 500）、G-02（`_family_pids` 引号 PID）、G-03（[5,300] 与单后端 router 契约）、G-04（geoip 单一开关，默认开 + `CF_GEOIP=0`）、G-05（纯协议零后端启动拒绝 / prewarm 走 router / compat 回归）、G-06（API/规格/SKILL/README/openapi/run-pool 同步）、G-07（stealth 默认关 + `--stealth`）、G-08（ruff 进 verify 第 15 步与 CI）、G-09（RELEASE-6.6.0 勘误）、G-13（.gitignore 收运行产物）、G-15（proxy 能力矩阵）。G-11 的 Windows CI job 已写入工作流，首跑待推送。
- **验证（2026-11-30 本机）**：pytest **1286 passed / 9 skipped**（1295 收集）；`solver/` 覆盖率 **90.33%**（69 模块全过）；Go 58 `Test*` `-race` 全绿；ruff E/F 0；validate-docs 13 处 / openapi 14 操作 / findings 54 / gates.selftest 26/26 / doc-commands / repo-hygiene 全绿。
- **环境阻塞**：本机 camoufox 二进制未 fetch、cfsolve 未配置 → e2e / service-report 未执行（指南 B-1/B-2）；首次启动尝试下载 GeoIP MMDB 亦会拉长就绪时间。`evidence/e2e-local.json` 保持 v6.6.0 原样。
- **未实施**：G-10（R-3 真机批次）、G-12（缓存并发实验）、G-14（敏感面拍板）、G-16（stealth 修正）、G-17（站点上线）。

---

## 8. 2026-12-12 参考对标批次（归档副本 `plans/archive/plans-20261217/参考的结果计划指南.md`）

- **已落地**：cfsolve 错误映射补齐（7 类，兼容 Display/Debug/真实 stderr 三种形态）；`/solve` 错误契约新增 `retryable`（含 Go 客户端读取）；`unsolved` 的永久失败点（不支持厂商、sitekey 不匹配）显式 false；录制手册补 `--trust-ca`/时序参考/快照覆盖警告；运维文档补 FlareSolverr ≥3.5.2；§4.3 Kasada 记录按两形态与成本数字改写；规格新增 L13（pydoll `screenX/Y` 缺陷）。
- **验证**：定向 129 passed；全量 **1320 passed / 9 skipped / 2 failed**（两条 `test_compat` 红灯来自并发会话的 `solver/multicaptcha.py` 改动，非本批）；Go ok；openapi 14 操作一致；doc-commands 18 份通过；ruff 0；`validate-docs` 仅剩版本号一项（CHANGELOG 6.7.1 vs facts 6.7.0，属并发发版批次）。
- **阻塞**：detect 三条信号（需 Shape/Akamai 真样本）、pydoll 双臂 A/B（需目标站 + Chrome 环境 + 记账预算）。
- 详见归档副本 `plans/archive/plans-20261217/参考的结果计划指南.md` §6.6。

---

## 9. 2026-12-17 参考对标剩余工作包收口（v6.9.0）

- **WP-04 落地**：`scripts/stealth_check.py`（移植 `cap` 的 `detectAutomation`：8 gating + 1 risk 标记；真实 Camoufox 探针，字体宽度用隐藏 span 的 `getBoundingClientRect().width`）。真机基线 `geometry_quantized` 不通过（13/17 整像素、3 distinct），`--stealth` 额外命中 `native_tamper`（getImageData/getParameter/RTCPeerConnection 被覆写）→ stealth 维持默认关闭，重启门槛已量化。证据 `evidence/stealth-check-20261217.json`、`evidence/stealth-check-stealth-20261217.json`。
- **WP-07 落地**：MCP `cf://health` resource（`solver/mcp_server.py`，docs/MCP.md 同步）。
- **WP-03 完成**：`Tab.execute_command` 可发 `Page.addScriptToEvaluateOnNewDocument`（本地两源页面证注入到达跨源 iframe）；真机 A/B 2×2（台账 64→69/100）发现并修复 `PydollBackend` 退出 Turnstile 上下文后立刻读 cookie、漏掉约 3s 后下发的 `cf_clearance` 的缺陷（`COOKIE_GRACE=10s` 轮询）；修复后两臂均通过 → screen 偏移补丁不采纳，规格 L13/docstring 改写为 A/B 结论。证据 `evidence/wp-03-pydoll-ab-20261217.json`。
- **WP-02 关闭（实验未通过，不写代码）**：25 站 GET 样本中三条候选信号零阳性；随机路径正则在 body 上每页误报 8–245 次；像素挑战地址对非 JS GET 返回空体；无 Shape `?seed=` 阳性样本。证据 `evidence/wp-02-detect-signals-20261217.json`。
- 详见归档副本 `plans/archive/plans-20261217/参考的结果计划指南.md` §6.8。
- **发版与站点**：tag `v6.9.0`（`d159e81`）+ GitHub Release；站点版本同步导出 `6e84d3b` 部署 gh-pages `7529875`，live-e2e 14 路由/39 视口/axe 0、HTTP 矩阵 24/24、站点复审 r8 PASS、`site-acceptance.json` 重签。`ci` 49955587424 与 `site-ci` 49957546512 在 `74dc0c9` 全绿；`74dc0c9` 同时恢复三个杂散 revert 撤销的功能提交（内容与 `d159e81` 一致）。

---

## 10. 2026-12-17 v6.9.1 收口缺陷修复与站点内容修正

- **代码修复（`0f2bb04`、`198dcb0`、`fefe7bd`）**：pydoll 导航等待扣除 `COOKIE_GRACE`（保留 10s 宽限）；`SolverClient._request` 把读超时/连接重置收敛为 `SolverClientError`，MCP `cf://health` 据此回结构化 error 且其余异常继续冒泡；401/404/405 错误体补 `retryable:false`、405 纳入 `_track_inflight` 并带 `request_id`；`stealth_check.py` 新增 `--egress-id`；控制台 `#audit` 窄屏卡片内横向滚动。
- **站点内容修正（`147be36`、`198dcb0`、`4f152ca`）**：S-1 udemy 撤回表述、S-2 首页 CTA → `/docs/#api`、S-3 回放窗口统一 25 分钟（1500s 上限）、S-4 check-env 拦截 path URL + 空 base、S-7 快速开始注释与 PowerShell 标签、S-8 404 页 `rootViewport`、D-05 `tests.python` 1466、D-08 README ui-shots 参数。
- **复审与验收**：`run.py review --review-base v6.9.0` 12 域聚合 PASS（10 PASS/2 SKIP，0 P0/P1/P2）；四轨 UI 70/70、真实调用 46/46、E2E 40/40；`evidence/acceptance.json` overall=passed；站点复审 r9 PASS（`6e84d3b..4f152ca`，3 项 P2 登记，其中 `id="api"` 已导出 HTML 实证）；深度复核 `reports/deep-review-2026-12-17.md`。
- **发版与站点**：tag `v6.9.1` + GitHub Release（`reports/release-6.9.1.md`）；导出 `4f152ca` → gh-pages `be580dc`（Pages build success）；live-e2e 14 路由/39 视口/axe 0、HTTP 矩阵 24/24；`evidence/site-acceptance.json` 重签。`ci` 49987202884 与 `site-ci` 49987202885 在 `cfafb97` 全绿。
- **遗留**：check-env placeholder 分支与 `SITE_BASE_PATH` 组合、site.ts zh 6.9.1「改为」措辞、控制台滚动提示（均 P3）；D-02 杂散 revert 事件根因未定性（已排除项与时间线见深度复核报告，无复发迹象）。

### 10.1 收口后挂机审计（2026-12-17 晚，未发版）

- **文档 12 处事实不一致已修**（只读子代理核对）：README 最近验收改 v6.9.1（1466 项 / 10 实审 2 SKIP / 91.07%）、25 分钟（`--ttl 1500` 上限）口径、service.py 3454 行；站点流水线/新人上手截图目录与 1466；known-issues 三条过期改已修；技能数字；release-6.9.1 回滚命令改为实测写法。
- **CI 供应链**：`ci.yml` 12 处 action 钉 40 位 commit SHA（与 site-ci.yml 一致），`CHANGELOG.md [Unreleased]` 记录。
- **实跑**：`run.ps1 help` / `.\run.bat help` / `run.ps1 smoke --port 8907` 全部 exit 0（11.13s）；回滚 `git revert --no-commit v6.9.0..v6.9.1` 实测无冲突且暂存树 == v6.9.0。
- **联网调研**：采纳 ci.yml SHA 钉死；site-ci 的 tag 触发保持（刻意发版门）；OWASP API2/7/8 快速复核通过；CI-2..CI-5 记 backlog 第七轮。
- 详见 `workflow_status.md` 同批记录与 `reports/change-report-2026-12-17.html` §9–§13。

### 10.2 计划文档归档删除（2026-12-17，用户拍板）

- 用户拍板删除根目录 `参考的结果计划指南.md`（Phase A 参考对标分析与路线图）：全部工作包已处置（WP-01/05/06/08/09 DONE、WP-04/07 DONE、WP-03 DONE、WP-02 CLOSED 实验未通过不写代码），M0–M5 全 DONE，无未决策项。
- 归档副本 `plans/archive/plans-20261217/参考的结果计划指南.md` + `archive-manifest.md`（sha256 `0da6e668…3107`，与原件删除前全等）；引用已解耦（本节 §8 三处、审计注记、`plans/README.md`、`workflow_status.md`）。回滚：`git checkout <sha> -- 参考的结果计划指南.md` 或复制归档副本。

### 10.3 第二份参考对标文档归档删除（2026-12-17，用户拍板）

- 用户拍板删除根目录 `验证码求解参考的结果计划指南.md`（Phase A 上游↔副本差分审计）：B-P1-1 real_page 接线、B-P2-1 post_fetch 逐条 SSRF 守卫、B-P2-2 verify_url 暴露 DONE（v6.7.1），Phase B 复审 C1 修复，真机机械链路 PASS；B-P2-3（`captchas/` 许可归属书面确认）与真机 stealth 为外部项，用户 2026-12-17 拍板「不管他了」不再追（关闭）。
- 归档副本 `plans/archive/plans-20261217/验证码求解参考的结果计划指南.md`，sha256 `bdf255fb…0cbb` 与原件删除前全等，清单见同目录 `archive-manifest.md`。回滚：`git checkout <sha> -- 验证码求解参考的结果计划指南.md` 或复制归档副本。

## 11. 2026-12-28 FlareSolverr 兼容层 B-P1-1 收尾（参考对标 · GoAndBypassCloudflare）

- **Phase A**（2026-12-27）：对标 `athuld/GoAndBypassCloudflare` v3.0.9 → P0 无、P1 一条（FlareSolverr 服务端兼容层，L2）、P2 一条（gocfsolve TLS 指纹回放，条件触发）、P3 只记录。状态文件 `计划书/FlareSolverr兼容参考的结果计划指南.md`（终版 787 行）。
- **B0 拍板**：Q1=立项（`request.get` 含一次性回放填 `solution.response`，不落盘不缓存）；Q2=`--flaresolverr-token` 独立参数（默认空=沿用 Bearer；设置后 `/v1` 额外接受 `x-auth-token` 头）；`request.post` / `screenshot` 显式不支持。
- **B-P1-1（commit `5c4431d`）**：新增 `solver/flaresolverr_compat.py`（248 行）、`tests/test_flaresolverr_compat.py`（37 用例）、`docs/FlareSolverr兼容.md`；`solver/service.py` 3860 行（`POST /v1`：`sessions.*` + `request.get`；无盾探测 → 直接回放；不支持防护 → error 信封）；`solver/bootstrap.py` 增 `--flaresolverr-token`（env `CF_FLARESOLVERR_TOKEN`）；`docs/openapi.json` 增 `/v1` + `flareTokenAuth`；`docs/API.md` 增一节；数字锚点 `python_tests` 1503 / `service_py_lines` 3860（1495 passed + 8 skipped，.venv Python 3.13.12）。
- **复审**：`scripts/review_diff.py` 4 轮——R1 code/docs FAIL → R2 solver FAIL、tests PASS → R3 FAIL → R4 solver-only PASS（0 P0/P1 + 6×P2 已处置）；证据 `evidence/code-review-flaresolverr*.md`。
- **真机 Prowlarr 冒烟**：Prowlarr 3.2.1.5871 容器 + 本服务实进程 → Proxy Test 200 → 1337x 索引器 201 → Indexer Test 200 → `/api/v1/search` 80 条；期间发现并修复「无盾站点被强求解超时」语义缺口；证据 `evidence/flaresolverr-prowlarr-smoke.md`。
- **状态**：B-P1-1 DONE（已 commit，未 push）；B-P2-1 维持 BLOCKED（触发条件：出现「同 cookie+UA+出口 默认 Transport 403、换指纹 200」的实测样本）。
- **归档（用户 2026-12-28 拍板）**：`计划书/FlareSolverr兼容参考的结果计划指南.md` 归档至 `plans/archive/plans-20261228/`（+ `archive-manifest.md`，sha256 `899ae955…78a2` 与原件删除前全等）后删除。

## 12. 2026-12-29 v6.10.0 发版（FlareSolverr /v1 兼容层发布收口）

- **背景**：v6.9.1 之后 B-P1-1 等 15 个 commit 未发版；HEAD 上 `ci`（覆盖率门禁：`solver/flaresolverr_compat.py` 未在 `docs/coverage-policy.json` 登记）与 `site-ci`（check-acceptance：`site/data/benchmarks.ts` 在 code_sha 之后变更）双红。
- **修复**：`6bf4fab` 覆盖率策略登记（min 90）+ 复审域归属（service/tests-b）；`64f3242` 版本锚点 6.10.0（facts/openapi/Dockerfile/compose/规格/README/CHANGELOG/site.ts/test_ledger）；`de71203` `service_py_lines` 3932 同步。
- **复审 6 轮**（v6.9.1..HEAD，12 域 `claude -p`）：R1 tests-b 跨 host cookie 断言回放跳 + 域归属/上下文 → R2 maxTimeout 总预算贯穿 + 连接期对端校验 → R3 cookie RFC 6265 过滤 + 逐跳 proxy 判定 → R4 回放 Set-Cookie 回填会话 + host-only 绑定 → R5 session cookie 合并 + Domain 校验 + 3xx Set-Cookie → **R6 聚合 PASS（6 域实审 6 PASS / 6 SKIP，0 P0/P1/P2）**。提交 `5414dc1`/`bb8f0f3`/`927b4fc`/`7707ac8`/`eb16de4`。
- **验收**：UI 70/70、真实调用 46/46、E2E 40/40、复审 PASS；`evidence/acceptance.json` overall=passed（`3b3fb26`）。verify：pytest 1503（1495/8）、覆盖率 91.14%、70 模块门禁、openapi 15 操作、gates 26/26、findings 54。
- **站点**：本地门禁全绿 → 导出 `3b3fb26` → gh-pages `a102727` → r10 的 P2 措辞修正 `2032e87` → 重新部署 gh-pages `abe0e0e` → live-e2e 14/39/axe 0、HTTP 矩阵 24/24 → r10 重跑 PASS（0 P0/P1/P2）→ `evidence/site-acceptance.json` 重签；`ACCEPTANCE_REQUIRE_MASTER=1 check-acceptance OK`。
- **CI/发布**：`ci` 52370211921 @3b3fb26、`ci` 52375833360 @2fc8372、`site-ci` 52375833372 @2fc8372 全 success；tag `v6.10.0` + GitHub Release（说明 `reports/release-6.10.0.md`），证据 `evidence/release-6.10.0.json`。
- **遗留（P2 记录未改）**：`returnOnlyCookies` 非布尔真值、会话无 LRU 淘汰/隐式会话先建后败、cookie `expires` 未过滤、HTTPS 直连 TLS 握手后才对端校验、HTTPError 体内 read 超时文案、generic except 回显异常文案、redirect 链逐跳预算复检。B-P2-1 维持 BLOCKED。
- **发布摘要与发布计划（2026-12-29 落盘，用户拍板）**：`plans/archive/plans-20261230/v6.10.0发布摘要与发布计划.md`（T-04..T-13 于 2026-12-30 全部闭环后归档删除；发布摘要 + P0→全部完成任务表 T-04..T-13）。拍板：D-1 落盘 `计划书/`；D-2 P2-1/2/3 下一批立刻修（T-05/06/07）；D-3 P2-4 升级 P1 立即修（T-04）；D-4 `/v1` 压测基线本轮立刻补（T-08）；D-5 下一批全部 P2 一次修完（T-09/10/11/12）；D-6 T-06 做失败回滚 + 简单 LRU；D-7 复审基准 `v6.10.0`、发 `v6.10.1`；D-8 B-P2-1 立项先做（T-13）；D-9 T-13 A/B 真机预算批 12 次（台账 69→81/100）；D-10 T-10 与 `/solve` 异常口径一起收敛。

## 13. 2026-12-30 v6.10.1 发版（FlareSolverr /v1 复审收口 + TLS 指纹回放选项 + /v1 压测基线）

- **范围**：`plans/archive/plans-20261230/v6.10.0发布摘要与发布计划.md` T-04..T-13 全量落地（P1-3 HTTPS 握手前对端校验、returnOnlyCookies 严格布尔、会话回滚 + LRU、cookie RFC 6265 删除语义、HTTPError 体超时、redirect 逐跳 deadline、generic except 固定 `"Internal error"`、/v1 压测基线、backlog CI-2..CI-5 评估不采纳、B-P2-1 TLS 指纹回放选项 + 真机 A/B）。
- **复审**（`--review-base v6.10.0`）：r1..r10 迭代修复（service：delete 标记落会话表、LRU 守卫、`_implicit` 回滚五重守卫、max-age 判空；runtime-go：指纹客户端保 Timeout/CheckRedirect/Jar、tlsab 单请求契约；scripts：check_egress 唯一代理精确身份、脱敏、conclusion 顺序、直连模式剥离环境代理 P1、离线单测）→ accept #4 聚合 PASS（6 实审 6 PASS / 6 SKIP）。
- **验收**：UI 70/70、真实调用 46/46、E2E 40/40、复审 PASS；`evidence/acceptance.json` overall=passed（`644ef66`）。verify：pytest 1510（1502/8）、solver 覆盖率 91.48%、70 模块门禁、validate-docs 13 处、openapi 15 操作、gates 26/26、Go 60、findings 54、e2e 40/40、smoke。
- **站点**：本地门禁全绿 → 导出 `964911a` → gh-pages `50ef8c5`（r11 的 2 条 P2 合入 964911a 后重部署）→ live-e2e 14/39/axe 0、HTTP 矩阵 24/24 → r12 PASS（0 P0/P1/P2）→ `site-acceptance.json` 重签（`487683d`）。
- **CI/发布**：`ci` 52614085221 @ `487683d` success、`ci` 52610992347 @ `964911a` success；tag `v6.10.1` + GitHub Release（说明 `reports/release-6.10.1.md`），证据 `evidence/release-6.10.1.json`、站点证据 `evidence/site-acceptance.json`。
- **遗留（P2 记录未改）**：`_purge_locked` 过期但 active>0 的会话在 create/names 仍视为活（等租约释放后 purge）；随机 session 名 + 无挑战页会留 UA-only 隐式会话（无默认 TTL）；bp21 `solve()`/`check_egress()` 未归一 `--solver` 尾斜杠；direct 模式 /health 无 schema 校验；loadtest flare 未覆盖 401 分支。

## 14. 2026-12-30 v6.10.2 补丁发版（/v1 returnOnlyCookies 无盾修复 + /v1 真进程 E2E + 发布后深度复核）

- **修复**：`_flare_request_get` 探测条件改为「无 proxy 即探测」——`request.get` + `returnOnlyCookies:true` 对无盾站点此前会进求解、跑满 `maxTimeout` 后 500（`scripts/e2e_flare_v1.py` V09 实抓）；带 proxy 的 `returnOnlyCookies` 仍不探测（同出口承诺，known-issues 已知限制）。
- **新增**：`scripts/e2e_flare_v1.py`（/v1 真进程 E2E 18 项，补 e2e_local/realcalls/smoke 都不打 /v1 的盲区）；`reports/deep-review-2026-12-30.md` + `evidence/ui-visual-audit-2026-12-30.json`（人眼审后端 5 + 站点 6 张；Pages/CDN 与账号级设置实测）。
- **复审**：`--review-base v6.10.1` 12 域：service / scripts / tests-b 实审 PASS（service r1 的 P1 复验不成立 → r2 PASS），9 域 SKIP；站点 r13 PASS（2 P2）→ `a81b7d8` 修 → r14 PASS。
- **验收**：accept #5 overall=passed（UI 70 / realcalls 46 / E2E 40）；verify exit 0（pytest 1510、1502+8、solver 91.48%）；站点导出 `a81b7d8` → gh-pages `85e1f02`，live-e2e 14/39/axe 0、HTTP 24/24，`site-acceptance.json` 重签。
- **发布**：`ci` 52644428606 @ e628eac / 52648504813 @ 058cd1b / 52650015948 @ a81b7d8 success；tag `v6.10.2` + GitHub Release（`reports/release-6.10.2.md`、`evidence/release-6.10.2.json`）。

## 15. 2026-12-30 终局计划文档审计与清理

- **扫描**：`计划书/` 16 份 → 6 份 2026-12-16 原件保留（D-07 维持：删除门①2026-12-16 台账快照仍含 12 未完成 / 34 部分完成 / 11 阻塞，②D-1/D-2/D-3/R-3/历史 key 改写/captchas 许可仍开放）、`backlog-2026-12-12.md` 保留、8 份历史审计保留、1 份归档删除；`docs/`、`reports/`、根目录无计划类文档；范围外 `git ls-files '*.md'` 命中 `captchas/aliyun/MOSS-号池集成-验收与缺口总表.md`（保留，含未闭环下一步）。
- **归档删除**：`计划书/v6.10.0发布摘要与发布计划.md`（T-04..T-13 10/10 已闭环，§11 无未决）→ `plans/archive/plans-20261230/v6.10.0发布摘要与发布计划.md`（sha256 `7a4ba132…559e`，mtime 保留）后删除；manifest 同目录。
- **引用**：§12 第 444 行、§13 第 448 行、`workflow_status.md` v6.10.1 批次输入行、change-report（§1–§9 折叠区）共 4 处改指归档路径；`plans/README.md` 归档行；CHANGELOG `[Unreleased]`。
- **证据**：`计划书/计划文档审计-20261230.md`、`evidence/plan-doc-cleanup-2026-12-30.json`；validate-docs 13 处一致。

## 16. 2027-01-01 v6.11.0 发版（公开站「信号仪表」改版：Vibe UI/UX P1–P6 + 处刑复审收口）

- **范围**：`计划书/VIBE_UIUX_Framer_SEO_执行指南_v1.0_2026-12-31.md`（v2.1）P1–P6 全量落地 + 处刑复审收口（D-01…D-12 / B-13…B-18）。视觉「信号仪表」：暗/亮双主题 13 色 OKLCH 换血 + 圆角 14/10/6 + 3D 色板对齐；BenchTabs（motion 15.1.0 懒加载，ARIA tabs，server slot 回退静态图，import 重试 + boundary）；Related 内链 5 子页 ×3；keywords 18→25（lastReviewed 2027-01-01）+ 渲染页内容锚点门禁（per-locale，out/**/index.html 可见文本；18 anchored / 7 gap，floor 12）；sitemap x-default。
- **代码链**：Vibe P1–P6 `a0dd771`→`716800f`→`fc0d307`→`cf67cd3`（收口 `8d04279`）；处刑复审收口 `3b00e3f`→`e5f768c`→`30b35a7`→`33d1f3a`→`54f5e70`（收口 `bb77aac`，验收重签 54f5e70/13e6ad5，r9 PASS）；v6.11.0 版本锚点 `59a6482`（facts/openapi/Dockerfile/compose/规格/CHANGELOG/site.ts 6.11.0）；站点轮验收 `db9d84e`（code_sha=export=59a6482，gh_pages=c47cdd8，review r10 PASS）。
- **复审**（claude -p，`review_diff --paths site`）：r1 PASS → r2 PASS → r3 FAIL → r4 PASS → r5 FAIL → r6 FAIL → r7 FAIL → r8 FAIL → r9 PASS（0 P0/P1，6 P2 登记）→ r10 PASS（0 P0/P1，2 P2 登记）。每轮 FAIL 的 P1 全修并复验。
- **验收**：站点本地门禁 content 24/24 · build 12/2/404 · CSP 17/18 · bundle 144,242/155,000（three 243,420 · lazy 39,520/48,000 · css 8,082 · fonts 71,580）· seo anchor 18/7 · verify:site axe 0 · Playwright 69/69 · matrix 6/0 · basepath 14/30 · ui-shots 132/0 · LHCI 桌面 93·98 / 移动 93·98（TBT 310/140ms，机器负载）· validate-docs 13 处一致；线上 gh-pages c47cdd8：live-e2e 14 路由/39 视口/axe 0/failures=0、HTTP 矩阵 24/24；`evidence/site-acceptance.json` 重签。服务端无代码改动（最近四类验收仍为 v6.10.2 accept #5）。
- **发布**：`ci` 53094717355、`site-ci` 53094717442 @ `db9d84e` success；tag `v6.11.0` + GitHub Release（`reports/release-6.11.0.md`、`evidence/release-6.11.0.json`）；`reports/change-report-2027-01-01.html`（测验 8/8）。

## 17. 2027-01-01 计划文档审计（增量轮）

- **扫描**：`计划书/` 17 份（新增 `VIBE_UIUX_Framer_SEO_执行指南_v1.0_2026-12-31.md` v2.1）→ VIBE 指南保留（删除门①不满足：§8 未做 5 项 + B-15 元数据模板 + D-02 3D 重做 + r9 6 P2）；未闭环 8 条转 `backlog` 第九轮 VB-1..VB-8（首次入账）；六原件维持 D-07（外部阻塞项无变化）；历史审计/backlog 保留；本轮归档删除 0 份。
- **证据**：`计划书/计划文档审计-20270101.md`；validate-docs 13 处一致。

## 18. 2027-01-01 v6.12.0 发版（FlareSolverr /v1 request.post 支持 —— backlog FL-1）

- **范围**：backlog 第八轮 FL-1 —— `/v1` 兼容层 `request.post`（Prowlarr POST 型索引器缺口）：`postData` 必需（缺省/非字符串 → error 信封；空串合法照发空 body），求解后一次性回放按 `application/x-www-form-urlencoded` 原样作请求体（solution.response 为 POST 落地页）；重定向按浏览器语义（301/302/303 改 GET，307/308 保方法保 body —— urllib 只跟 GET/HEAD 的 307/308，`_GuardedRedirect` 手工续跳）；`returnOnlyCookies:true` 时 POST 仍真发（只省 response/headers，status/url 如实回传）。
- **代码链**：功能 `3fa94db` → 复审 r1 修 `8209091` → r2 修 `9a61848` → r3 留档 `906efe0` → 版本锚点 `b80c139` → 站点轮 `0613644` → accept #6 `173a88d`。
- **复审**（claude -p，全量 12 域，base v6.11.0）：r1 FAIL（service P1：returnOnlyCookies 跳过 POST）→ r2 FAIL（service P1：状态码占位 200）→ r3 PASS（0 P0/P1；2 P2 经复核不成立：308 需 Python ≥3.11 而最低 3.11；unredirected_hdrs 与 super() 同口径）；站点切片 r11 FAIL（切片误报）→ 带裁决上下文 r12 PASS（0 P0/P1，2 P2 登记）；accept 复审 12 域 5 实审 PASS / 7 SKIP。
- **验收**：accept #6（`evidence/acceptance.json` overall=passed）：UI 70/70 · 真实调用 46/46 · E2E 40/40 · review PASS；verify：pytest 1506 passed + 8 skipped（1514）、solver 91.51%（70 模块）、validate-docs 13 处、openapi 15、gates 26/26、Go 60、findings 54、e2e 40/40、smoke（首跑撞 HTTPS_PROXY 对 example.com 超时 → NO_PROXY 直连重跑）；e2e_flare_v1 19/19。
- **站点**：content 24/24 · build 12/2/404 · CSP 17/18 · bundle 144,247/155,000 · seo anchor 18/7 · verify:site axe 0 · Playwright 69/69 · matrix 6/0 · basepath 14/30 · ui-shots 132/0 · LHCI 桌面 100·99 移动 69·99（warn）→ gh-pages `ff75459`（deploy: static export b80c139）→ live-e2e 14/39/axe 0/failures=0、HTTP 24/24、changelog 含 6.12.0、benchmarks 含 1514 → site-acceptance 重签（b80c139/ff75459/r12）。
- **发布**：`ci` 53131894315、`site-ci` 53131894322 @ `0613644` success；tag `v6.12.0` + GitHub Release（`reports/release-6.12.0.md`、`evidence/release-6.12.0.json`）；`reports/change-report-2027-01-01-v6.12.0.html`（测验 8/8）。

---

*版本流：2026-11-18 重写（基线 v6.5.1，de81d8d）；2026-11-18 v6.6.0 发版记录；2026-11-30 **三文档审计合成**——原《项目总状态与待办清单》《R-1-自建stealth引擎方案》《下一步改进指南 v6.5.1→v6.6.0》三份合并为本文件并删除原件（备份见 `plans/archive/audit-2026-11-30-被审计文档/SHA256SUMS`），状态刷新至审计实测，新增 §3.1 工作树收口五卡与 §3.2 R-1 回退卡；2027-01-01 v6.11.0 发版记录（公开站「信号仪表」改版）—— §16；2027-01-01 计划文档审计（增量轮）—— §17；2027-01-01 v6.12.0 发版（FlareSolverr /v1 request.post 支持）—— §18。*

