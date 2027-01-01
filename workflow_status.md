# workflow_status

> 本文件是**批次轨迹账页**，记录滚动执行明细与证据指针。**状态裁决以 `计划书/CF-Bypass-Research-项目总状态与待办清单.md`（项目单一状态源）为准**；两者冲突时以该清单为准，并在 6.7.0 收口时把本文件登记进该清单索引。
> 最近更新：2027-01-01（v6.11.0 发版：公开站「信号仪表」改版 + 处刑复审收口 r5–r9 已入库；本轮版本锚点 59a6482 → gh-pages c47cdd8，复审 r10 PASS）。本文件只记录事实、证据与阻塞，不记录私有推理。

## 当前批次：公开站前端增强（plans/archive/plans-20261215/Web前端增强开发计划指南.md）

| 节点 | 状态 | 证据 |
|---|---|---|
| F-01 `.container` 被 Tailwind v4 工具类覆盖（809–1023px 容器钉死 768px） | Done | 实测前后对比；`site/app/globals.css:62` |
| F-02 视口回归矩阵 `site/tests/e2e/viewport.spec.ts` | Done | 修复前 5 红 → 修复后 34/34 绿 |
| F-03 触摸目标（nav 44px / 移动菜单 44px / 页脚 ≥32px） | Done | 新用例断言 |
| F-04 themeColor 对齐 `--bg` | Done | 双 layout diff |
| F-05 safe-area-inset（viewportFit cover + body padding-inline + skip-link max()） | Done | CDP insets 47px 仿真断言通过（真生效） |
| F-06 TableWrap 可访问名称（role=region + aria-label） | Done | 4 调用点 |
| F-07 hover 位移加 `@media (hover:hover)` | Done | diff |
| F-08 bundle 预算 CI 门禁 `scripts/check-bundle.mjs` | Done | 首跑 235,546/256,000 B；site-ci.yml 挂载 |
| F-09 token 扩展（space/radius/dur/ease/font） | Done | globals.css；body/pre 已引用 |
| F-10 `.scene` contain: layout paint | Done | diff |
| F-11 正文 1rem | Done | diff |
| F-12 LHCI 收紧规则 | 记录待时机 | 连续 10 次 CI 稳定后执行，未改配置 |

## 验证日志（2026-12-11 实际执行）

lint ✓ · typecheck ✓ · build ✓（NODE_ENV=production）· CSP ✓ · content 12/12 ✓ · tokens ✓ · contrast ✓ · seo ✓ · bundle ✓ · verify:site（14 路由，axe 0）✓ · Playwright **35/35** ✓（22 既有 + 13 视口矩阵，含 CDP safe-area 刘海仿真）· LHCI desktop 100×4、mobile 91–99 ✓。

独立审查（reviewer）：无阻塞项；3 Required（F-05 空操作 / clientWidth 口径 / site-verify 证据树不符）全部修复并复验；Suggestion（token 引用化、44px 断言、bundle 口径注释）一并处理。

证据文件：`evidence/site-frontend-2026-12-11.json`。`plans/证据/ui-v1/site-verify.json` 保持父提交版本（生成于含用户 6.7.0 批次的工作树，不冒充本树证据），待 6.7.0 批次收口时一并刷新。

## 批次：公开站 Vibe-Coding 视觉升级（2026-12-12，plans/archive/plans-20261215/站点Vibe-Coding升级计划指南.md）

拍板：P-1=A+B（OKLCH 同批）、P-2=M1–M5 全量、P-3=D1+D2+D3 全量。单批落地，一次全量验证。

| 节点 | 状态 | 证据 |
|---|---|---|
| OKLCH token 迁移 + glow 层 + 对比度门禁 oklch 解析 | Done | 13×2 token 往返误差 0；check-contrast OK |
| M2 视差 / M3 卡片光 / M4 数字滚动 / M5 FAQ 高度过渡（M1 以既有 rise-in 为准） | Done | Parallax/MetricValue 组件 + globals.css |
| D1 灯光光晕 / D2 ≤72 帧一次性入场 / D3 场景↔表格联动 | Done | three/*.tsx、SceneLink.tsx、SceneShell 受控 props |
| S1 关键词 12→18 行 / S4 三处内链 | Done | seo/keywords.json；Benchmarks/Docs/Security |
| E2E 更新（3D 入场帧预算断言、交互重试、FAQ 可见等待） | Done | 41/41 |

验证（2026-12-12 实际执行）：lint ✓ typecheck ✓ build ✓（SITE_ALLOW_PLACEHOLDER=1）· CSP 17 文件 18 hash ✓ · content 12/12 ✓ · tokens ✓ · contrast ✓ · SEO 18 行 ✓ · verify:out ✓ · bundle initial 239,079/256,000、three 243,420/266,240、css 7,597/25,600 B ✓ · verify:site axe 0 ✓ · Playwright 41/41 ✓ · LHCI 桌面 100×4（LCP 0.3s、CLS 0）、移动 100×4（LCP 1.2s、TBT 40ms）✓ · ui-shots 28 张 failures=0 ✓。

已知波动与限制：LHCI 移动首页单次 LCP 5.5s（两轮复测 1.2s/100 分，判定机器负载抖动）；真机 iOS/Android 与真实 GPU 下的 3D 观感待验证；正式域 D-1 未授权。

S2 追加（2026-12-12）：FAQ 每语言 5→7 条（cf_clearance 复用窗口、Turnstile token 与 clearance 区别），content/typecheck/lint/E2E 41/41 复验通过；ui-shots 重截。

本地压测（2026-12-12，不触生产）：python http.server 测试桩，5 并发×30s 共 35,960 请求全 200、内容 0 错、0 连接错误，~1.2k req/s（单线程桩上限）；20 并发时连接被 5s 客户端超时销毁（桩排队），成功请求内容零错误。生产为 GitHub Pages CDN，未做线上压测。

## 阻塞项

| 项 | 缺什么 | 影响 |
|---|---|---|
| 公开站生产部署（D-1） | Cloudflare Pages 凭证 + 域名绑定 | 本地/staging 级验证已全过；线上热更新未执行 |
| tag / release | 版本归属用户进行中的 6.7.0 未提交批次 | 本次以前端修复批次提交，未动 CHANGELOG |

## 环境坑

- 本机全局 `NODE_ENV=development` 会让 `next build` 在 `/_global-error` 预渲染崩溃（`useContext` null）。构建必须显式 `NODE_ENV=production`。CI 不受影响。
- `site/` 构建前先确认 3100 端口静态服务器不残留旧产物。

## 技能检查记录（W0 补做，2026-12-11）

- 仓库内：`.claude/skills/{cf-bypass-methods, cf-pure-protocol, graft}`；`AGENTS.md` 四类验收契约已读；`policy.md`/`test_ledger.md` 已读。
- 全局：`~/.claude/skills/` 已装 `four-track-acceptance`、`release-closeout-acceptance`（本项目实战 SOP）及 gstack/gsd 系列；Spec Kit 形态由 `gsd-spec-phase` 覆盖；未发现 addyosmani agent-skills 安装。无联网补装需求——现有技能覆盖本批全部任务形态。
- `.agent/skills/`、`docs/skills/`、`.agent/memory/` 不存在：本项目以 ICM + `~/.claude/skills` + 计划书为等价物。

## UI 截图验收（W1，2026-12-11）

- 脚本 `site/scripts/ui-shots.mjs`：28 张全页（4 视口 × 双主题 × 3 页）+ 交互态 4 张（菜单/场景/FAQ/主题）+ 10 张视口裁剪图 → `plans/证据/site-v2/`；脚本内断言：零横向溢出、菜单链接真实导航、场景 aria-pressed、主题 data-theme，failures=0。
- 人眼逐图审记录与 known issues（「读 API」文案待拍板；SwiftShader 下 3D 无质感属环境）：`evidence/site-ui-acceptance.json`。
- 交互断言补金（e2e 25 用例，新增 3）：复制按钮真实写剪贴板、FAQ 展开收起、header 滚动态；全量 38/38。

## 部署记录

- 2026-12-11 GitHub Pages 占位部署：gh-pages 分支（构建自 8700ed7，SITE_BASE_PATH=/CF-Bypass-Research）→ https://lza6.github.io/CF-Bypass-Research/ 。
  - 冒烟（线上实测）：首页 200（title/h1 正确、_next JS 资源 200、CSS 引用）、/en/、/benchmarks/、/how-it-works/、/security/、/sitemap.xml、/robots.txt 全 200。
  - UI 截图验收：live-1024-dark-home.jpg / live-320-light-en.jpg（HTTP 200、主题应用、零横向溢出、新 CTA「查看 API 文档」上线可见）。
  - `.nojekyll` 已随产物部署（资源 200 证明 _next 未被 Jekyll 剥离），404.html 自动识别（custom_404=true）。
  - 回滚：`git -C <gh-pages worktree> revert <deploy sha>` 推送后 Pages 自动重建；或对旧 SHA 重跑 scripts/deploy-gh-pages.ps1。
  - 后续：CF Pages 正式域待 D-1 凭证；线上逐路由深度 E2E 以本地 site-ci 为口径（子路径 baseURL 与现有 spec 的 goto 假设不兼容，未在线上重复跑全量）。

- 2026-12-12 Vibe-Coding 批次部署（main `be089c3`）：`scripts/deploy-gh-pages.ps1` → gh-pages `315dfce`。线上冒烟（实测）：9 路由（首页/en/benchmarks/how-it-works/docs/security/changelog/sitemap.xml/robots.txt）全 200；新 FAQ「cf_clearance 能复用多久」上线可见 = 版本标记确认；CSS 产物含 `details-content` 过渡与 `color-mix(in oklch)`（Tailwind/Lightning CSS 生成 hex + `lab()` 双档，旧浏览器降级 hex）；canonical/hreflang（zh-CN/en）为真实 origin；sitemap 绝对 URL；320px 英文页零横向溢出（线上截图 `live-1024-dark-home.jpg`/`live-320-light-en.jpg` 已更新）。
- 2026-12-12 sitemap lastmod 修复：`SITE.updatedAt` 2026-11-30 → 2026-12-12（footer「最后更新」与 sitemap lastmod 同步）；二次部署 → gh-pages `eb2affa`，线上 `<lastmod>2026-12-12` 实测生效；不存在的路径返回 404。
- 2026-12-12 收口：main `ba10848`（be089c3 → 49aef83 → ba10848）；GitHub Actions `ci` 与 `site-ci` 双绿；Release [`site-2026-12-12`](https://github.com/lza6/CF-Bypass-Research/releases/tag/site-2026-12-12)。语义版本号（v6.7.1）未发布：`docs/facts.json` 版本线由并行后端批次持有（6.7.0 → 在途 1331），站点条目在 CHANGELOG `[Unreleased]`，待后端批次收口统一发版。
- 补充实测：三处新内链真实点击均落到目标页（docs→benchmarks、en/security→en/docs、benchmarks→how-it-works）；首页 FAQ 渲染 7 条。- 已知（并行批次）：工作树 `docs/facts.json` 的 `python_tests` 1313→1331（后端在途批次），站点 `site/data/benchmarks.ts` 仍 1313；HEAD 两者一致（CI 绿）。该后端批次提交时须同步 `tests.python` 基准值与 `docs/facts.json`，否则 `test:content` 红。

## 批次：站点四类深度验收与缺陷收口（2026-12-12 第二轮）

计划源：`plans/archive/plans-20261215/站点全貌盘点与四类深度验收编排-20261212.md`。拍板：复审原通道重试 / 关键词补内容承载 / 保留视差+数字滚动并回写 / 后端批次接手。

- **W3 缺陷修复（全部落地）**：D-01 关键词承载（how 第 6 节承担 bot management/puppeteer/nodriver/curl_cffi/JA3；docs 补 cf_clearance 复用段；FAQ 每语言 7→8 条 ScraperAPI 对照）；D-02 `check-seo-freshness` 拒绝未来日期（1 天时区容差）；D-03 `deploy-gh-pages.ps1` 脏 site/ 标 `-dirty`；CodeBlock 复制三态（clipboard→execCommand→失败文案，6 调用点双语）；`benchmarks.tests.python` 1313→1331 对齐 facts。
- **W2 按钮级矩阵**：`site/tests/e2e/controls.spec.ts` 5 用例（墙场景↔等价表 `aria-current` 联动、三内链真实落地、复制失败显式提示、关键词承载断言、skip-link+主题切换后控件）；全量 e2e **46/46**（2026-12-12 实测）；`plans/证据/site-v2/matrix-*.jpg`。
- **C1/C2 文档回写**：美学计划 §4.5 修订（视差+数字滚动保留，附理由）；`site/README` 截图口径 38→28（脚本实产）；`evidence/site-acceptance.json` 更新（gate/ui/e2e note 刷新，overall 保持 partial——复审轨未关闭）。
- **W4 台账**：`test_ledger.md` §1.5 公开站台账（19 项验收→用例映射+按钮清单）；根 README 公开站节；项目总状态清单 §0.1 批次登记（含 C3 偏离：v6.7.0 先发，站点改打 site-2026-12-12）。
- **W3.5 后端批次收口（拍板 P-4 接手）**：标准环境 `uv run --with-requirements requirements.txt --with-requirements requirements-dev.txt python -m pytest tests/` → **1320 passed / 3 failed / 8 skipped，1331 collected（=facts.python_tests）**；3 个失败全部是 `tests/test_research.py` 的**既存环境失败**（已用 HEAD worktree 基线复跑证实同样 3 红，与批次无关）；批次引入的 2 个 `test_compat` 失败根因为 fake 模块缺新接口符号（`solve_hcaptcha_realpage`），已按真实接口补齐 fake 修复，88/88 复验通过；`validate-docs` 13 处一致。
- **W1 复审轨**：`claude -p` 两次探测（300s/900s）均 timeout，连接层不可达，W1 仍 blocked；按拍板不降级、不伪造 PASS，overall 保持 partial。
- **站点全链验证**：lint/typecheck/build/CSP 18 hash/content 12-12/tokens/contrast/seo 18 行/bundle/verify:site axe 0/e2e 46-46/LHCI 桌面 100×4·98–100（LCP 0.4–1.1s）、移动 95–97（LCP 1.2–1.3s、CLS 0）/ui-shots 28 张 failures=0。

## 批次：Turnstile 交互式点击（2026-12-13）

| 节点 | 状态 | 证据 |
|---|---|---|
| 信号桥（interactiveBegin → `data-cf-interactive`） | Done | `solver/challenges.py` 模板；单测断言字符串存在 |
| 点击策略（≤2 次 / 4.5s 间隔 / 无 token 才点 / 布局缺失跳过） | Done | `turnstile_should_click` 单测矩阵；`_collect_token` 接线 |
| 官方测试 key 真浏览器 E2E | Done | `scripts/turnstile_click_probe.py`：3x…FF 4/4（5.25–10.47s）；1x…AA 11.65s 无回归 |
| 文档与版本 | Done | `docs/challenges/turnstile.md`、`docs/项目规格.md` L13、CHANGELOG 6.8.0、五处版本同步 |
| 全量门禁 | Done | `run.py verify`（见该批次日志）；热路径压测 5758.6 QPS / p99 2.91ms / 0 错 |


## 批次：v6.8.1 验收补齐（2026-12-13）

| 节点 | 状态 | 证据 |
|---|---|---|
| D-01 四类验收证据绑定本版本 | Done | `evidence/acceptance.json` overall=passed（UI 70/70、realcalls 46/46、E2E 40/40、复审 PASS） |
| D-02 复审通道合规 | Done | `evidence/code-review-6.8.1.md`（claude -p，base v6.7.3，六域） |
| 复审 P1 修复 | Done | 选择器后备、DOM 错误通道、token 优先级；`8795f60`/`a9822d2`/`7fedd3f`/`612bf35`/`d654486`/`d879ec8` |
| UI 截图（后端/站点/线上） | Done | `plans/证据/ui-*.png`、`plans/证据/site-6.8.1/local|live` |
| 发布 v6.8.1 | Done | tag `v6.8.1`→`89c87c7`；Release https://github.com/lza6/CF-Bypass-Research/releases/tag/v6.8.1 |
| CI | Done | ci 49087370847（83482fc）success；site-ci 49086595205/49086599660（89c87c7）success；pages 49086656047 success |
| 部署 | Done | gh-pages `e3f76e6`（自 `89c87c7`）；线上 12 张截图 failures=0 |

## 下一步

- 真机 iOS（含横屏刘海）/ Android 手测（safe-area 与触摸目标）。
- 用户回留在工作树的后端 6.7.0 批次收口后，把站点修复并入版本记录。
- F-12 到时按规则收紧 desktop LHCI 阈值。

## 批次：计划文档闭环审计与清理（2026-12-12）

- 扫描：计划书 13 份 + 根目录参考 2 份 + plans/ 与 reports/（存档抽查合规）。
- 判定：保留 15、归档副本 2（`站点四类验收差距审计与执行编排.md`、`计划文档审计-20261211.md` → `plans/archive/plans-20261212/`，sha256 见 manifest）、**删除 0**（删除清单为空，理由见 `计划书/计划文档审计-20261212.md` §3）。
- 注记：两份历史文档头部加"已归档/被取代"状态注记，指向当前权威文档。
- 新增技能：`.agent/skills/plan-doc-audit.md`（第 9 件）。
- 报告：`计划书/计划文档审计-20261212.md`；HTML 报告增 §7.5。

## 发版：v6.7.1（2026-12-12）

- 内容：公开站视觉/SEO 批次 + 万盾嫁接层 real_page/verify_url 接线 + `/solve` 错误契约 `retryable` + cfsolve 错误映射 7 类。
- 验证（本机实跑）：pytest 1326 passed / 9 skipped；Go `-race` 59 Test 全绿；`run.py verify` 15 步全绿；E2E 40/40；UI 70/70（真 Chrome）；loadtest hot 4,827 QPS / p99 14.46 ms / 0 错；site build + CSP 17/18 + content 12/12 + Playwright 46/46；门禁 selftest 26/26、validate-docs/openapi/findings/doc-commands、repo hygiene 全绿。
- 独立复审：reviewer 子代理 Request Changes（2 阻塞：真实 Display 判据缺失、测试用不可达文案）→ 已修复并复验，报告 `evidence/code-review-6.7.1-service.md`；`claude -p` 通道两次超时，如实记录。
- 发布：master `f8f8872`；CI `ci` + `site-ci` 双绿（见 run 记录）；tag/Release 见 GitHub。
- 部署：GitHub Pages 由 `scripts/deploy-gh-pages.ps1` 热更新（gh-pages 分支），线上 7 路由 200 且 `/changelog/` 可见 6.7.1；回滚=对 gh-pages 上一次 deploy commit `git revert` 后推送。
- 待办转出：WP-02（detect 三条信号，缺 Shape/Akamai 样本）、WP-03（pydoll `screenX/Y` A/B，pydoll 无注入点）、WP-04/WP-07 未批准。

## 发版：v6.7.2（2026-12-12）

- 内容：复审闭环（verify 拒收 solved:false / cfsolve 错误只看最后行首 `Error:`、崩溃兜底后置且可重试、Turnstile 码分流（官方表 Retry=No 的 110100/110110/110200/200100/400020/400021/400070=配置，110600/110620/200500/300*/600*=瞬态）、`retryable` 契约钉死与 Go 字段透传）+ 万盾嫁接层 SSRF/畸形输入/签名绑定用例 + 公开站 count-up 首帧防闪、复制焦点归还、场景映射单一来源、空 stages 兜底。
- 验证（本机实跑，commit `51a2f33`）：pytest tests/ **1348 passed / 9 skipped（1357 collected）**；Go `-race` 59 Test 全绿；`run.py verify --skip-research-doctor` 全绿（research-doctor 因 `D:\参考项目` 上游示例二进制未构建而失败，该步只影响 stage2 结构断言）；acceptance tracks **UI 70/70、realcalls 46/46、E2E 40/40**（含真浏览器，证据 JSON 的 git_sha 同为 `51a2f33`）；独立复审 service r4 + site r2 双 PASS → `evidence/acceptance.json` overall=**passed**。CI：`ci`（`51a2f33`）success；`site-ci`（`1390fa2`）success，site/ 自该 SHA 起未改动，路径过滤未触发新跑。
- 站点：build/CSP/content 12-12/typecheck；ui-shots 28 张 failures=0，Benchmarks 1357/59，FAQ 为真实点击展开；截图 2026-12-12 重拍。
- 发布：见 tag `v6.7.2` 与 GitHub Release；gh-pages 热更新，线上校验 6.7.2/1357。

