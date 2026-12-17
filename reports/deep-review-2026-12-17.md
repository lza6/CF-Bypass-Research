# 深度复核报告（2026-12-17，v6.9.1 收口批）

范围：v6.9.1 批次（`0f2bb04` 代码修复 / `147be36`、`198dcb0`、`4f152ca` 站点内容 / `0d9fc71` 复审域归属 / `fefe7bd` 控制台窄屏修复）+ 四类验收产物（UI 70 项、真实调用 46 项、真进程 E2E 40 项、12 域独立复审）+ 站点 132 张截图与 6 项按钮矩阵。

## 1. 结论

- 验收四轨在 `fefe7bd` 全绿：UI 70/70、真实调用 46/46、E2E 40/40、独立复审聚合 PASS（10 域实审 PASS、2 域空 diff SKIP，P0/P1 无）。
- 复核中发现并修复 1 个真实缺陷：控制台审计表在 320px 宽撑出卡片、页面横向溢出（`fefe7bd`，`#audit { overflow-x:auto }`）。
- 2 张验收截图初看像缺陷，逐项复测后确认均为截图时序伪影，不是产品问题（见 §2.2）。
- 站点复审 r9 的 3 条 P2：1 条经导出 HTML 实证消解（`id="api"` 锚点存在），2 条为 P3 级文案/边界事项，记入 known-issues，不触发新的站点发布轮。
- D-02 杂散 revert 事件：根因未定性，已排除项与时间线见 §5；缓解已在 `74dc0c9` 完成，本版无复发。

## 2. UI 逐项复核

### 2.1 后端状态页 / 控制台（17 张，`plans/证据/ui-*.png`）

| 画面 | 观察 | 判定 |
|---|---|---|
| ready 状态页 / 控制台（1440、320、360） | 卡片刻度清晰；窄屏卡片纵向堆叠、按钮换行正常；页脚说明 token 只存 sessionStorage | 通过 |
| degraded（`/health` 503） | 黄色徽章 + 顶部说明「服务正在自愈或启动中：卡片来自本次响应，可能不完整」 | 通过 |
| wedged（worker 卡死） | 实心红徽章 + 「处置」行给出 `wedge_restart` 开/关两种指引；卡死原因写明 `budget=45s` | 通过 |
| no-token / invalid-token | 未填 token 时提示「填入 token 后自动显示」；401 时红色横幅指明「请确认输入的是服务端 .env 里的 CF_SOLVE_TOKEN；重新保存后页面会自动刷新」，token 输入框保留已保存占位但不回显值 | 通过；占位与横幅语义一致，保留不动 |
| 暗色（状态页、控制台） | 对比度正常，徽章/错误色语义不变 | 通过 |
| proxy 控制台 | 「出口 2 个（健康 1）」「冷却中 1 个」「未登记 IP 1 个（同 IP 的不同入口不共享缓存）」口径与 `--proxy` 行为一致 | 通过 |
| audit 控制台（1440） | 表头/固定窄列生效，时间列不再撑宽 | 通过 |
| **audit 控制台（320）** | 5 列表格在卡片内被右边缘裁切，整页出现横向滚动 | **缺陷，已修**：`#audit { overflow-x:auto }`（`fefe7bd`），表格改为卡片内横向滚动；重跑 UI 验收 70/70，`ui-audit-console-320.png` 重截 |

### 2.2 站点（132 张 `plans/证据/site-v2-2026-12-17/` + 6 张按钮矩阵）

- 16 路由面 × 320/768/1024/1440 × 明暗两套全部有图；首页 320 全页、docs 1440、changelog 1440 抽查：版式、导航、代码块标签（PowerShell）、25 分钟口径、changelog 6.9.1 卡片渲染正常，与 `CHANGELOG.md` 一致。
- 按钮矩阵 6 控件真实点击全部通过（0 失败）：theme-toggle / pipeline-stepper / scene-wall / faq / copy-button / mobile-menu。
- `faq-open.jpg` 里 FAQ 第一项已展开（▼）但看不到答案文本：`details > div` 带 220ms fade-in 动画，抓图落在动画首帧。断言 `open=true visible=true` 为真；真实浏览器点击后答案正常显示。**证据图伪影，非产品缺陷。**
- `theme-after-toggle.jpg` 里顶部导航与「已知限制（必须读）」标题重叠：该图在 `reload` 后立即截图，早于 `site-header--scrolled` 背景/模糊生效。用 Playwright 复测（滚动 1100px 后截图与 reload 后再测）：`header.className` 含 `site-header--scrolled`，`background-color: color(srgb 0.957 0.969 0.984 / 0.82)` + `backdrop-filter: blur(8px)`，正文不会透出。**证据图伪影，非产品缺陷。**
- r9 复审对 `Docs.tsx` 的 `id="api"` 提出了「无法证明 Section 透传 id」：导出 `site/out/docs/index.html` 中存在 `<section id="api" class="section section--tight">`，锚点落地成立，无需改动。