## 技能检查记录（2026-12-12，终局收口轮）

- 本地技能：`.agent/skills/` 9 件套齐全（add-new-api / add-new-feature / release-checklist / incident-rollback / verification-matrix / code-review-checklist / project-audit-sop / high-concurrency-checklist / plan-doc-audit）；本轮用到 release-checklist（第 14–16 条为本次新增）、plan-doc-audit、verification-matrix。
- 外部技能：未安装 Spec Kit 与 addyosmani/agent-skills；现有项目脚本（run.py/acceptance_report/review_diff）+ 9 件套已覆盖本轮全部需求，未新增安装（避免引入无必要依赖）。
- 规则文档：读取 `AGENTS`/全局与项目 CLAUDE.md、`.agent/memory/*`、`policy.md`、`test_ledger.md`；`project_specs.md`/`db_structure.md` 不存在，以 `计划书/CF-Bypass-Research-项目总状态与待办清单.md` 为状态源（本轮更新 §0.2）。
- 记忆判定：已验证范围（v6.7.0/6.7.1 记录）已过时 → 已追加 v6.7.2 与本轮 hardening；剩余未审计区 = 真机 iOS/Android、生产部署（无凭据）。

## 计划文档审计复核（2026-12-12 终局轮）

- 扫描：`计划书/` 14 份 md（含 2 份审计报告）+ 根目录 `参考的结果计划指南.md`、`验证码求解参考的结果计划指南.md`；`plans/archive/plans-20261212/` 已有 2 份归档副本与 manifest（SHA256）。
- 判定：沿用 2026-12-12 审计结论（保留 15、归档 2、删除 0）。本轮新增/变更的 `backlog-2026-12-12.md`（活动清单，含待拍板 B-12..B-14）不满足“全闭环/全过时”删除条件；`下一步改进指南.md` 仍含未执行的人工/外部项（真机、GSC、托管决策），保留。
- 本轮删除：0；归档新增：0；回滚：无需（未删除）。审计证据：`计划书/计划文档审计-20261212.md` + `plans/archive/plans-20261212/archive-manifest.md`。

## 批次：v6.7.3 收口（2026-12-13）

> 本轮范围：10 个未发布服务提交（Retry-After / backlog 128 / WAL checkpoint 等）+ 发版准备 + 三项测试可靠性修复。

| 修复/交付 | 状态 | 证据 |
|---|---|---|
| `test_run_wrapper_enforces_memory_limit` 全量会话间歇红 → 子进程 probe 隔离（断言语义不变）；失败样本 `limit_kind=time, peak=0.9MB`，干净进程 30/30 归因 memory | Done | 修复前全量 10 次 6 红 → 修复后全量 2/2 绿（1349 passed）；直调 10/10 |
| `test_multicaptcha` 两个 verify 契约测试跨文件顺序依赖（依赖 test_captchas_offline 注入的 cloakbrowser stub）→ fixture 提升 conftest + 两测试显式声明 | Done | 独立跑 86 passed；后 27 文件 704 passed；全量绿 |
| 全量 pytest 污染 evidence/：`test_accept_skip_browser_conflicts_with_ui_track` 真实写 SKIPPED marker → 拦 write_text；已删除 2 个污染 marker | Done | 复跑 test_runpy+test_research 41 passed，无 marker 生成 |
| doctor SKIP 文案与 DEFAULT_UPSTREAM 漂移（旧文案 D:\cfsolve-upstream vs 实际 D:/参考项目/…）→ 动态读真实路径 | Done | verify 输出显示真实探测路径 |
| requirements-dev 补 `libclang==18.1.1` / `pywin32==312`（Windows 标记）+ uv 0.11 禁 `uv pip` 的 ensurepip 引导命令 | Done | verify 全绿（此前 3 红） |
| release-checklist 站点命令补 env（缺 env 时 verify:out 假红 13 条） | Done | 带 env 零假红 |
| test_ledger 数字刷新（1357 收集 / 1349 passed / Go 59 / solver 91%） | Done | diff |
| 状态源 §3.1 历史回填（W-1..W-5 已由 v6.7.0 收口） | Done | diff |
| 六处版本 6.7.3（CHANGELOG/facts/openapi/Dockerfile/compose/项目规格）+ 站点 changelog/updatedAt 6.7.3 | Done | validate-docs 13 处一致；产物含 6.7.3/1357/Retry-After |

### 验证日志（2026-12-13 实际执行）

- `run.py verify --skip-research-doctor`：**VERIFY_EXIT=0**（pytest 1349 passed / 8 skipped、Go vet+test -race、findings、真进程 E2E、冒烟、hygiene；doctor 按项目正式开关 skip 并打印真实探测路径）
- 站点全链：build（12 可索引+2 noindex+404、OG 冻结）· CSP 17 文件 18 hash · content 12/12 · tokens 38 文件 0 硬编码 · contrast 双主题 · SEO 18 行 0 天 · bundle 240,920 / 243,420 / 7,564 B · verify:out（带 env）· verify:site 14 路由 axe 0 · Playwright 46/46 · LHCI 桌面 100×4、移动 100×4（LCP 1.2–1.3s、CLS 0）
- 四类验收：UI **70/70**、realcalls **46/46**、E2E **40/40**（均 @4de2467 + 工作树）、复审报告见 `evidence/code-review.md`
- 压测（本地假服务，未打真实站）：hot **4,872.4 QPS / p99 3.51ms / 0 错误**；cold 32 请求 / 0 拒绝 / p99 1.23s；share 4 进程 × 3 轮仅 3 次真实求解（跨进程缓存共享生效）。证据 `evidence/loadtest-6.7.3-*.json`
- 深度 UI 人眼审：ready / no-token / wedged 三态截图逐图过——错误态给出可执行处置（「请手动重启该 worker」）、受限面板有填写指引、token 仅 sessionStorage 的边界说明完整

### 发版与部署（2026-12-13，v6.7.3）

- 提交 `20718b2` → 推送 master → **CI 双绿**：`ci` run 49044463348 success（Linux py3.11/3.12 + Go + findings + Windows job，含新增的 research 预算护栏步骤）、`site-ci` run 49044463260 success。
- tag `v6.7.3` + Release：https://github.com/lza6/CF-Bypass-Research/releases/tag/v6.7.3
- gh-pages 热更新：`5e080ef → 5944306`（deploy: static export 20718b2），回滚点 5e080ef。
- 线上三查（部署后实抓）：9/9 路由 200（7 页 + sitemap + robots）；`/changelog/` 含 6.7.3 与 Retry-After；`/benchmarks/` 含 1357。live 截图 `plans/证据/site-v2/live-1024-dark-changelog.jpg`、`live-320-light-en.jpg`。

## 计划文档闭环审计（2026-12-13）

- 扫描 17 份计划类 md；判定：保留 17、归档新增 0、**删除 0**（理由见审计报告 §3：已闭环文档均被 ≥4 份文档引用或含条件触发/外部项；已归档两份按历史引用不改写原则保留原件）。
- 状态回填 5 份：backlog（B-6 闭环、B-9/10/11 发布）、性能审计（LHCI/LCP 待验证项关闭）、Turnstile 参考与验证码参考（Next Gate 注记）、根目录参考指南（状态注记）。
- 报告：`计划书/计划文档审计-20261213.md`；归档副本 sha256 抽查一致（plans/archive/plans-20261212/archive-manifest.md）。
- 下一轮真删除的前提=引用解耦（需用户拍板，§2.4 第 5 类）。

## 批次：落地页线上验收与压测（2026-12-13）

> 本轮范围：v6.8.1 线上产物（gh-pages `e3f76e6`）的真实浏览器验收 + 本地静态站压测。站点源码无改动；新增三个可复跑脚本（`live-e2e` / `load-test` / `serve-static`），不改变既有门禁。

| 交付 | 状态 | 证据 |
|---|---|---|
| 线上交互验收 `npm run test:live`：14 路由 200、零运行时错误、h1 唯一、canonical（styleguide 按 noindex 豁免）、axe（wcag2a/2aa/21aa/22aa）0 违规；首个 h1 强调词实测 `Cloudflare 过盾`；步进器点击第 5 节点 → `Camoufox` 且 `aria-pressed`/`is-active` 同步、键盘 Enter → `Detect`；主题切换刷新后持久化；reduced-motion 无 canvas、过渡归零 | Done | `evidence/live-e2e-2026-12-13.json`（failures=0）；截图 `plans/证据/live-e2e-2026-12-13/`（1024 dark / 320 light，已人眼核对） |
| 视口矩阵（线上 11 宽 × 3 页 = 33 组）：零横向溢出，容器 = `min(1120, cw-40)`（≤640 为 `cw-28`），≥901 header 64px | Done | 同上 JSON `viewports` |
| 本地静态站压测 `npm run test:load`：6000 请求 / 32 并发 / 0 错误 / 2,516–2,656 RPS / p50 10–11ms / p99 26–32ms（node 静态服务器、无 gzip，作下限口径，不外推生产） | Done | `evidence/site-loadtest-2026-12-13.json` |
| 本地预览服务器 `npm run serve:out`（Node，backlog 511；python `http.server` 默认 backlog 5 会在 32 并发下 ECONNREFUSED，已实测记录） | Done | `site/scripts/serve-static.mjs` |
| 独立复审（reviewer 子代理，只读） | Done | 复审结论见 `reports/landing-page-closeout-2026-12-13.md` §8 |
| 线上验收后修复：补 `wcag21a` 后线上抓到 `label-content-name-mismatch`（语言切换 EN/中 与 GitHub GH 两个图标按钮的可访问名称不含可见文本）→ `SiteHeader.tsx` 改为「可见文本 — 说明」，`verify:site` 门禁同步补 `wcag21a`，本地复跑 0 违规 | Done | `e984588`；本地 `site-verify.json` axeTotal 0 |
| 部署：`169af91` → gh-pages `e215765`（deploy: static export 169af91）；部署后 `test:live` 重跑 **failures=0**（14 路由 axe 0 / 39 组视口 / 交互四项），截图已人眼确认暗/亮两套正确；回滚点 `e3f76e6` | Done | `evidence/live-e2e-2026-12-13.json`；`plans/证据/live-e2e-2026-12-13/` |
| CI 收口：修复后的树 `51b61db` 上 `site-ci` run 49103922730 success、`ci` run 49103922673 success；`416dadd`（证据/报告）与 `51b61db`（site-ci workflow_dispatch）均无站点源码变化，部署产物保持 `169af91`；site-ci 新增手动触发入口，供仅改证据/文档的提交复跑验收链 | Done | GitHub Actions；`.agent/skills/verification-matrix.md` 已补站点线上验收入口 |
| 站内链接 P0（`L-1`）：`lib/paths.ts::withBasePath` 统一前缀（header/footer/正文/语言切换/ButtonLink/favicon），`check-env` 强制 `SITE_BASE_PATH` 与站点 URL 路径一致；新增 `test:basepath`（子路径重建 + 跟随 26 条内链）并接入 site-ci；`test:live` 增加真实点击 6 个桌面导航与 favicon 断言 | Done（本地/门禁） | `scripts/check-basepath.mjs`（failures=0）、`plans/证据/ui-v1/basepath-check.json` |
| 深层可用性（`L-2..L-5`）：`.section__head h1` 标题规则（30–44px/700/展示字体）；`Reveal` 改 CSS 滚动驱动（无 JS/Safari 可见，首访 JS −38.7KB gz）；静态/≤640 隐藏重复场景标签；日期 `nowrap`；新增 `tests/e2e/robustness.spec.ts` 4 用例 | Done（本地） | Playwright 50/50；bundle initial 203,103 B |
| 部署脚本 PS5 兼容（`L-6`）：`deploy-gh-pages.ps1` 存 UTF-8 BOM，PS 5.1/pwsh 7 解析均 0 错误 | Done | 双 shell `Parser::ParseFile` 0 错误 |
| 部署与线上复验：`d56782c` → gh-pages `e0b6429`（Pages build success）；`test:live` **failures=0**（14 路由 axe 0、39 视口、6 个导航真实点击 200、favicon 200）；线上实测 H1 44px/700 vs lede 16px/400、禁 JS 3 张 reveal 卡片 opacity 1、320 静态场景可见标签 0、导航 href 全带前缀 | Done | `evidence/site-subpath-2026-12-13.json`；`evidence/live-e2e-2026-12-13.json`；截图 `plans/证据/live-e2e-2026-12-13/`（已人眼核对） |
| 复审修复（第一轮 Request Changes）：404 页两个恢复链接前缀化并纳入 `test:basepath` 逐链接 200 断言；`@media print` 强制 reveal 可见 + print 媒体用例；`test:basepath` 扩到 14 路由（27 内链）；live 导航等待改 `waitForResponse(15s)`；README 措辞 | Done | Playwright 51/51；`test:basepath` pages=14 links=27 failures=0 |
| 按钮级 UI 矩阵 `npm run test:matrix`：主题切换/步进器/墙场景/FAQ/复制/移动菜单，6 控件点击→状态断言→截图+JSON；截图已人眼核对 | Done | `evidence/button-matrix-2026-12-13.json`；`plans/证据/button-matrix-2026-12-13/`（6 张） |
| 复审修复后二次部署：`09fd3c5 → gh-pages 26d1004（Pages build success）；`test:live 再次 failures=0；线上 404 页链接实测全部带前缀（/CF-Bypass-Research/、/CF-Bypass-Research/en/ 均 200） | Done | `evidence/live-e2e-2026-12-13.json（navClicks 6×200）；线上直抓 404 页 |
| 第三轮复审修复与前沿实践：矩阵证据改仓库相对路径；子路径门禁加 canonical/og/sitemap/JSON-LD 前缀断言；404 断言去重；verify:site 加 forced-colors/contrast-more 两种无障碍模式 axe；robustness 加 WCAG 1.4.12 文本间距用例（e2e 52/52）；site-ci 三个 actions 固定到 commit SHA（供应链投毒防护，CVE-2025-30066 类） | Done | `evidence/button-matrix-2026-12-13.json（相对路径）、plans/证据/ui-v1/basepath-check.json（metadata）、site-verify.json（a11yModes） |

## 批次：计划文档终版审计与清理（2026-12-13）

> 基线 eda57c5；承接同日 12-13 审计（17 份，删除 0）。本轮回填新增状态变化并做删除判定。

| 项 | 结果 | 证据 |
|---|---|---|
| 扫描 | 计划书 15（含新 final）+ 根计划类 2，共 17 份 | 审计报告 §1/§2 |
| 判定 | 保留 17 / 归档新增 0 / **删除 0**（四门槛逐份：均含外部阻塞、待决策或被引用） | 计划书/计划文档审计-20261213-final.md |
| 注记 | 全貌盘点加 W0–W5 执行注记；架构UIUX §13 已回填 | 两文件 diff |
| 遗留转移 | backlog 新增 B-17..B-23（D-05/真机/200% 字号/新克隆复核/证据脱敏/视觉回归/无障碍模式覆盖面） | backlog 第四轮表 |
| 支撑验证 | 站点 E2E 连续 3 轮 52/52；test:matrix 6/6；test:basepath 14/27；线上 test:live failures=0；run.py --help 实跑 | 本批次日志 |

## 批次：处刑式审查与修复（2026-12-14 下午）

> 对象：v6.7.1 起的万盾接线 + 证据链。四轮只读复审 + 本轮自查，逐条修复；所有代码改动均有对应用例。

| 项 | 结果 | 证据 |
|---|---|---|
| 复审第一轮 | Request Changes：C1 `route=auto` 绕过子 URL 守卫（Blocking）+ 2 Required | 修复 `3599144` |
| 复审第二轮 | Request Changes：C1 修复正确，但回归用例假阳性（缺 sitekey） | 修复 `79ba975` |
| 自查（处刑扫描） | `pre_actions` 形状错误 → 500；第三入口 compat 未接校验 | 修复 `79ba975` |
| 复审第三轮 | Request Changes：compat 嫁接分支缺顶层 `websiteURL` SSRF 守卫（Blocking）；其余核实到位 | 修复 `deb0cc6` |
| 复审第四轮 | **Approve**：三处改动核实；compat 顶层守卫用例经「守卫开/关」双跑证明会红会绿，无假阳性；未发现仍成立问题 | 复审全文见会话记录；结论已回填 |
| 站点部署 | gh-pages `7a31cff`（导出 `deb0cc6`）；回滚点 `26d1004`；线上 benchmarks 实测 HTTP 200 且数字 1394 | `curl https://lza6.github.io/CF-Bypass-Research/benchmarks/` |
| 部署脚本修复 | PS5.1 把 `git fetch` stderr 当错误在 Stop 下中断：`2>&1 | Out-Null` 仍不够，改用 Continue 作用域包裹（`57dd8c6`） | 本次部署实跑成功 |

## 批次：万盾上游契约收口——真机 E2E、全量门禁、压测（2026-12-14）

> 范围：v6.8.1 树（含 v6.7.1 起的 turnstile_x/hcaptcha real_page 接线、verify_url、子 URL SSRF 守卫）。本轮只做**验证与证据**，求解器与主链路代码零改动；新增一个可复跑脚本。

| 项 | 结果 | 证据 |
|---|---|---|
| 全量 pytest（CI 同款命令） | **1369 passed, 8 skipped, exit 0**（207.95s）；覆盖率 91.01%（门禁 80%） | `coverage.json`（gitignore） |
| 覆盖率门禁 `check-coverage.mjs` | 69 个模块全部达标（solver 91.01% / captchas 29.16%） | 命令输出 exit 0 |
| 文档数字一致性 `validate-docs.mjs` | 13 处数字与事实源一致（version 6.8.1 / 1377 tests / 91% / go 59 / findings 54） | 命令输出 exit 0 |
| 接口一致性 `validate-openapi.mjs` | 14 个操作与源码一致，鉴权声明正确，version 一致 | 命令输出 exit 0 |
| 真进程离线 E2E `scripts/e2e_local.py` | **40/40 通过**（25.9s），含 auth、SSRF、`/metrics`、`/shutdown` 退出码、真浏览器段结构化失败 | `evidence/e2e-local-2026-12-14.json`；`evidence/e2e-local.json` 已刷新 |
| 真机 E2E `scripts/turnstile_graft_e2e.py`（新增） | **PASS**：real_page 5.2s 出 `XXXX.DUMMY.TOKEN.XXXX`；verify 5.3s、`verify_status=200`、本地端点实收注入 token + payload | `evidence/graft-turnstile-e2e-2026-12-14.json` |
| 压测 `scripts/loadtest.py` 三模式 | **hot** 60,853 req/10s → 6,084 QPS，p50 1.26ms/p99 2.7ms，0 错误；**cold** 32 并发准入 32/32、32 次求解、p99 1.22s、0 错误；**share** 4 进程 × 5 轮 → solves=5、hits=15、failures=0 | `evidence/loadtest-2026-12-14.json` |
| 真机边界 | 本地 Chromium 经 `CLOAKBROWSER_BINARY_PATH` 绕过 license；测试 key 恒通过 ⇒ 只证明机械链路，**stealth/真实挑战成功率仍待专有二进制**（与 R-1 结论一致） | 两文件 `limits` 字段 |
| 热更新（滚动重启）演练 `scripts/hot_update_drill.py` | **17/17 通过**（55.6s）：排空 `/health` 202→exit 0、新进程先行、滚动期另一 worker 171 请求 0 失败、无 traceback | `evidence/hot-update-2026-12-14.json` |

| 独立复审（只读子代理，2026-12-14） | **Request Changes**：C1 `route=auto` 自动分发是第二条入口，`post_fetch` 子 URL 未过 SSRF 守卫（唯一阻塞）；Required：`post_fetch` 非数组→500、arkose url 契约三方矛盾；另 6 条建议 | 复审全文见本轮对话记录，结论已逐条处置 |
| 复审修复（C1 + Required） | `validate_sub_urls()` 下沉为两入口共用（旁路 + auto）；`post_fetch` 非数组/元素缺 url、`verify_payload` 非对象、子 URL 空 host 统一 400；arkose 从 `SELF_URL_TYPES` 移除并在 `docs/API.md` 标 url 必填；新增 8 条用例（含 `route=auto` + 私网 `post_fetch` 400 且求解器零调用） | `solver/multicaptcha.py`、`solver/service.py`、`docs/API.md`、`tests/test_multicaptcha.py` |
| 复审复验（第二轮） | **Request Changes**：生产修复正确，但 C1 回归用例是假阳性（缺 sitekey，400 来自 `validate_request`，删守卫仍绿）；R2 一条用例仍依赖 DNS；R3/R4 文档与注释 | 修复提交 `79ba975` |
| 处刑扫描（2026-12-14） | 又抓到：`pre_actions` 形状错误（非数组/元素非对象/字段类型）执行期 AttributeError/TypeError → 500；第三入口 YesCaptcha compat 未接校验 | 已修：字段级校验 + 6 组参数化用例；compat `_run_mc` 补 `validate_request`+`validate_sub_urls` |
| 复审复验（第三轮） | **Request Changes**：再抓一条 Blocking——compat 嫁接分支绕过 `Solver.solve`，顶层 `websiteURL` 从未过 `_check_target`（`DataDomeTaskProxyless` 可导航到元数据端点）；其余 R1/R2/R3/R4 与 pre_actions 校验均核实到位 | 修复：`_run_mc` 补顶层 host 守卫 + `test_mc_task_private_website_url_blocked`；`pre_actions` 的 click/fill/select 缺 selector、press 缺 value 也 400 |
| 复盘教训 | 「同一能力多入口」已两次漏守卫（C1 auto、三轮 compat）；长期方案=把校验下沉到 `solve_async` 单一收口，列为 P2 backlog | 本轮已三条入口全覆盖 + 用例钉住 |

**新增可复跑资产**：`scripts/turnstile_graft_e2e.py`（本地页 + 官方测试 key，走 `handle_compat_bypass` 同一入口；`--json-out` 直接进 evidence）。verify 场景必须给带路径 `page_url` —— `route_glob` 对裸域会改写成 `/**`，把子路径一起拦截，POST 到不了本地端点（本轮实测踩到并写入脚本注释）。

## 批次：v6.8.2 三入口 SSRF 守卫与四轨验收（2026-12-14）

> 承接 12-13 拼装式 acceptance 事故：作废旧汇总，在 HEAD 用 `run.py accept` 重跑四轨（含正式 `claude -p` 分域复审），修复复审 P0/P1 后发布 6.8.2。

| 项 | 结果 | 证据 |
|---|---|---|
| 安全修复（开发期） | 已合入 | `3599144` route=auto 旁路守卫；`deb0cc6` compat 顶层 URL；`79ba975` pre_actions/形状；`57dd8c6` 部署脚本判定 |
| 正式复审（`claude -p`，base v6.8.1） | 5 轮；每轮 P0/P1 清零后复验 | `evidence/code-review.md` 与各域报告 |
| 四类验收 | **passed** | `evidence/acceptance.json`（UI 70/70、realcalls 46/46、E2E 40/40、复审 PASS；track sha `cd07e16`） |
| 全量门禁 | pytest 1388 passed/8 skipped（1396 项）、solver 覆盖率 91%、Go `-race`/`vet`、compileall、findings、openapi、facts、gates.selftest、hygiene 全绿 | accept 日志 |
| 真机旁路 E2E | `turnstile_graft_e2e.py` real_page 6.2s / verify 5.8s 双 PASS | `evidence/graft-turnstile-e2e-2026-12-14.json`（本地 Chromium，机械链路） |
| 站点 | 本地 Playwright 52/52；`test:basepath` 14 页 27 链（跑完恢复 out/）；content 22/22；压测 6000/0 错误 | `evidence/site-loadtest-2026-12-14.json`、`evidence/button-matrix-2026-12-14.json` |
| 部署 | gh-pages `9944895`（导出 `7dad27e`，回滚点 `90b84e0`）；线上 live 14 路由 axe 0 / 39 视口 / 语言切换 / favicon 200，failures=0 | `evidence/live-e2e-2026-12-14.json` |
| 发布 | tag `v6.8.2` + Release | `reports/release-6.8.2.md` |
| 遗留 | 真机 stealth 未验（专有二进制缺失）；许可归属待书面确认；B-2/B-3/B-5/B-7/B-12..B-23 | backlog |

## 批次：站点架构收口——共享 chrome、清理与全量验收（2026-12-14）

> 承接 v6.8.2 站点四修（basePath 链接层 / 子页 H1 / CSS Reveal / 场景标签），线上 gh-pages `9944895`。本轮补上架构审查第 5 项（双 root layout 重复）与低风险清理，本地全量门禁通过后部署复验。