## 3. 代码层复核（复审聚合 + 自查）

- 复审 `v6.9.0..fefe7bd`，12 域：service / ui / core-mcp / core-runtime / runtime-go / site-app / site-tooling / scripts / tests-core / tests-b PASS，core-detect / tests-a SKIP（空 diff）；聚合 `VERDICT: PASS`，本轮 0 P0/P1/P2。
- `ui` 域（`solver/console_html.py` 1 行 CSS）单独复审：P0/P1/P2 均无，PASS。
- `solver/pydoll_backend.py` 归属 `core-runtime` 后该域从 SKIP 变为实审 PASS，未归属路径告警清零。

## 4. 遗留与登记（不触发本轮代码/站点改动）

| 项 | 级别 | 说明 |
|---|---|---|
| `site/scripts/check-env.mjs` placeholder 分支 | P3 | `SITE_ALLOW_PLACEHOLDER=1` 且 `SITE_BASE_PATH` 非空时 canonical 仍为 `http://localhost:3000`；受支持的本地流程不会同时设置两者（本地门禁无前缀、basepath 检查用 `NEXT_PUBLIC_SITE_URL` 带路径），记 backlog 待下个站点批次 |
| `site/content/site.ts` zh 6.9.1 措辞 | P3 | 「默认窗口改为 25 分钟」位于「站点修正」小节，`CHANGELOG.md` 写明是「表述由 30 分钟改为 25 分钟」；英文版用 "is stated as"，语义一致，记 known-issues |
| 控制台 320 审计表 | P3 | 修复后为卡片内横向滚动，未加滚动提示条；窄屏下可左右滑动查看「结果/耗时」列 |
| 验收截图时序 | P3 | `button-matrix.mjs` / 独立复测脚本抓图未等待 fade-in / reload 后样式就绪，只在证据图层面造成误导；脚本改动需重跑站点复审，本轮不改 |

## 5. D-02 杂散 revert 事件调查记录

事实：2026-12-17 09:18:23 +08:00（01:18:23Z）出现 3 个 revert 提交 `c06bbf0`（revert `af9ca29` stealth_check）、`9340f6f`（revert `13fd627` cf://health）、`d73c6e0`（revert `bc455b3` pydoll），作者 `lza6 <>`，默认 revert 提交信息，已推到 master。时间紧接主控 01:18:03–01:18:27Z 执行的一条畸形 `gh release create` 命令（反引号被 shell 展开）。`74dc0c9` 已 revert 这三个 revert，树与 `d159e81` 功能文件一致，CI 复验通过；v6.9.0 发布说明与 `evidence/release-6.9.0.json` 已记录。

已排除：
- git hooks：仓库与全局 hooks 目录只有 `.sample`，无活动 hook；
- 定时任务：`.claude/scheduled_tasks.lock` 停留在 2026-11-03，sessionId 不匹配；
- shell 历史：无 `git revert` 记录；
- 插件/全局 hook 脚本：无调用 `git revert` 的脚本；
- Claude 会话日志：09:15–09:25 窗口内除并发 new-api 会话（`f6c08b45`，当时在 `Desktop/公益服务网关/new-api` 执行命令）外，没有任何 CF 项目会话 jsonl 被写入；
- 畸形命令中的反引号 token：均为 `scripts/stealth_check.py`、`cf://health`、`cf_health`、`PydollBackend`、`cf_clearance`、`detect.py`、`reports/release-6.9.0.md`、`evidence/release-6.9.0.json` 等无害参数/路径，无 `revert` 字样。

结论：**根因未定性**；无证据指向任何持续存在的自动化机制。缓解：回滚已恢复并验证；此后所有提交与推送（本版 `0f2bb04..cfafb97`）无异常提交；Claude 会话与 CI 日志中未见重复模式。风险提示：如再次出现来源不明的 revert/提交，先停推、`git log --reflog` 比对时间线，再按 `74dc0c9` 方式 revert-of-revert 恢复。

## 6. 验证记录（本轮实跑）

- `python run.py ui` → 70/70（17 张截图，axe 0）
- `python run.py realcalls` → 46/46
- `python run.py e2e` → 40/40（24.5s）
- `python run.py review --review-base v6.9.0` → 聚合 PASS（EXIT=0）
- `python scripts/acceptance_report.py …` → `evidence/acceptance.json` overall=passed
- `node site/scripts/check-acceptance.mjs`（含 `ACCEPTANCE_REQUIRE_MASTER=1`）→ OK
- `python -m pytest tests/test_console.py tests/test_statuspage.py -q` → 42 passed
- `node scripts/validate-docs.mjs` → 13 处一致
- 推送后 CI：`ci` 49987202884 @ `cfafb97` success；`site-ci` 49987202885 @ `cfafb97` success；Pages build 49977861802 @ `be580dc` success