| 项 | 结果 | 证据 |
|---|---|---|
| 共享 chrome | `components/SiteShell.tsx` 承担 skip-link/ThemeScript/Header/main/Footer；双 root layout 49→25 行，仅保留 lang/metadata | `site/components/SiteShell.tsx`、`app/(zh)/layout.tsx`、`app/(en)/en/layout.tsx` |
| 共享 metadata | `rootMetadata(locale)` + `rootViewport` + `fontClassName` 收口；favicon 走 `withBasePath` | `site/lib/metadata.ts`、`site/lib/fonts.ts` |
| 死代码清理 | `lib/routes.ts` 只留 `allRoutes`；删 `dict()`、`metricsTitle`、`quickstartTitle`（均无引用） | `site/lib/routes.ts`、`site/content/site.ts` |
| 信息卫生 | Benchmarks 卡片改用 `Card` 原语；图表卡与数据表不再共用一个标题（新增 `chartTitle`）；复制按钮 36→44px | `site/components/pages/Benchmarks.tsx`、`site/app/globals.css` |
| 静态门禁 | typecheck / lint / content 22 / CSP 17 文件 18 hash / tokens 39 文件 0 硬编码 / contrast / SEO 18 行 / bundle 203,727+243,420+7,548 B 全过 | 本批命令输出 |
| E2E 与站点验收 | Playwright **52/52**（路由、控件、无 JS、11 视口、safe-area）；`verify:site` 14 路由 axe 0；按钮矩阵 6/0 | `evidence/site-architecture-closeout-2026-12-14.json` |
| 子路径门禁 | `test:basepath` 重建带前缀产物：14 页 27 链 0 失败（跑完恢复 `out/`） | 同上 |
| 压测 | 本地静态服务器 6000 请求 / 32 并发：0 错误、2,113 rps、p95 25.72ms、p99 28.89ms | `evidence/site-loadtest-2026-12-14.json` |
| Lighthouse | 桌面 `/` 与 `/en/` 100/100/100/100（LCP 1.2s、CLS 0、TBT 40ms）；移动同两项 100/100/100/100（LCP 1.2s、CLS 0、TBT 40ms） | `.lighthouseci*` |
| 独立复审 | **Approve**：无 Critical/Required；建议的复制按钮尺寸断言已补并随 52/52 通过；`rootViewport` 共享对象在只读 metadata 下无风险 | 复审记录见本轮对话；`site.spec.ts` 断言 |
| 提交与部署 | `2d6bd55`（站点收口）+ `48ae59c`（测试数 1397 同步）；gh-pages `1cd3e86`；Pages run `49255069595` success；线上 live E2E 14 路由 axe 0 / 39 视口 failures=0，H1 44px/700、导航带前缀、禁 JS opacity=1、favicon 200、benchmark 1397 | `evidence/live-e2e-2026-12-14.json`、`evidence/site-architecture-closeout-2026-12-14.json` |
| CI | `site-ci` 与 `ci` 双绿（49254026854 / 49254026908）；首轮 ci 因 facts 1396≠实测 1397 失败，`48ae59c` 修复 | GitHub Actions |

## 批次：四轨验收真实性收口与全路由 UI 审计（2026-12-15）

> 承接 12-14 站点架构收口。目标不是再改功能，而是把“四类验收”从旧证据/自称通过改成当前 HEAD 的真实证据，并补上深度 UI 审计。

| 项 | 结果 | 证据 |
|---|---|---|
| 验收新鲜度门禁 | `check-acceptance` 现校验 code_sha/export/deploy SHA、facts@code_sha、未提交生产改动、审查覆盖；旧 12-12 汇总已实测 FAIL | `site/scripts/check-acceptance.mjs`、`.github/workflows/site-ci.yml` |
| 全路由截图 | 14 路由 × 4 视口 × 双主题 + 4 交互态 = **116 张**，failures=0 | `plans/证据/site-v2-2026-12-14/` |
| 截图审计发现并修复 | changelog 卡片被长 token 撑出 320 容器（18px）→ grid `min-width:0` + 卡片断词；复跑 0 失败；线上 320 changelog/docs overflow=0 | commit `7b7380a` |
| UI 结构修复 | Docs 的 cf_clearance 复用段落原为无标题孤立块 → 新增“凭据复用/Clearance reuse”节标题 | `site/components/pages/Docs.tsx` |
| 本地门禁 | typecheck/lint/content 22、build、CSP 18 hash、tokens 39/0、contrast、SEO 18、bundle 203,799+243,420+7,575 B | 本批命令 |
| E2E | 本地 **54/54**（新增 320 全路由 + 200% 字号）；verify:site 14 路由 axe 0，forced-colors/contrast-more 覆盖 14 路由；matrix 6/0；basepath 14 页 27 链 0 失败 | `site/tests/e2e/robustness.spec.ts`、`plans/证据/ui-v1/site-verify.json` |
| 压测 | 6000 请求 / 32 并发：0 错误、2,333 RPS、p95 20.58ms、p99 27.48ms | `evidence/site-loadtest-2026-12-14.json` |
| Lighthouse | 桌面与移动 98–100 / 100 / 100 / 100，LCP 1.2–1.6s、CLS 0 | `.lighthouseci*` |
| 线上交互 | 部署 gh-pages `654b2a3`（导出 `704e81f`）；live 14 路由/39 视口/failures=0；复制（精确内容）、FAQ、页脚、CTA、场景、移动菜单、导航、语言、404、主题、步进器全部真实点击 | `evidence/live-e2e-2026-12-15.json` |
| 独立复审 | claude -p 四轮：r1 FAIL（3 P1）、r2 FAIL（1 P1/5 P2）、r3 FAIL（1 P1/6 P2，另一次 1800s 超时重跑）、r4 **PASS**（0 P0/0 P1，5 条 P2 建议） | `evidence/code-review-site-2026-12-15-r4.md` |
| 四轨汇总 | `evidence/site-acceptance.json`：code `d18c60d`、deploy `8f4d506`、facts 1397、e2e 54，新增 realcalls 轨；`check-acceptance` 通过 | `evidence/site-acceptance.json` |
| CI | 首跑 site-ci 在 contrast-more `/` 报 2 个 axe color-contrast 节点（本机与重跑不复现，判定 CI 渲染抖动）；同 commit 重跑双绿 | run 49475710578 |

## 批次：r4 复审 P2 收口 —— 验收门禁的绑定与自证（2026-12-15 第二批次）

> 承接上一批的四轨验收。目标不是再加功能，而是让验收汇总说得清"它描述的是哪份代码、哪次部署、页面上的数字对不对"，并把线上移动菜单的平凡断言换成真断言。

| 项 | 结果 | 证据 |
|---|---|---|
| B-24 移动菜单 | 改为按 `origin+pathname` 选首个非当前路由；线上实测点 `/CF-Bypass-Research/how-it-works/`，200 且落地，`menuIsOtherRoute=true` | `site/scripts/live-e2e.mjs`、`evidence/live-e2e-2026-12-15.json` |
| B-25 部署绑定 | 门禁解析 `deploy.gh_pages` 后要求标题 `deploy: static export <code_sha 前缀>`，`-dirty` 判失败；部署脚本在导出无变化时写 `--allow-empty` 提交重新签署（已签署同一 SHA 时幂等） | `site/scripts/check-acceptance.mjs`、`scripts/deploy-gh-pages.ps1` |
| B-26 SHA 归一 | `export_sha`/`review.covered_sha` 用 `rev-parse` 归一后比较；40 位 vs 短 SHA 实测不再误报 | 同上 |
| B-27 页面数字 | 门禁直读 `site/data/benchmarks.ts` 的 `tests.python` 与 `docs/facts.json` 比对，按 `id:` 锚点取条目窗口；多行/单行/单行数组三种排版实测正确，`value` 在 `id` 前判找不到 | 同上 |
| B-28 判定不做 | 1024 全页截图矩阵保留：全页集合本身就是逐图审计证据 | `计划书/backlog-2026-12-12.md` |
| 门禁反向自测 | 错部署 / facts 漂移 / 不存在的部署 SHA → 三条必红；40 位 vs 短 SHA → 不误报 | `evidence/site-acceptance-batch-2026-12-15-p2.json` |
| 部署 | gh-pages `7a8f835`（导出 `7d36ba2`），Pages build 1467016097 built | GitHub Pages |
| 线上验收 | `test:live` 14 路由 / 39 视口 / axe 0 / failures=0；首跑一次首页 `networkidle` 45s 超时，同部署重跑 0 失败（托管冷启动抖动，未放宽超时） | `evidence/live-e2e-2026-12-15.json` |
| 独立复审 | claude -p 三轮：r5 PASS（4 P2，3 条已修）、r6 FAIL（2 P1 + 2 P2，全部修复）、r7 PASS（0 P0/0 P1，3 条 P2 登记 B-29..B-31 后按 3 轮上限收口） | `evidence/code-review-site-2026-12-15-r{5,6,7}.md` |
| 汇总与门禁 | `evidence/site-acceptance.json`：code/export `7d36ba2`、deploy `7a8f835`、review= r7；本地与 CI 均通过 | 同上 |
| CI | `site-ci` 49487090405 success、`ci` 49487090511 success（head `14262d7`） | GitHub Actions |
| 依赖审计 | `npm audit --registry=https://registry.npmjs.org --omit=dev`：0 vulnerabilities（项目默认 registry 是 npmmirror，未实现审计端点） | 本批命令 |
| 发布 | 本轮只改验收工具与部署脚本，站点对外表现无变化，未打新 tag；`site-2026-12-15` Release 仍指向功能基线 | GitHub Releases |

## 批次：计划文档审计增量轮与规则固化（2026-12-15 第三批次）

> 承接同日 r4 P2 收口批次。本轮范围限定在"文档与规则"，不动代码：重裁计划文档闭环状态、把工程规则写进 `AGENTS.md`、做一轮 Agent 管理 Agent 取证。

| 项 | 结果 | 证据 |
|---|---|---|
| 计划文档审计 | 17 份逐份复裁：删除 0、归档 0；5 份已闭环文档仍被状态源与各指南引用 6–14 处，删除门槛"无引用"不满足 | `计划书/计划文档审计-20261215.md` |
| 上轮以来的变化 | 仅 3 份文档有实质改动（backlog、架构UIUX §15、总状态清单），无新增计划文档 | 同上 §1 |
| 规则固化 | `AGENTS.md` 新增"工程规则"8 条：先读记忆与技能、先读代码再改、先思考再动手、验收与证据、禁止假闭环、回滚与留痕、审查零容忍、禁止重复造轮子 | `AGENTS.md` |
| 骨架核对 | `policy.md`、`test_ledger.md`、`workflow_status.md`、`evidence/` 均在位；缺失的 `.agent/rules.md` 由 `AGENTS.md` + `.agent/skills/` 承载，不另建重复文件 | 本批 `ls` |
| Agent 管理 Agent | WebSearch 返回空结果（检索后端不可用）；转本地取证得 2 项：B-32 构建不可重现（三次部署 build id 全不同）、B-33 `npm audit` 需显式官方 registry（实测 0 漏洞） | `计划书/backlog-2026-12-12.md` 第五轮 |
| 依赖审计 | `npm audit --registry=https://registry.npmjs.org --omit=dev` → 0 vulnerabilities | 命令输出 |
| 停止条件 | 检索通道不可用；剩余项（B-32）需完整验收轮，本轮不挂机空转 | 同上 |

## 批次：计划文档归档删除（2026-12-15 第四批次，用户拍板后执行）

> 用户选择「归档删除 5 份已闭环文档」。按 `.agent/skills/plan-doc-audit.md` 的四条门槛执行：归档 → sha256 比对全等 → 解耦引用 → 删除原件 → 历史报告加解析注记 → manifest。

| 项 | 结果 | 证据 |
|---|---|---|
| 归档 | 5 份副本 + `archive-manifest.md`（含逐份 sha256、删除清单、回滚命令） | `plans/archive/plans-20261215/` |
| 校验 | 删除前逐份比对归档副本与原件 sha256 全等（5/5） | manifest §2 |
| 引用解耦 | 7 个文件共 24 处指向改为 `plans/archive/plans-20261215/…` | manifest §3 |
| 删除 | 5 份原件删除；`计划书/` 由 17 份降至 12 份 | git status 显示 5 个 D |
| 历史留痕 | `计划文档审计-20261212/-20261213/-20261213-final` 各加一行解析注记，判定表不改写（改写即伪造历史） | 三份文件头 |
| 保留判定 | `站点四类验收差距审计与执行编排.md` 保留：W0 审计历史记录，仍被状态源引用 | `计划书/计划文档审计-20261215.md` §3 |
| 非 md 引用 | `evidence/{landing-page-2026-12-12,site-frontend-2026-12-11}.json` 的 `files_changed` 保留原名——当时批次的实际改动记录，属证据 | manifest §5 |
| 回滚 | `git checkout <sha> -- 计划书/<name>.md` 或复制归档副本 | manifest §1 |
| 门禁 | `check-acceptance` 仍通过（本轮不动站点代码） | 本地实跑 |

## 批次：公开站前端性能落地（2026-12-15 第五批次，`33381b5`）

> 依据 `计划书/前端性能审计与优化计划-20261212.md`。首访按路由口径 160,197 → 144,094 B（−10.1%）；线上 gh-pages `29112d4`。

| 节点 | 状态 | 证据 |
|---|---|---|
| P-01 Reveal/motion | Done | 工作树已是纯 CSS；motion 依赖与 6 个传递包移除 |
| P-02 SiteHeader props | Done | `SiteHeader.tsx` / `SiteShell.tsx`；唯一调用点 |
| P-03 逐路由预算 + 守卫 | Done | `check-bundle.mjs`；空导出/悬空引用 exit 1（fixture 实测）；CSS→路由 max、字体→`fontsRawBytes` |
| P-04 3D 延后 | Done | `SceneShell.tsx`：load+1.5 s，7.5 s 绝对上限 |
| P-05 字体复核 | Done | 1 preload、3 size-adjust、CLS 0；71,580/90,000 B |
| P-06 缓存 | Blocked | GH Pages max-age=600，`_headers` 无效；待 D-1 授权迁 CF Pages |
| P-07 压缩口径 | Recorded | 未新增 CI 步骤 |
| 本地门禁 | Done | lint/typecheck/build/csp/bundle/content/tokens/contrast/seo/verify:site/E2E 54/basepath 14-27-0 全绿 |
| LHCI 双档 | Done | 桌面 100（LCP 291–356 ms、TBT 0）；移动 99–100（LCP 1.20–1.26 s、TBT 81–94 ms）；CLS 0 |
| 复审 | Done | r1 FAIL（1 P1 + 6 P2）→ 修复 → r2 PASS；`evidence/code-review-site-2026-12-15-perf-r2.md` |
| 部署 + 线上验收 | Done | `deploy: static export 33381b5` → `29112d4`；live 14 路由 / 39 视口 / failures=0 |
| 门禁抖动修复 | Done | `verify-site.mjs` axe 前等入场动画收敛（480 ms 淡入实测 4.07，稳态 >4.5）；连跑 3 次 0 违规 |
| 剩余 | — | 预算收紧 145,000 待 CI 连续 3 次稳定；P-06 待授权 |

## 批次：性能批次 UI 收口与门禁加固（2026-12-16，`6da5305` + 复审修复）

> 承 2026-12-15 性能批次。修掉四类验收暴露的 404 可用性问题与工具噪声，补足 UI 证据。

| 节点 | 状态 | 证据 |
|---|---|---|
| 404 页整站外壳 | Done | `global-not-found.tsx` 复用 `SiteShell`；主题/导航/页脚一致 |
| 语言切换未知路由 | Done | `SiteHeader.languageTarget` 只映射 `PAGES`；basepath 门禁 27 链接 0 失败 |
| CSS 解析属性顺序 | Done | `check-bundle.mjs` 整段 `<link>` 解析；乱序 fixture 读出 35 B 且 exit 0，无样式表 fixture exit 1 |
| 工具健壮性 | Done | `check-basepath` 先还原中断备份；三脚本支持 `CHROME_PATH`；矩阵 browser 移入 finally |
| axe 空等 | Done | `settleAnimations` 只等 `document.timeline` 有限次数动画；14 路由 0 违规，51 s |
| E2E 竞态 | Done | wall 用例改页内 MutationObserver 记挂载时刻，断言 ≥1400 ms after load；单跑通过 |
| UI 截图 | Done | 132 张 16 路由面 × 4 视口 × 2 主题 + 4 交互态，failures=0；`evidence/site-ui-acceptance-2026-12-15.json` |
| 按钮矩阵 | Done | 6 控件 / 0 失败 |
| 本地门禁 | Done | build/bundle 144,123、E2E 55/55、basepath 14/27/0、load 6000/0、LHCI 桌面 100×4 / 移动 100·99 |
| 复审 | Done | r1 PASS（0 P0/P1，5 P2）；2 条 P2 落地后 r2 复跑；`evidence/code-review-site-2026-12-16-perf-r*.md` |
| 部署 + 线上验收 | Done | `deploy: static export be42a96` → gh-pages `c38d900`；live 14 路由 / 39 视口 / failures=0；HTTP 矩阵 24/24（`evidence/site-http-2026-12-16.json`） |
| CI + 发布 | Done | `ci` 49667285947 success、`site-ci` 49667846256 success（`c6504a8`）；tag `site-2026-12-16` + Release |



## 批次：v6.8.2 收口与四类验收（2026-12-16/17，code `338677a` / 站点导出 `016b6de`）

> 承 v6.8.2 前后端收口。修复复审门禁与 scripts 域 P1、站点缓存头与 live 探测 P1；测试计数同步 1440；重跑四类验收与站点复审/部署/线上验收。

| 节点 | 状态 | 证据 |
|---|---|---|
| 复审门禁 | Done | `scripts/review_diff.py` 只认行首 VERDICT；`run.py` 未归属检查 `-z -uall` + 按域 `--context`；`evidence/code-review*.md` |
| scripts 域 P1 | Done | `check_repo_hygiene.py` cookie 赋值形态/`*_prefix`/SAFE markers/坏 JSON；`r1_stealth_ab.py` 递归脱敏；`2809392` |
| 站点 P1 | Done | `gen-csp` `! Cache-Control` 摘除 + `check-csp` 强制 + `cache-headers.test.mjs`；`live-e2e` fetchWithRetry 每尝试新建 `AbortSignal`；`SiteHeader` 尾斜杠归一；`f4a4794`、`183af92` |
| 测试与事实同步 | Done | 全量 pytest **1440 项**（1432 passed + 8 skipped），覆盖率 91.04%；`docs/facts.json`、site benchmarks/changelog、README/CHANGELOG/test_ledger 同步；`016b6de` |
| CI 加固 | Done | `ci.yml` fork checkout `persist-credentials: false` + `permissions: contents: read` + `.cargo/config` 移除断言；`338677a`（复审 P1） |
| 四类验收 | passed | `evidence/acceptance.json`：UI 70/70（axe 0、17 截图）、realcalls 46/46、E2E 40/40、复审聚合 PASS（7 域实审 + 5 域 SKIP） |
| 分域复审 | PASS | service/runtime-go/site-app/site-tooling/scripts/tests-a/tests-b 全 PASS；site-tooling 96 KB 拆 5 段合并；报告 `evidence/code-review-*.md` |
| 站点复审 | PASS | r4 FAIL（gen-csp P1）→修→r5 FAIL（AbortSignal P1）→修→r6 PASS（5 P2）；r7 PASS（4 P2，覆盖 016b6de）；`evidence/code-review-site-2026-12-16-perf-r*.md` |
| 本地站点门禁 | Done | build/CSP 17 HTML·18 hash；bundle 144,139/155,000；content 23/23；E2E 55/55；matrix 6/0；basepath 14/27/0；verify:site axe 0 |
| 部署 + 线上验收 | Done | gh-pages `f633f37`（`deploy: static export 016b6de`）；live-e2e 14 路由/39 视口/failures=0；HTTP 矩阵 24/24；`evidence/site-acceptance.json` + `ACCEPTANCE_REQUIRE_MAST=1 check-acceptance` OK |
| CI | Done | `ci` 49803074498、`site-ci` 49803074414 success（`7852791`）；`338677a` ci 见 GitHub Actions |
| 发布 | Done | tag `v6.8.2` + GitHub Release；`evidence/release-6.8.2.json`；`reports/acceptance-2026-12-16.md` |
| 剩余 | — | P-06（GH Pages 缓存头待 D-1）；分域复审 P2 见 `evidence/code-review-*.md`，站点复审 P2 已登记 known-issues；D-2/D-3、R-3 stage2、历史 key rewrite 未授权 |

## 批次：终局审计与收尾（2026-12-17，code `e17cd5c` / `810a2c7` + 收尾提交；site 绑定 `016b6de` / `f633f37` 不变）

> 把项目当即将交付产品做全量审计：6 维只读 Workflow（ci/site/tests 完成，docs/api/skills 网关失败）+ 主控复核；修配置/文档/技能/台账，站点内容缺陷登记 backlog。

| 节点 | 状态 | 证据 |
|---|---|---|
| 只读审计 | Done | `wf_de297c65-b54`：ci 11 / site 9 / tests 8 条；docs/api/skills 失败已记录 |
| CI 加固与忽略表 | Done | `ci.yml` permissions contents:read + 4 checkout persist-credentials:false；`.dockerignore` 补 .env/site/evidence/cache 等；`e17cd5c` |
| 脚本编码 | Done | `rotate_logs.ps1` UTF-8 BOM，PS 5.1 parse_errors=0；`e17cd5c` |
| 文档/技能/台账同步 | Done | 容器预热真实行为、数字 55/1440/132、五 job、verify 15 步、R-3 证据豁免、8 技能章节、B-35 闭环、第六轮表；`810a2c7` |
| 站点说明修正 | Done | `site/README.md`（验收证据/预算/check-env 口径，非 PROD_PATHS）；站点内容 S-1..S-8 登记 backlog |
| 确定性门禁 | Done | validate-docs 13 处、validate-openapi 14 操作、validate-findings 54、hygiene 1052 文件（第二轮复跑 1054）、YAML/PS 解析；`evidence/final-audit-2026-12-17.json` |
| CI | Done | `ci` 49898868225 @ `810a2c7` 六 job success；收尾提交的 ci/site-ci 见最终报告 |
| 交付物 | Done | `evidence/final-audit-2026-12-17.json`、`reports/change-report-2026-12-17.html`（8 题自测 8/8）、记忆/技能/backlog |
| 剩余 | — | S-1 站点已撤回 udemy 文案（P1，需站点发布轮）及 S-2/S-3/S-4脚本/S-7/S-8；A-8..A-13 已知限制；联网检索不可用 |

### 复跑补齐（2026-12-17 同批，slim Workflow wf_a47fc331-717）

- docs 11 / api 12 / tests 12 条发现：docs 全修；api 修 10 条 OpenAPI/API.md 契约（AP-7/8 服务错误体遗留）；tests 修 10 条（复审聚合两用例驱动生产 `cmd_review`、研究断言委托生产、aliyun 实验脚本 `__main__` 守卫、4 处弱断言收紧），TR-11/12 样本 skip 遗留。
- 验证：根 `pytest --collect-only` 1440/0 error；定向 2+70+3 用例通过；validate-openapi 14 操作；gates.selftest 26/26；validate-docs 13 处；hygiene 1054 文件。

## 技能检查记录（2026-12-17 终局审计第二轮）

- 仓库内：`.agent/skills/` 9 份齐全（add-new-api / add-new-feature / code-review-checklist / high-concurrency-checklist / incident-rollback / plan-doc-audit / project-audit-sop / release-checklist / verification-matrix）；`AGENTS.md` 存在（四类验收契约、graft 优先、工程规则）；`.agent/rules.md` 不存在，由 AGENTS.md 覆盖；`docs/skills/` 不存在，技能统一在 `.agent/skills/`。
- 全局：`~/.claude/skills/` 已装 `four-track-acceptance`、`release-closeout-acceptance`、`gsd-spec-phase`（Spec Kit 形态由 gsd-spec-phase 覆盖）；未发现 addyosmani/agent-skills。
- Spec Kit：`~/.local/bin/specify.exe` 存在，但 `specify --version` 报 `error: uv trampoline failed to canonicalize script path`；仓库无 `.specify/`；本轮无依赖，未安装/未修复。
- 桌面规则：`Desktop/编码规则/第一性原理.txt` 存在；`UI规则skills.md` 未找到。
- 联网补装：WebSearch 三次均空结果；第二轮只读子代理 WebFetch 成功读 GitHub 官方文档（actions/checkout README、Actions 安全加固/令牌认证、Pages 概览与限制；1 个 custom-domain URL 404）。本轮未新增安装任何技能（来源/版本/路径：无）。

## 批次：终局审计第二轮复核（2026-12-17，workflow `wf_bdc53e6b-15c`，基线 `05a84f5`）

> 4 个只读子代理 + 主控复核。输入：HEAD `05a84f5` 与本轮新增审计产物；输出：第二轮修复提交（site-ci 凭据一致性、OpenAPI/API 契约、计划文档审计、证据/报告/台账）。

| ID | 输入 | 输出 | 验收 | 状态 | 证据 |
|---|---|---|---|---|---|
| P1 计划文档闭环 | `计划书/` 14 份 + `plans/archive/plans-20261216/` | `计划书/计划文档审计-20261217.md`；维持 D-07 | 6 份归档副本 sha256 复算与 manifest 一致；删除门 4 条有据 | Done | 本文件、manifest、sha256sum |
| A1 架构资产 | docs/README/plans/AGENTS | archassets：0 缺口（§2 拓扑、§8 决策索引、golden 为数据夹具，无 ADR 且文档未承诺） | 引用 file:line 可核 | Done | journal.jsonl |
| R1 独立审查 | `f7e86ea..05a84f5` diff + 审计产物 | reviewer：5 条（P2×3、P3×2），Verdict Request Changes | 每条修复并复验 | Done | `evidence/final-audit-2026-12-17.json` R2-2..R2-6 |
| N1 联网调研 | GitHub 官方文档（WebFetch） | 1 low：`site-ci.yml` checkout 漏 `persist-credentials:false` | 修复 + YAML parse | Done | `.github/workflows/site-ci.yml` |
| M1 门禁与交付 | 工作树 | 证据/报告/记忆同步，CI 追踪 | 门禁全绿、ci/site-ci 通过 | Done | 下方验证记录 |

### 方案评估（§6.1）

| 方案 | 做法 | 优点 | 风险 / 代价 | 取舍 |
|---|---|---|---|---|
| A 只读复核并登记 | 不改文件，只追加 backlog | 零风险、不触发 CI | 已确认的契约矛盾（504、security `{}`、描述）和 site-ci 凭据不一致留在仓库，交付物与事实不符 | 否 |
| B 审计范围内最小修复 | 修 site-ci、openapi/API 契约、计划文档审计、证据/报告/台账；不动 `site/**` PROD_PATHS 与 `solver/**` | 关闭 reviewer 全部意见；`site-acceptance` 绑定与 facts 链不失效；CI 可自证 | 站点 S-1..S-8、AP-7/8、TR-11/12 仍留 backlog | 采纳 |
| C 同轮修站点内容与服务错误体 | 改 `site/content`、`solver/service.py`，重新导出/部署/复审 | 一次清完 backlog | 触发站点发布轮与 facts 行数链、验收证据重建，超出本轮范围 | 否（拆独立批次） |

### 审查结论

- reviewer：`Request Changes`（P2×3：证据范围/回滚/限制不符、`/detect` 504 不可达、`SolveRequest` 描述矛盾；P3×2：`API.md` backend/attempts、兼容层 security `{}`）。主控逐条核过实现行后全部修复：evidence commits/rollback/limitations/timestamp/1054 + 报告与记忆残留；`/detect` GET/POST 删除 504 并在 502 描述补"探测超时"；`public_key`/`page_url`/`url` 描述按 `multicaptcha.py`/`request.py` 行为改写；`API.md` 重写 backend/attempts 段；兼容层 security 去空对象只留 `bearerAuth`。

### 验证记录（本轮实跑）

- `node scripts/validate-docs.mjs` → 13 处一致（rc=0）
- `node scripts/validate-openapi.mjs` → 14 操作一致（rc=0，修复后复跑）
- `node scripts/validate-findings.mjs` → 54 条 47/5/2（rc=0）
- `node scripts/validate-doc-commands.mjs` → 20 份文档（rc=0）
- `node scripts/gates.selftest.mjs` → 26/26（rc=0）
- `python scripts/check_repo_hygiene.py` → 1054 文件干净（rc=0）
- `node site/scripts/check-acceptance.mjs` → `overall=passed, tracks=gate/ui/realcalls/e2e/review`
- `yaml.safe_load(site-ci.yml)` → 1 job `site`，checkout `with={fetch-depth:50, persist-credentials:False}`
- 定向测试未重跑：本轮无 Python/JS 逻辑改动（仅 YAML/OpenAPI/文档），契约由 validate-openapi 覆盖
- GitHub Actions：`ci` 49921449872 @ `9f98ea2` → python 3.11 / python 3.12 / windows / cfsolve windows artifact / go / findings 六 job 全 success；`site-ci` 49921449873 @ `9f98ea2` → site success（`persist-credentials:false` 未影响 checkout 与 fetch master/gh-pages）

### 停止条件

无 P0/P1 未解决；reviewer 5 条全部关闭；确定性门禁全绿；文档/证据/台账/记忆同步；剩余项（站点 S-1..S-8、AP-7/8、TR-11/12、D-1..D-3、R-3、specify 环境）均有归属批次，不阻塞本轮交付。

## 批次：参考对标剩余工作包收口（2026-12-17，v6.9.0）

| 工作包 | 变化 | 验收 | 状态 | 证据 |
|---|---|---|---|---|
| WP-07 | MCP `cf://health` resource（`solver/mcp_server.py`；`docs/MCP.md` 同步） | `tests/test_mcp_server.py` 46 passed | Done | 测试输出 |
| WP-04 | `scripts/stealth_check.py`（移植 `cap` detectAutomation：8 gating + 1 risk；真实 Camoufox 探针） | `tests/test_stealth_check.py` 15 passed；真机基线 `geometry_quantized` 不通过、`--stealth` 命中 `native_tamper` | Done | `evidence/stealth-check-20261217.json`、`evidence/stealth-check-stealth-20261217.json` |
| WP-03 | 真机 A/B 2×2（台账 64→69/100）；修 `PydollBackend` cookie 宽限轮询 `COOKIE_GRACE=10s`（复审后：宽限受调用方 `timeout` 封顶，Turnstile 流程异常时跳过等待）；docstring 改 raw 修 `SyntaxWarning` | 修复后真机 18.37s / 31.4s 通过；`tests/test_strategies.py` 35 passed / 2 skipped | Done | `evidence/wp-03-pydoll-ab-20261217.json` |
| WP-02 | 最小实验：25 站各 1 次 GET 回放三条候选信号 | 零阳性 / 随机路径正则在 body 误报 8–245 次；按闸门不写代码 | Closed（实验未通过） | `evidence/wp-02-detect-signals-20261217.json` |

### 验证记录（本轮实跑）

- `python -m pytest tests/ -q` → **1453 passed / 9 skipped**（1462 项，169.39s；复审 P2 修复后最终复跑）
- `python run.py verify --skip-research-doctor` → pytest / 覆盖率（69 模块全过，solver 91.07%）/ validate-docs（13 处）/ openapi（14 操作）/ gates 自测（26/26）/ compileall / ruff（E,F）/ go vet+test / findings（54 条）/ e2e（40/40）/ smoke / 仓库卫生 / service-report 全部通过；doctor-gate 仅环境 WARN
- `python -m ruff check solver scripts tests --select E,F` → All checks passed
- `node scripts/validate-docs.mjs --write` → facts 更新为 1462 测试 / version 6.9.0；校验 13 处一致
- 独立复审（`evidence/code-review-6.9.0.md`）：`VERDICT: PASS`，P0/P1 无，P2×4 全部修复并补测试（cookie 宽限封顶/异常跳过、`webdriver_stripped` 将 `None` 判为剥离、几何量化与长度用例、计划书快照注记）
- stealth 真机：Camoufox headed 基线 `geometry_quantized` 不通过（13/17 整像素、3 distinct）；`--stealth` 额外 `native_tamper`（getImageData/getParameter/RTCPeerConnection）
- pydoll 真机：`scrapingcourse.com/cloudflare-challenge`，A1 36.11s 失败 / B1 30.1s 失败（均为立即读 cookie）→ 修复 → A2 18.37s 成功 / B2 31.4s 成功

### 发版与站点收口（2026-12-17）

| 项 | 结果 | 证据 |
|---|---|---|
| 提交 | `bc455b3`（pydoll）→ `13fd627`（cf://health）→ `af9ca29`（stealth_check）→ `d159e81`（收口文档/证据）→ `9423056`（site 6.9.0 同步）→ `6e84d3b`（发布证据）→ `cdcff55`（站点验收）→ `74dc0c9`（恢复杂散 revert） | `git log` |
| 标签 / Release | `v6.9.0` → `d159e81`；GitHub Release 说明取 `reports/release-6.9.0.md` | `gh release view v6.9.0` |
| 站点部署 | `scripts/deploy-gh-pages.ps1`：导出 `6e84d3b` → gh-pages `7529875`（`deploy: static export 6e84d3b`），Pages build success | `evidence/site-acceptance.json` |
| 站点本地门禁 | lint/typecheck、build/CSP 17 HTML/18 hash、bundle 144,209/155,000 B、content 23/23、tokens/contrast/SEO、verify:site axe 0、Playwright 55/55、matrix 6/0、basepath 14 页 27 链 0 失败 | 同上 |
| 站点线上 | live-e2e 14 路由/39 视口/axe 0/failures=0；HTTP 矩阵 24/24（`evidence/site-http-2026-12-17.json`） | `evidence/live-e2e-2026-12-17.json` |
| 站点复审 | r8 PASS（`016b6de..6e84d3b` 站点差异，0 P0/P1，2 P2 登记）；`ACCEPTANCE_REQUIRE_MASTER=1 check-acceptance` OK | `evidence/code-review-site-2026-12-17.md` |
| CI | `ci` 49955587424 @ `74dc0c9` 六 job 全绿（13m15s）；`site-ci` 49957546512（workflow_dispatch，master）成功 | `gh run view` |
| 杂散回滚事件 | 发布命令发出后 3 分钟内出现 `c06bbf0`/`9340f6f`/`d73c6e0` 三个 revert（分别撤销 stealth_check、cf://health、pydoll 修复），已推送到 master；`74dc0c9` 以 revert-the-reverts 恢复，`solver/ scripts/ tests/ docs/facts.json` 与 `d159e81` 内容一致，回滚与恢复均保留在历史中 | `git show 74dc0c9` |

## 批次：v6.9.1 收口缺陷修复、站点内容修正与四类验收（2026-12-17）

> 输入：上一批只读审计遗留的服务/脚本/站点缺陷与站点审计 S-1..S-8。范围：代码修复（pydoll/MCP/service/stealth_check）、站点内容发布轮、四类验收在 HEAD 重跑、v6.9.1 发版。

| 工作项 | 变化 | 验收 | 状态 | 证据 |
|---|---|---|---|---|
| pydoll 宽限预算 | `wait = min(self.wait, max(5.0, timeout - COOKIE_GRACE))`；新增 `test_pydoll_reserves_cookie_grace_out_of_nav_wait` | pytest 通过；UI/真实调用/E2E 四轨复跑 | Done | `solver/pydoll_backend.py`、`tests/test_strategies.py`、`0f2bb04` |
| MCP 健康资源收敛 | `SolverClient._request` 捕获 `TimeoutError`/`OSError` → `SolverClientError`；`resources/read cf://health` 只捕 `SolverClientError`，其余异常冒泡（复审 P1 修复，`198dcb0`） | `tests/test_mcp_server.py` 新增 3 用例 | Done | `solver/client.py`、`solver/mcp_server.py` |
| 服务错误体契约 | 401/404/405 补 `retryable:false`；405 纳入 `_track_inflight` + `request_id` | `tests/test_service.py` 断言 | Done | `solver/service.py`、`0f2bb04` |
| stealth_check 出口标识 | 新增 `--egress-id`（默认 `default`） | `tests/test_stealth_check.py` 15 passed | Done | `scripts/stealth_check.py` |
| 控制台窄屏 | `#audit { overflow-x:auto }`，320px 审计表卡片内滚动（深度复核发现） | `test_console.py`+`test_statuspage.py` 42 passed；UI 70/70 重跑 | Done | `solver/console_html.py`、`fefe7bd` |
| 站点内容修正 | S-1 udemy 撤回、S-2 首页 CTA `/docs/#api`、S-3 25 分钟（1500s 上限）、S-4 check-env 拦截 path URL+空 base、S-7 快速开始注释与 PowerShell 标签、S-8 404 viewport、D-05 tests.python 1466、D-08 site/README ui-shots | 本地门禁全绿 → 导出 `4f152ca` → gh-pages `be580dc` → 线上 live-e2e / HTTP 矩阵 / r9 PASS | Done | `147be36`、`198dcb0`、`4f152ca`、`evidence/site-acceptance.json` |
| 复审域归属 | `solver/pydoll_backend.py` 加入 `core-runtime` 域，未归属路径告警清零 | `run.py review --review-base v6.9.0` 聚合 PASS | Done | `run.py`、`0d9fc71`、`evidence/code-review.md` |
| 深度复核 | 后端 17 张 + 站点 132 张 + 按钮矩阵 6 张逐项复核；2 张截图伪影复测；D-02 事件记录 | 报告落盘 | Done | `reports/deep-review-2026-12-17.md` |

### 验证记录（本轮实跑）

- `python run.py ui` → 70/70（17 张，axe 0）；`python run.py realcalls` → 46/46；`python run.py e2e` → 40/40（24.5s）
- `python run.py review --review-base v6.9.0` → 12 域聚合 PASS（10 PASS / 2 SKIP，0 P0/P1/P2）@ `fefe7bd`
- `python scripts/acceptance_report.py …` → `evidence/acceptance.json` overall=passed
- `python run.py verify --skip-research-doctor` → pytest 1466 项（1457 passed / 9 skipped）/ solver 91.07% / 69 模块门禁 / validate-docs 13 / openapi 14 / gates 26 / ruff E,F / Go / findings 54 / hygiene（`fefe7bd` 最终态）
- `node site/scripts/check-acceptance.mjs`（`ACCEPTANCE_REQUIRE_MASTER=1`）→ OK；站点复审 r9 PASS（`6e84d3b..4f152ca`，0 P0/P1，3 项 P2 登记）
- 站点本地：content 24/24、build/CSP 17 HTML/18 hash、bundle 最大路由 144,254/155,000 B、tokens/contrast/SEO、verify:site axe 0、Playwright 55/55、matrix 6/0、basepath 14 页 29 链 0 失败、ui-shots 132 张；线上：live-e2e 14 路由/39 视口/axe 0/failures=0、HTTP 矩阵 24/24

### 发版与站点收口（2026-12-17）

| 项 | 结果 | 证据 |
|---|---|---|
| 提交 | `0f2bb04`（代码修复）→ `147be36`（站点/版本 6.9.1）→ `198dcb0`（MCP 复审修复+计数同步）→ `4f152ca`（站点 changelog meta 长度）→ `0d9fc71`（复审域）→ `fefe7bd`（控制台窄屏）→ `cfafb97`（四类验收/站点验收/复审 r9 证据） | `git log` |
| 标签 / Release | `v6.9.1`；GitHub Release 说明取 `reports/release-6.9.1.md` | `gh release view v6.9.1` |
| 站点部署 | 导出 `4f152ca` → gh-pages `be580dc`（`deploy: static export 4f152ca`），Pages build 49977861802 success | `evidence/site-acceptance.json` |
| CI | `ci` 49987202884 @ `cfafb97` success；`site-ci` 49987202885 @ `cfafb97` success | `gh run view` |
| 验收 | UI 70/70、真实调用 46/46、E2E 40/40、复审 PASS；`evidence/acceptance.json` overall=passed | `evidence/acceptance.json` |
| 深度复核 | 1 P2 已修（控制台 320 审计表）、2 截图伪影实证、r9 P2 中 1 条实证消解、2 条 P3 登记；D-02 根因未定性已记录 | `reports/deep-review-2026-12-17.md` |
| 剩余 | — | check-env placeholder 分支、site.ts zh 6.9.1 措辞、控制台滚动提示（P3）；D-02 根因未定性（无持续迹象） |

## 批次：v6.9.1 收口后挂机审计（2026-12-17 晚，未发版）

> 主控 + 2 个只读子代理（文档核对 / 联网调研）+ 主控实跑（快速启动脚本、回滚命令）。

| 工作项 | 变化 | 验收 | 状态 | 证据 |
|---|---|---|---|---|
| 文档事实同步（DOC-1..12） | README（v6.9.1 口径 1466/10+2/91.07%、25 分钟、3454 行）、站点流水线/新人上手（截图目录、1466）、容器文档 egress 测试归属、known-issues 三条过期改已修、技能两处数字、release-6.9.1 回滚命令 | 只读子代理 12 条逐条复核后修复 | Done | backlog 第七轮、`reports/change-report-2026-12-17.html` §9 |
| CI 供应链 | `ci.yml` 12 处 action 钉 40 位 commit SHA（`ls-remote` 解析；3 个与 site-ci 同 SHA） | YAML：5 job / 12 uses 全 SHA，无 `@vN` 残留 | Done | `.github/workflows/ci.yml`、`CHANGELOG.md [Unreleased]` |
| 快速启动实跑 | `run.ps1 help` 0.42s exit 0；`.\run.bat help` exit 0；`run.ps1 smoke --port 8907` 11.13s exit 0（8899 被无关项目 SeedanceAI 占用致首跑超时，非仓库缺陷） | 实跑输出 | Done | 本文件、`verified-scope.md` |
| 回滚验证 | 临时 worktree `git revert --no-commit v6.9.0..v6.9.1` 无冲突，暂存树 == v6.9.0 | `diff --cached --quiet` 退出 0 | Done | `release-6.9.1.md` |
| 联网调研取舍 | 采纳 ci.yml SHA；记录 CI-2..CI-5（site-evidence sha/tag 签名/attestation/CODEOWNERS）；不改 site-ci tag 触发（刻意发版门）；OWASP API2/7/8 复核 | 已核实项写入 known-issues | Done | backlog 第七轮、`decisions.md` |
| 复审与验收重签 | 3 轮 `run.py review --review-base v6.9.0`：① tests-b P1（pydoll 宽限用例仅上界断言）+ tests-core 缺 VERDICT → 收紧断言、`-32603` 并入既有 stdio 用例（保持 1466 收集数）；② tests-b P1 揪出 `go_to(timeout=)` 单位错——pydoll 3.0.0 以秒计，生产 `int(wait*1000)` 实为 35000s，改 `timeout=wait`（`793f2ba`）；runtime-go P1 为切片上下文缺失 → 补 `runtime-go` 域上下文；③ 12 域 10 PASS / 2 SKIP，0 P1。四类验收在 `793f2ba` 重签 | 聚合 PASS；UI 70/70、真实调用 46/46、E2E 40/40；`acceptance.json` overall=passed | Done | `evidence/code-review.md`、`evidence/acceptance.json` |
| 离线压测复跑 | `scripts/loadtest.py` 三模式（本地假服务，不打真实站点） | hot 5224.1 QPS / p50 1.44ms / p99 3.24ms / 0 错；cold 16/16 accepted、solves_per_request=1.0；share sequential/burst 各 3 次求解 9 命中 0 失败 | Done | `evidence/loadtest-6.9.1-hot.json`、`-cold.json`、`-share.json` |
| 剩余 | — | CI-2..CI-5 P3 backlog；D-02 根因未定性 | — | — |

## 批次：计划文档归档删除（2026-12-17，用户拍板）

> 用户拍板删除根目录 `参考的结果计划指南.md`；按 `.agent/skills/plan-doc-audit.md` 归档—校验—解耦—删除流程执行。

| 工作项 | 变化 | 验收 | 状态 | 证据 |
|---|---|---|---|---|
| 闭环确认 | WP-01/05/06/08/09 DONE（v6.7.1/v6.7.3）、WP-04/07 DONE（v6.9.0）、WP-03 DONE（A/B 完成，补丁不采纳）、WP-02 CLOSED（实验未通过不写代码）、M0–M5 DONE、§9 Q-1..Q-5 全解决；无未决策项 | 文档状态注记 + §6.8/§6.9/§8 逐条核对 | Done | `参考的结果计划指南.md`（归档副本） |
| 归档 | `plans/archive/plans-20261217/参考的结果计划指南.md` + `archive-manifest.md`；mtime 保留 | 副本与原件 sha256 全等（`0da6e668…3107`）后删除原件 | Done | `plans/archive/plans-20261217/archive-manifest.md` |
| 引用解耦 | 状态清单 §8 三处 + §10.2、`计划文档审计-20261217.md` 注记、`plans/README.md`、`CHANGELOG.md [Unreleased]`、`.agent/memory/*` 追加 | 活文档无指向已删路径的引用（历史审计/归档/证据留痕除外） | Done | 本批提交 |
| 删除 | `git rm 参考的结果计划指南.md` | `rg` 无残留活引用；门禁（validate-docs / doc-commands / hygiene）通过 | Done | 本批提交 |
| 回滚 | `git checkout <sha> -- 参考的结果计划指南.md` 或复制归档副本 | manifest §4 | — | `archive-manifest.md` |

## 批次：第二份参考对标文档归档删除（2026-12-17，用户拍板）

> 用户拍板「不管他了，删掉吧」（指 `验证码求解参考的结果计划指南.md`，B-P2-3 许可确认不再追）；按 plan-doc-audit 归档—校验—解耦—删除流程执行。

| 工作项 | 变化 | 验收 | 状态 | 证据 |
|---|---|---|---|---|
| 闭环确认 | B-P1-1/B-P2-1/B-P2-2 DONE（v6.7.1）；Phase B 复审 C1 修复；真机机械链路 PASS（`graft-turnstile-e2e-2026-12-14.json`）；B-P2-3 许可确认与真机 stealth 为外部项，用户 2026-12-17 拍板不再追 | 现役代码核验：`real_page`/`verify_url` 分发、`validate_sub_urls` 在 `solver/multicaptcha.py`；`pytest tests/test_multicaptcha.py` 127 passed | Done | `solver/multicaptcha.py:338-369,518-538` |
| 归档 | `plans/archive/plans-20261217/验证码求解参考的结果计划指南.md`，manifest 追加该行 | 副本与原件 sha256 全等（`bdf255fb…0cbb`）后删除原件 | Done | `plans/archive/plans-20261217/archive-manifest.md` |
| 引用解耦 | 状态清单 §10.3、审计注记续、`plans/README.md`、`CHANGELOG.md`、`.agent/memory/*`、known-issues 许可条目标注用户拍板关闭 | 活文档无指向已删路径的引用（历史留痕除外） | Done | 本批提交 |
| 删除 | `git rm 验证码求解参考的结果计划指南.md` | 门禁通过 | Done | 本批提交 |
| 回滚 | `git checkout <sha> -- 验证码求解参考的结果计划指南.md` 或复制归档副本 | manifest §4 | — | `archive-manifest.md` |

## 批次：FlareSolverr 服务端兼容层 B-P1-1 收尾（2026-12-28）

> 参考对标 `athuld/GoAndBypassCloudflare` Phase A（2026-12-27）→ B0 拍板 → B-P1-1 实施 → 4 轮复审 → Prowlarr 真机冒烟 → 收尾 commit `5c4431d` → 状态文件归档 `plans/archive/plans-20261228/`。

| 工作项 | 变化 | 验收 | 状态 | 证据 |
|---|---|---|---|---|
| B-P1-1 实施 | 新增 `solver/flaresolverr_compat.py`（248 行）+ `tests/test_flaresolverr_compat.py`（37 用例）+ `docs/FlareSolverr兼容.md`；`solver/service.py` 3860 行（`POST /v1`：`sessions.*` + `request.get`，一次性回放填 `solution.response`；无盾站点直接回放；不支持防护立即 error）；`solver/bootstrap.py` 增 `--flaresolverr-token`；`docs/openapi.json` 增 `/v1` + `flareTokenAuth`；`docs/API.md` 增一节 | `pytest tests/test_flaresolverr_compat.py -q` 37 passed；全量 1495 passed + 8 skipped（总 1503）；validate-openapi 15 操作；validate-docs 13 处；ruff/compileall OK | Done | `5c4431d`；`evidence/code-review-flaresolverr*.md` |
| 复审 | `scripts/review_diff.py` 4 轮：R1 code/docs FAIL → R2 solver FAIL、tests PASS → R3 FAIL → R4 solver-only PASS（0 P0/P1 + 6×P2 已处置） | R4 VERDICT PASS | Done | `evidence/code-review-flaresolverr-round4-solver.md` |
| 真机冒烟 | Prowlarr 3.2.1.5871 容器 + 本服务实进程（`--no-auth` 8878）：Proxy Test 200 → 1337x 索引器 201 → Indexer Test 200 → 搜索 80 条；修复无盾站点语义缺口（`_probe_for_route` + `route_decide` → ROUTE_SKIP 直接回放） | 5 条 `flare_v1` 事件全 ok=true | Done | `evidence/flaresolverr-prowlarr-smoke.md` |
| 状态文件归档 | 用户 2026-12-28 拍板：`计划书/FlareSolverr兼容参考的结果计划指南.md` 归档至 `plans/archive/plans-20261228/`（+ archive-manifest）后删除 | 副本 sha256 与原件全等（`899ae955…78a2`）；`rg` 无残留活引用；validate-docs / validate-openapi / hygiene 通过 | Done | `plans/archive/plans-20261228/archive-manifest.md` |
| 剩余 | B-P2-1（gocfsolve TLS 指纹回放）维持 BLOCKED：触发条件「同 cookie+UA+出口 默认 Transport 403、换指纹 200」未出现 | — | — | 归档副本 §6.3 |

## 批次：v6.10.0 发版收口——FlareSolverr /v1 兼容层发布（2026-12-28/29）

> 输入：v6.9.1 之后 15 个 commit 未发版；HEAD 上 `ci`（覆盖率门禁红：flaresolverr_compat 未登记）与 `site-ci`（check-acceptance：site 生产文件在 code_sha 之后变更）双红。范围：修 CI 红 → 版本锚点 6.10.0 → 四类验收/复审 → 站点发布轮 → tag/Release。

| 工作项 | 变化 | 验收 | 状态 | 证据 |
|---|---|---|---|---|
| 覆盖率门禁 | `docs/coverage-policy.json` 登记 `solver/flaresolverr_compat.py`（min 90）；`run.py` 复审域补 `solver/flaresolverr_compat.py`（service）/ `tests/test_flaresolverr_compat.py`（tests-b）与切片上下文 | 70 模块门禁全过（flaresolverr_compat 98.5%）；review 未归属检查清零 | Done | `6bf4fab`、`4377ce2` |
| 版本锚点 6.10.0 | facts/openapi/Dockerfile/compose/项目规格/README/CHANGELOG/site.ts（changelog 6.10.0 + meta + updatedAt）/test_ledger；`service_py_lines` 3932 同步 | validate-docs 13 处一致；validate-openapi 15 操作 | Done | `64f3242`、`de71203` |
| 复审修复（6 轮） | R1：跨 host cookie 测试断言回放跳 + domainless cookie；`FlareSessionStore.update` 按 (name, domain, path) 合并。R2：maxTimeout 总预算贯穿（探测扣减 / 求解剩余 / 用尽回超时信封）；连接期对端校验 `_PeerChecked*Connection`。R3：`cookie_header_for` RFC 6265 secure/path/scheme 过滤；`_PeerAware*Handler` 逐跳按是否走代理判定；`proxy_to_str` netloc 判 userinfo。R4：回放 Set-Cookie 合并入会话/`solution.cookies`；host-only cookie 绑定来源 host；预算用尽回超时信封（凭证已落会话）。R5：session cookie 与求解结果合并；Set-Cookie Domain 必须 domain-match 响应 host；host-only 精确匹配不发子域；3xx 响应 Set-Cookie 进后续跳与会话 | R6 聚合 PASS（6 域实审 6 PASS / 6 SKIP，0 P0/P1/P2）：`evidence/code-review.md` | Done | `5414dc1`/`bb8f0f3`/`927b4fc`/`7707ac8`/`eb16de4` |
| 四类验收 | UI/realcalls 在 `eb16de4`、E2E 在 `de71203` 重跑 + `acceptance_report.py` 汇总 | UI 70/70（17 张，axe 0）/ 真实调用 46/46 / E2E 40/40 / 复审 PASS；`evidence/acceptance.json` overall=passed | Done | `3b3fb26`、`evidence/ui-acceptance.json` |
| 站点发布轮 | 本地门禁（content 24/24、CSP 17/18、bundle 144,182/155,000 B、verify:site axe 0、E2E 55/55、matrix 6/0、basepath 14/29、ui-shots 132）→ 导出 `3b3fb26` 部署 gh-pages `a102727` → 复审 r10 的 P2（changelog pydoll 单位方向措辞）→ `2032e87` 修正 → 重新导出部署 `abe0e0e` → live-e2e 14 路由/39 视口/axe 0、HTTP 矩阵 24/24 → 复审 r10 重跑 PASS | `evidence/site-acceptance.json` 重签（code_sha `2032e87` / gh-pages `abe0e0e`）；`ACCEPTANCE_REQUIRE_MASTER=1 check-acceptance OK` | Done | `2032e87`、`2fc8372`、`evidence/code-review-site-2026-12-28-r10.md` |
| CI / 发布 | `ci` 52370211921 @ 3b3fb26 success；`ci` 52375833360 @ 2fc8372 success；`site-ci` 52375833372 @ 2fc8372 success；tag `v6.10.0` + GitHub Release（说明取 `reports/release-6.10.0.md`） | 双绿 + tag 存在 | Done | `evidence/release-6.10.0.json`、`reports/release-6.10.0.md` |
| 遗留 | 复审 P2 记录（未改）：`returnOnlyCookies` 非布尔真值、会话无 LRU 淘汰 / 隐式会话先建后败、cookie expires 未在 header 过滤、TLS 握手后才对端校验（HTTPS 直连）、HTTPError 体内 read 超时文案、generic except 回显异常文案、redirect 链逐跳预算未在 redirect_request 复检 | — | — | `evidence/code-review-service.md` 各轮 P2 |


## 批次：v6.10.1 发版收口——/v1 复审收口 + TLS 指纹回放选项 + flare 压测基线（2026-12-29/30）

> 输入：用户拍板的 v6.10.1 任务表 T-04..T-13（`plans/archive/plans-20261230/v6.10.0发布摘要与发布计划.md`，2026-12-30 归档）；复审基准 `--review-base v6.10.0`。

| 工作项 | 变化 | 验收 | 状态 | 证据 |
|---|---|---|---|---|
| T-04..T-07 / T-09..T-11 | /v1：HTTPS 直连握手前对端校验；returnOnlyCookies 严格布尔；隐式空会话失败回滚（`_implicit` + 五重守卫）+ 满员 LRU；RFC 6265 cookie 合并删除；HTTPError 体超时；redirect 逐跳 deadline；generic except 固定 `"Internal error"`（详情进 `_log_internal`） | 定向 196 passed；折进既有用例 | Done | `9110b5e`、`ec8e009` |
| T-08 | `scripts/loadtest.py --mode flare`（假求解 router + 生产 Handler） | 3119.5 QPS / p99 4.99ms / 0 错 / PASS | Done | `evidence/loadtest-6.10.0-flare.json` |
| T-13 / B-P2-1 | gocfsolve 选项式 TLS 指纹回放客户端 + `examples/tlsab` + `scripts/bp21_tls_ab.py`；真机 A/B（budget 12 used 8，ledger 69→77/100，失败 5/5 触停） | echo JA3/JA4 两臂不同；udemy 1 站配对（两臂 200 / 226,873 B）；未触发；选项不入默认路径 | Done | `evidence/bp21-tls-fingerprint-ab.json`、`ec8e009` |
| 复审 | `--review-base v6.10.0` 12 域 `claude -p`：r1..r10 迭代（service / runtime-go / scripts / tests-a / tests-core）→ accept #4 聚合 PASS（6 实审 PASS / 6 SKIP） | 0 P0/P1 | Done | `evidence/code-review.md`、`evidence/code-review*.md` |
| 四类验收（accept #4） | UI 70/70（17 张，axe 0）、真实调用 46/46、E2E 40/40、复审 PASS | `evidence/acceptance.json` overall=passed | Done | `644ef66` |
| 版本锚点 6.10.1 | facts/openapi/Dockerfile/compose/项目规格/CHANGELOG/site.ts（changelog 6.10.1 + meta + updatedAt）/benchmarks（tests.python 1510 / tests.go 60）/README/test_ledger | validate-docs 13 处一致；content 24/24 | Done | `175e0e7`、`964911a` |
| 站点发布轮 | 本地门禁（content 24/24、CSP 17/18、bundle 144,249/155,000 B、verify:site axe 0、E2E 55/55、matrix 6/0、basepath 14/29、ui-shots 132）→ 导出 `964911a` 部署 gh-pages `50ef8c5`；r11 2 条 P2 → `964911a`；r12 PASS；live-e2e 14/39/axe 0、HTTP 矩阵 24/24；`site-acceptance.json` 重签 | `ACCEPTANCE_REQUIRE_MASTER=1 check-acceptance OK` | Done | `487683d` |
| CI / 发布 | `ci` 52614085221 @ `487683d` success、`ci` 52610992347 @ `964911a` success；`site-ci` @ `964911a` 红（当时 site-acceptance 未重签，门禁按设计生效）；tag `v6.10.1` + GitHub Release | 双绿 + tag 存在 | Done | `reports/release-6.10.1.md`、`evidence/release-6.10.1.json` |

## 批次：v6.10.1 发布后补审——深度精审（人眼）+ /v1 真进程 E2E + 边界补证（2026-12-30）

> 输入：上一轮交底写明「没做」的三件事——6.10.x 未做人眼逐图审、/v1 不在任何真进程验收轨、GitHub Pages/CDN 与账号级设置未实测。

| 工作项 | 变化 | 验收 | 状态 | 证据 |
|---|---|---|---|---|
| 人眼逐图审 | 后端 5 张（ready 两页 / degraded / wedged / audit-320）+ 站点 6 张抽样实看；2 条 P3 观察（状态页无「清除 token」按钮、两页顶栏不对称；控制台研究快照日期易误读）记 known-issues | 无改版级缺陷 | Done | `evidence/ui-visual-audit-2026-12-30.json`、`reports/deep-review-2026-12-30.md` |
| /v1 真进程 E2E | 新增 `scripts/e2e_flare_v1.py`（18 项）；**首跑抓到真缺陷 V09**：`request.get` + `returnOnlyCookies` 对无盾站进求解、等满 maxTimeout 后 500 → 修 `_flare_request_get` 探测条件（无 proxy 即探测） | 修后 18/18（6.1s）；pytest compat+service 121 passed；全量 verify exit 0 | Done | `evidence/e2e-flare-v1-2026-12-30.json`、`tests/test_flaresolverr_compat.py` |
| 边界补证 | GitHub Pages 实测：`Cache-Control: max-age=600`、ETag、Last-Modified=Pages build 时刻、`x-proxy-cache: MISS`、Age 0、HSTS max-age=31556952；账号级：master 无分支保护（404）、rulesets []、pages status=built、build_type=legacy | 实测记录入 deep-review §4 | Done | `reports/deep-review-2026-12-30.md` |
| 未做（外部） | D-2 Search Console（需账号）、D-3 英文母语审校签字（需人工）、R-3 上游 PR（需上游） | 记录 | Blocked（外部） | 总状态 §3.5 |

## 批次：v6.10.2 补丁发版——/v1 returnOnlyCookies 无盾修复 + /v1 真进程 E2E + 发布后深度复核（2026-12-30）

| 工作项 | 变化 | 验收 | 状态 | 证据 |
|---|---|---|---|---|
| 修复 | `_flare_request_get` 探测条件 `not only_cookies and not proxy` → `not proxy`（无盾站 + returnOnlyCookies 不再等满 maxTimeout 后 500）；测试 3 处断言同步 + 无盾用例折入 only_cookies 断言 | compat+service 121 passed；e2e_flare_v1 V09 通过（18/18） | Done | `8f7bb3f` |
| 新 E2E 脚本 | `scripts/e2e_flare_v1.py` 18 项真进程 /v1 E2E（401/x-auth-token/sessions.*/request.get 回放+302/信封/400/shutdown 0） | 18/18（6.1s） | Done | `evidence/e2e-flare-v1-2026-12-30.json` |
| 四类验收（accept #5） | `--review-base v6.10.1`：12 域 3 实审 PASS（service/scripts/tests-b）/ 9 SKIP；UI 70 / realcalls 46 / E2E 40 | `evidence/acceptance.json` overall=passed | Done | `a06e82d` |
| 版本锚点 6.10.2 | [Unreleased]→[6.10.2]；facts/openapi/Dockerfile/compose/规格/site.ts/README/test_ledger | validate-docs 13 处；content 24/24 | Done | `058cd1b` |
| 站点发布轮 | 导出 `058cd1b`→gh-pages `3ff34b3`；r13 PASS（2 P2：site.ts CRLF 整文件噪声 / zh 限定）→ `a81b7d8` 修 → 重部署 gh-pages `85e1f02` → 最终树本地门禁全绿 → r14 PASS → 重签 | `ACCEPTANCE_REQUIRE_MASTER=1 check-acceptance OK` | Done | `3260ec8` |
| 复审 | service r1 FAIL 的 P1 复验不成立（回放仍受 `if not only_cookies:` 门控）→ r2 PASS；scripts / tests-b PASS | 0 P0/P1 | Done | `evidence/code-review*-2026-12-30-post*.md` |
| CI / 发布 | `ci` 52644428606/52648504813/52650015948 success（site-ci 在 058cd1b/a81b7d8 判红属预期）；tag `v6.10.2` + GitHub Release | 见 evidence/release-6.10.2.json | Done | `reports/release-6.10.2.md` |

## 批次：终局计划文档审计与清理（2026-12-30 终局审计轮）

> 输入：`计划书/` 16 份 + `docs/`/`reports/`/根目录同类扫描；前轮 D-07 复核。审计报告 `计划书/计划文档审计-20261230.md`。

| 工作项 | 变化 | 验收 | 状态 | 证据 |
|---|---|---|---|---|
| 扫描与台账 | `计划书/` 16 份逐文档判定：6 原件保留（D-07 维持）、backlog 保留、8 历史审计保留、1 份归档删除；`docs/`/`reports/`/根目录无计划类文档 | 审计报告落盘 | Done | `计划书/计划文档审计-20261230.md` |
| 归档删除 | `计划书/v6.10.0发布摘要与发布计划.md`（T-04..T-13 10/10 闭环）→ `plans/archive/plans-20261230/`（sha256 `7a4ba132…559e` 全等，mtime 保留），§14 补时点注记后删除 | 归档副本 + manifest | Done | `plans/archive/plans-20261230/archive-manifest.md` |
| 引用解耦 | 总状态 §12/§13、`workflow_status.md` v6.10.1 批次输入行、change-report 第二部分共 4 处改指归档路径；`plans/README.md` 归档行；CHANGELOG [Unreleased] | 旧路径命中全在 12 个记录文件（whitelist），无活引用（text-check no-dangling-refs） | Done | `7f9901f` |
| 文档门禁 | `node scripts/validate-docs.mjs --coverage-json=coverage.json` 13 处一致；`ACCEPTANCE_REQUIRE_MASTER=1 node site/scripts/check-acceptance.mjs` OK | 见证据 | Done | `evidence/plan-doc-cleanup-2026-12-30.json` |


## 批次：Vibe UI/UX P1–P6——信号仪表视觉 + BenchTabs(motion 懒加载) + Related 内链 + SEO 复核（2026-12-31）

> 输入：`计划书/VIBE_UIUX_Framer_SEO_执行指南_v1.0_2026-12-31.md`（v2.0）。拍板：Q-2 framer-motion 仅新组件 / Q-3 重开炉灶 / Q-4 全站全量 IA/SEO。代码 `a0dd771` → `716800f` → `fc0d307` → `cf67cd3`；gh-pages `b2bc823`。

| 工作项 | 变化 | 验收 | 状态 | 证据 |
|---|---|---|---|---|
| P1 SEO | keywords 18→25 行（lastReviewed 2026-12-31，补 /security/ /changelog/ + long-tail）；Related 组件 5 子页 ×3 链；sitemap +x-default（check-out 增每条 hreflang 断言）；robots basePath 改动回退（GH Pages 项目页 robots 不在 origin 根） | test:seo 25 行 / content 24/24 / basepath 30 链 0 失败 | Done | `site/seo/keywords.json`、`site/components/Related.tsx` |
| P2 视觉 | 「信号仪表 Signal Instrument」：暗/亮 13 色 OKLCH 换血（primary teal→amber、secondary violet→cyan、warning 黄→橙）、圆角 16/12/8→14/10/6 | contrast 暗 11.83/11.17 亮 5.05/5.42；tokens 42 文件 0 硬编码 | Done | `site/app/globals.css` |
| P3/P4 动效 | +motion@15.1.0（唯一直接依赖，传递 framer-motion@15.1.0）；BenchTabs（ARIA tabs + useIsPresent exit + whileTap + scaleX，weight 语义延迟条越快越长）；BenchTabsShell 懒加载（SSR 静态 BarChart 回退 + TabsBoundary + catch 日志）；bench-tabs.spec 4 用例 + related.spec 10 用例 | e2e 69/69；bundle max route 144,247/155,000（motion chunk 仅 trend 473,048） | Done | `site/components/BenchTabs*.tsx`、`site/tests/e2e/{bench-tabs,related}.spec.ts` |
| P5 QA | lint/typecheck/build/csp 18 hash/bundle/verify:site axe 0/e2e 69/矩阵 6-0/LHCI 桌面 100×4 移动 95-99/截图 132/load 6000-0错/basepath 30 链 | 见 evidence | Done | `evidence/site-vibe-2026-12-31.json`、`plans/证据/site-v2-2026-12-31/` |
| 复审 | claude -p：r1 PASS（8 P2）→ 716800f 修 7；r2 PASS（5 P2）→ fc0d307 修 5；r3 FAIL（2 P1：条向极性 / no-JS fixture；3 P2）→ cf67cd3 全修；r4 PASS（0 P0/P1，5 P2 登记不改） | 0 P0/P1 | Done | `evidence/code-review-site-2026-12-31-r{1..4}.md` |
| P6 上线 | gh-pages b2bc823（deploy: static export cf67cd3）；live-e2e 14 路由/39 视口/axe 0/failures=0；HTTP 矩阵 24/24；acceptance 重签 | check-acceptance OK | Done | `evidence/site-acceptance.json`、`reports/release-site-2026-12-31.md` |


## 批次：Vibe UI/UX 处刑复审收口（2027-01-01）

> 输入：处刑式复审（模式 B）D-01…D-12 / B-13…B-18。代码 `3b00e3f` → `e5f768c` → `30b35a7` → `33d1f3a` → `54f5e70`；gh-pages `13e6ad5`。

| 工作项 | 变化 | 验收 | 状态 | 证据 |
|---|---|---|---|---|
| R1 keywords/门禁 | 25 行恢复真实查询词；check-seo-freshness per-locale 渲染文本锚点（PAGES 容错解析+计数断言）+ gap 标记 + MIN_ANCHORED 12 下限；文案补锚点 8+4 处 | 18 anchored / 7 gap；红 fixture exit 1 | Done | `site/seo/keywords.json`、`site/scripts/check-seo-freshness.mjs` |
| R2 图表 | latency 去 route.auto、按最慢值线性归一（19.56→1.0/18.43→0.94/6→0.31）；scale log10+除零守卫；tab note；标签缩短 | e2e 69/69（数据驱动权重断言） | Done | `Benchmarks.tsx`、`bench-tabs.spec.ts` |
| R3 清理/门禁 | 3D 色板对齐 + 3D 重做 scope-cut 记账；invert 注释泄漏除（css 8,082）；lazy 预算 48k（39,520）；PROD_PATHS+seo；clamp/修饰键/componentDidCatch/import 重试+清 timer；related 44px；related.spec 精确目标集 | bundle OK；e2e 69/69 无 skip | Done | 提交 `3b00e3f`…`54f5e70` |
| R4 四轨+人审 | 逐图目检 132/132（3 子代理）；live-e2e 在线点 BenchTabs+related；verify:site axe 0；LHCI 桌面 100·99 移动 96·97；ui-shots 132/0（冻结 reveal 重拍）；matrix 6/0；load 6000/0 错 | 见证据 | Done | `evidence/site-ui-acceptance-2026-12-31.json` 等 |
| 复审 | r5 FAIL→r6 FAIL→r7 FAIL→r8 FAIL→r9 PASS（6 P2 登记） | 0 P0/P1 | Done | `evidence/code-review-site-2026-12-31-r{5..9}.md` |
| P6 复签部署 | gh-pages 13e6ad5（export 54f5e70）；live-e2e 14/39/axe0/failures0；HTTP 24/24；acceptance 重签 | check-acceptance OK | Done | `evidence/site-acceptance.json`、`reports/release-site-2027-01-01.md` |

## 批次：v6.11.0 发版——版本锚点 + 站点轮验收 + tag/Release（2027-01-01）

> 输入：Vibe UI/UX P1–P6 + 处刑复审收口已全部入库（`bb77aac`）。本轮只做发版：版本锚点、站点验收重签、tag/Release、文档同步。

| 工作项 | 变化 | 验收 | 状态 | 证据 |
|---|---|---|---|---|
| 版本锚点 | `59a6482`：facts/openapi/Dockerfile/compose/项目规格/CHANGELOG [6.11.0]/site.ts（changelog 头条 6.11.0 zh/en + meta + updatedAt 2027-01-01） | validate-docs 13 处一致（6.11.0）；test:content 24/24；tsc 0；eslint 0 错 3 warn | Done | `59a6482` |
| 本地门禁 | content 24/24 · build 12/2/404 · CSP 17/18 · bundle 144,242/155,000（three 243,420 · lazy 39,520/48,000 · css 8,082 · fonts 71,580）· seo anchor 18/7（floor 12）· verify:site axe 0 · Playwright 69/69 · matrix 6/0 · basepath 14/30 · ui-shots 132/0 · LHCI 桌面 93·98 / 移动 93·98（TBT 310/140ms，机器负载） | 全过 | Done | `plans/证据/ui-v1/site-verify.json`、`evidence/button-matrix-2027-01-01.json` 等 |
| 部署+线上 | gh-pages `c47cdd8`（deploy: static export 59a6482，Pages build success）；live-e2e 14 路由/39 视口/axe 0/failures=0；HTTP 矩阵 24/24；/changelog/ 与 /en/changelog/ 含 6.11.0 | 见证据 | Done | `evidence/live-e2e-2027-01-01.json`、`evidence/site-http-2027-01-01.json` |
| 复审 | r10（base bb77aac，59a6482 diff）PASS（0 P0/P1，2 P2 登记不改） | 0 P0/P1 | Done | `evidence/code-review-site-2027-01-01-r10.md` |
| 验收重签 | `evidence/site-acceptance.json` code_sha=export=59a6482 / gh_pages=c47cdd8 / review r10；`db9d84e` 提交 | check-acceptance OK（本地 + CI site-ci） | Done | `evidence/site-acceptance.json` |
| CI+发布 | ci 53094717355 / site-ci 53094717442 @ db9d84e success；tag v6.11.0 + GitHub Release；收口文档（README/test_ledger/00-索引/总状态 §16/memory/change-report-2027-01-01.html） | 见 `evidence/release-6.11.0.json` | Done | `reports/release-6.11.0.md` |

## 批次：计划文档审计 2027-01-01 增量轮（v6.11.0 发版后）

> 输入：`计划书/计划文档审计-20270101.md`。基线 `e1992e6`。

| 工作项 | 变化 | 验收 | 状态 | 证据 |
|---|---|---|---|---|
| VIBE 指南判定 | 新文档（280 行 v2.1）判「保留」：删除门①不满足（§8 未做 5 项 + B-15 + D-02 3D 重做 + r9 6 P2）；未闭环 8 条入 `backlog` 第九轮 VB-1..VB-8（首次入账） | 每条有出处 | Done | `计划书/计划文档审计-20270101.md` §2 |
| 六原件复核 | D-07 维持：外部阻塞项无变化（D-1/D-2/D-3/R-3/历史 key/captchas 许可） | 12-30 结论复读成立 | Done | 同上 §3 |
| 归档删除 | 本轮 0 份（无满足删除门文档） | — | Done | 同上 §4 |
| 门禁 | validate-docs 13 处一致 · validate-openapi 15 操作 · check-acceptance OK | 全过 | Done | 提交 |

## 批次：v6.12.0 发版——FlareSolverr /v1 request.post 支持（backlog FL-1，2027-01-01）

> 输入：backlog 第八轮 FL-1；上游 FlareSolverr `_post_request` 语义 + Prowlarr `FlareSolverr.cs` 形状（develop 实抓核实）。代码链：`3fa94db` → `8209091` → `9a61848` → `906efe0` → `b80c139` → `0613644` → `173a88d`。

| 工作项 | 变化 | 验收 | 状态 | 证据 |
|---|---|---|---|---|
| 功能 | `_handle_flare_v1` 接受 `request.post`；`_flare_request`（原 `_flare_request_get`）参数化 method + postData 校验；`_flare_replay` POST 原样 urlencoded body；`_GuardedRedirect` 307/308+POST 手工续跳 | tests 37→41 用例；e2e_flare_v1 18→19 项 | Done | `3fa94db`、`8209091`、`9a61848` |
| 复审 r1 | service FAIL（P1 request.post+returnOnlyCookies 跳过 POST；P2 中文文案）→ 修 `8209091` | 带修重跑 | Done | `evidence/code-review-2027-01-01-r1*.md` |
| 复审 r2 | service FAIL（P1 status 占位 200；P2 newurl 归一 / 空串成文）→ 修 `9a61848` | 带修重跑 | Done | `evidence/code-review-2027-01-01-r2*.md` |
| 复审 r3 | PASS（3 域实审 PASS / 9 SKIP，0 P0/P1） | 复审关闭 | Done | `evidence/code-review-2027-01-01-r3*.md` |
| 版本锚点 | `b80c139`：facts/openapi/Dockerfile/compose/规格/CHANGELOG/site.ts/benchmarks（6.11.0→6.12.0；tests.python 1514） | validate-docs 13 处 · test:content 24/24 | Done | `b80c139` |
| 站点轮 | 本地门禁全绿 → 导出 b80c139 → gh-pages ff75459 → live-e2e 14/39/axe 0/failures=0 · HTTP 24/24 · changelog 6.12.0 · benchmarks 1514 → 复审 r11 FAIL（切片误报）→ 带裁决上下文 r12 PASS → site-acceptance 重签 | check-acceptance OK | Done | `0613644`、`evidence/site-acceptance.json` |
| accept #6 | `--review-base v6.11.0`：verify + UI 70/70 + realcalls 46/46 + E2E 40/40 + review 5 域实审 PASS / 7 SKIP → acceptance.json overall=passed（首跑 smoke 撞 HTTPS_PROXY 对 example.com 超时 → NO_PROXY 直连重跑） | overall=passed | Done | `173a88d`、`evidence/acceptance.json` |
| 发布 | ci 53131894315 / site-ci 53131894322 @ 0613644 success；tag v6.12.0 + GitHub Release；收口文档（release-6.12.0.md / change-report / 总状态 §18 / memory / backlog FL-1） | 见 `evidence/release-6.12.0.json` | Done | `reports/release-6.12.0.md` |
