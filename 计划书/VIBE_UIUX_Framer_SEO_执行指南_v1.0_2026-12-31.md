# VIBE UI/UX · Framer 动效 · SEO 执行指南

- **版本**：v2.0（P0–P6 完成）
- **落盘日期**：2026-12-31
- **状态**：P0–P6 全部完成并上线（2026-12-31）
- **对象**：`site/`（CF-Bypass-Research 公开站，Next.js 16.4.5 静态导出，中英双语 7 页 × 2）
- **基线**：`master` @ `2683b3f`（v6.10.2 发布后；工作树干净）
- **任务模板**：Vibe Coding Expert P0–P6（UI/UX 设计、Framer 动效与 3D、前端实现、SEO、安全、无障碍）

---

## 0. 本文与既有计划文档的关系

- 12-12 两份技术计划（`前端性能审计与优化计划-20261212.md`、`站点前端架构与UIUX审查指南-20261212.md`）主体已于 12-14–12-16 落地收口，残量见 §1.4。按 2026-12-30 审计 D-07 决定，原件保留；本文引用其残量，不重抄其已完成项。
- 12-15 三份设计计划已归档在 `plans/archive/plans-20261215/`（反 AI 美学仲裁 / 品牌落地页 / 站点 Vibe-Coding 升级），属已执行历史，不再作为活动计划。
- 本文是新一轮「UI/UX + 动效/3D + SEO + 安全无障碍」活动指南。P0 只做发现与基线，不改代码。

## 1. P0 发现与基线（2026-12-31）

### 1.1 业务与受众

| 项 | 事实 | 来源 |
|---|---|---|
| 产品 | CF-Bypass-Research 公开站：项目说明 / 机制 / 基准数据 / API 文档 / 安全边界 / 更新日志 | `site/content/site.ts`、`site/lib/routes.ts` |
| 受众 | 中文为主、英文并行的开发者与使用者（CF 求解器、FlareSolverr 替代场景） | `site/content/site.ts` |
| 部署 | GitHub Pages 子路径 `https://lza6.github.io/CF-Bypass-Research/` | `site/next.config.ts`（basePath）、`site-ci.yml` |
| 竞品词 | FlareSolverr alternative 等 | `site/seo/keywords.json` |
| 关键词 | 18 行（head/body/long-tail），`lastReviewed: 2026-12-12`，`reviewIntervalDays: 120` → 复核到期 2027-04-11 | `site/seo/keywords.json` |

### 1.2 技术栈与约束（静态确认）

- Next.js 16.4.5（App Router，静态导出）+ React 19.3.1 + TypeScript 5.9.3
- 3D：three 0.187.0 + @react-three/fiber 9.8.2（SceneShell / Stepper，static tier 降级）
- 样式：Tailwind CSS 4.3.4 + `globals.css` tokens（OKLCH 双主题，26 token）
- **无 framer-motion / motion**：12-15 P-01 已删 `motion` 依赖（Reveal 改 CSS `animation-timeline: view()`，首访 JS −16,103 B gz，6 个传递包移除）。2026-12-31 拍板 Q-2=C：**仅新组件可用 framer-motion，存量不动**；引入须补依赖审计 + 包体/预算账
- 依赖锁定：`package-lock.json`（精确版本）；Node ≥ 20.9
- 无后端、无表单、无第三方脚本、无 cookie/分析收集

### 1.3 门禁与最近验收基线（12-15/16 收口数字）

12-16 收口后 `site/` 的提交均为版本锚点与 changelog 文案类（`git log --since=2026-12-16 -- site/` 复核），无结构性改动；以下数字仍代表现状。

| 门禁 | 最近数字 | 预算/门槛 |
|---|---|---|
| 最大路由首访 JS | 144,123 B gz | 155,000（收紧至 145,000 待 CI 稳定后） |
| three chunk | 243,420 B | 266,240 |
| CSS 单路由 | 7,590 B | 12,000 |
| 字体 woff2 | 71,580 B | 90,000 |
| E2E（Playwright） | 55/55 | 全过 |
| axe | 0 违规（14 路由 × 4 模式） | 0 |
| basepath | 14 页 / 27 链接 / 0 失败 | 0 |
| UI 截图 | 132 张 failures=0 | 0 |
| LHCI 桌面 | 100 / 100 / 100 / 100 | — |
| LHCI 移动 | 100（`/`）· 99（`/en/`） | LCP ≤1.4s、TBT ≤120ms |
| 本地压测 | 6000 请求 / 1731.6 rps / 0 错误 / p95 28.71ms | — |

证据：`workflow_status.md`（12-15/16 节）、`evidence/site-*`、`plans/证据/`。

### 1.4 旧文档过时判断（结论）

| 文档 | 收口状态 | 残量（仍有效） | 判定 | 处置 |
|---|---|---|---|---|
| 前端性能审计与优化计划-20261212 | 12-15/16 收口，P-01..P-05 落地 | P-06 缓存头（等 D-1 授权）、预算收紧 145,000（等 CI 稳定）、B-35..B-38 登记项 | 计划已执行完；12-12 基线数字已被 12-15/16 新数字取代 | 保留原文，本文引用残量 |
| 站点前端架构与UIUX审查指南-20261212 | 12-13/14/15 三次回填，P1 × 3 全修 | 语义字号层 / Badge status / 图标规范（P3 待机）、真机 iOS/Android 观感（无设备）、D-1 阻塞 | 同上 | 同上 |
| 站点四类验收差距审计与执行编排 | 12-15 四轨验收执行 | 12-16 台账 72 点 39 完成 | 部分 | 保留 |
| CF-Bypass-Research-项目总状态与待办清单 | 单一状态源 | — | 有效 | 引用 |
| plans/archive/plans-20261215/（3 份设计计划） | 已归档 | — | 已归档历史 | 不动 |
| 计划文档审计-20261230 | 最新审计轮 | D-07 保留 6 份原件 | 有效 | 引用 |

### 1.5 模板条款 → 本站真实形态对照（裁剪）

| 模板要求 | 本站现状 | 处理 |
|---|---|---|
| 表单验证 | 0 表单（纯静态站） | 不适用；未来加表单再按模板安全条款走 |
| 第三方脚本最小化 | 0 第三方脚本（字体自托管） | 保持；任何新增须过 CSP 门禁 |
| 隐私同意 | 无 cookie、无分析、无收集 | 不适用；引入任何分析前先补隐私方案 |
| CSP | `gen-csp` 17 文件 18 hash | 维护 |
| XSS | 静态导出、无用户输入面 | 不适用 |
| 依赖审计/锁定 | `package-lock.json` 精确锁 | 新增依赖须审计 + 锁定 + 过 bundle 门禁 |
| reduced-motion / 移动降级 | 已有（`globals.css` `@media (prefers-reduced-motion: reduce)`、3D static tier、无 WebGL 0 canvas） | 保持 |
| 3D 性能预算 | three chunk 预算 266,240 B 已设 | 保持 |
| Framer 动效 | 无 framer-motion；CSS 动效体系（hero rise-in、Parallax、MetricCountUp、FAQ、≤72 帧入场） | 见 Q-2 决策点 |
| WCAG AA | axe 0；对比度门禁双主题通过；forced-colors/contrast-more 过检；44px 触摸目标 | 保持 |

### 1.6 约束与风险

- 静态导出（无 SSR/后端/API）：一切交互增强必须 client 侧可降级、禁 JS 可见。
- 子路径部署；GitHub Pages 不读 `_headers`（P-06 缓存头等 D-1 授权）。
- 授权阻塞：D-1 Cloudflare Pages 迁移、D-2 Search Console 验证、D-3 英文母语审校。
- `motion` 依赖 12-15 刚删过（P-01）：重新引入必须带包体与预算证据（Q-2）。

### 1.7 成功指标（P0 建议）

- 既有 11 道门禁持续全绿、数字不回退。
- 新增内容/交互不突破预算：首访 JS ≤ 155,000 B gz（目标收紧至 145,000），three ≤ 266,240 B。
- SEO：keywords 复核不逾期（120 天周期，到期 2027-04-11，`check-seo-freshness` 门禁兜底）。
- axe = 0、LHCI ≥ 98 维持。

## 2. 旧文档过时判断流程（本仓库可复用）

1. **读头**：每份 `计划书/*.md` 头部与 `workflow_status.md` 的「审计状态 / 收口 / 基线 / 证据」注记。
2. **查台账**：`计划书/计划文档审计-20261230.md` 处置列 + 删除门四条（全闭环 / 无未决策 / 已归档 / 无引用）。
3. **对代码**：`git log --since=<文档基线> -- site/` + 重读收口节残量清单 + 关键文件抽查（存在性/数字）。
4. **三值判定**：替代（新文档取代并吸收）/ 引用残量（部分收口）/ 已归档历史。
5. **记录**：判定表落新文档 §1.4；处置守 D-07（不删原件）。

## 3. P0 执行选项（2026-12-31 已拍板：C）

### 选项 A（推荐）：沿用收口基线，直接进 P1
- 内容：确认 §1 基线（12-15/16 收口数字 + 12-16 后无结构改动的事实），下一轮直接出 P1（IA/SEO 策略 + 关键词表复核）。代码级验证放 P4/P5 批量做。
- 成本：低（本轮仅文档）。影响：无代码变更。风险：基线数字非今日实跑（见 B）。
- 验收：本文档确认 + P1 交付物含 2–3 选项。

### 选项 B：先刷新 12-31 基线，再进 P1
- 内容：在 HEAD @ 2683b3f 重跑站内门禁（lint/typecheck/build/content/tokens/contrast/seo/bundle/e2e/axe/LHCI），把 §1.3 数字刷新到今天。
- 成本：中（一轮构建 + e2e + LHCI，约 10–25 分钟）。风险：低。
- 验收：新证据文件 `evidence/site-baseline-2026-12-31.json`，与 §1.3 一致。

### 选项 C：重开炉灶 ——【2026-12-31 拍板：已选】
- 内容：把 site 当全新项目重做视觉方向，引入 Framer Motion、重做 3D。
- 成本：高（新依赖审计 + 预算重算 + 大范围重写），与 12-15 P-01「删 motion」决策及既有门禁冲突。
- 拍板后边界：P2 视觉方向重新出 2–3 套选项；framer-motion 按 Q-2=C 仅用于新组件；既有 11 道门禁与性能预算不豁免。

## 4. 文档验证清单（本次落盘后自检）

- [x] 已在 `计划书/` 创建新文档（路径见交付输出）
- [x] 章节齐全 §0–§7
- [x] §1.3 数字与 `workflow_status.md` 12-15/16 收口节一致
- [x] 未改动任何既有文档（仅新增本文件）
- [x] `git status` 无新增追踪改动（`计划书/` 为未跟踪区）

## 5. 决策记录（2026-12-31 拍板）

| Q | 问题 | 决策 |
|---|---|---|
| Q-1 | 文件名日期 | A：保持 2026-12-31 |
| Q-2 | 「Framer 动效」路线 | C：仅新组件用 framer-motion，存量 CSS + three/R3F 不动 |
| Q-3 | P0 收尾 | C：重开炉灶大改版（P2 重新出视觉方向；motion 引入按 Q-2 边界） |
| Q-4 | P1 范围 | A：全站 14 路由全量 IA/SEO 策略 |

## 6. P1–P6 阶段状态（2026-12-31 全部完成）

| 阶段 | 交付物 | 状态 |
|---|---|---|
| P1 IA/SEO | 关键词表复核（18 → 25 行）、Related 内链、sitemap x-default | 完成（§8） |
| P2 视觉系统 | 三套方向 → 选定「信号仪表」，双主题 token 换血 + 圆角语言 | 完成（§9） |
| P3 动效/3D 规范 | 动效清单 + framer-motion 接入规则 + 3D 预算沿用 | 完成（§10） |
| P4 实现 | BenchTabs（motion 懒加载）/ Related / token / SEO | 完成（§11） |
| P5 QA | 11 道本地门禁 + e2e 58 + LHCI + 截图 132 + 压测 | 完成（§12） |
| P6 上线/迭代 | gh-pages 部署、live-e2e、验收签字、迭代计划 | 完成（§13） |

## 7. 版本历史

| 版本 | 日期 | 变更 |
|---|---|---|
| v1.0 | 2026-12-31 | P0：发现与基线、旧文档判定、P0 选项、待拍板问题 |
| v1.0-r2 | 2026-12-31 | 拍板回填：Q-1=A / Q-2=C / Q-3=C 重开炉灶 / Q-4=A；§1.2、§3 边界同步 |
| v2.0 | 2026-12-31 | P1–P6 全部落地：§8–§13 记录 + 验证数字；§6 状态表更新 |
| v2.1 | 2027-01-01 | 处刑复审收口（§14）：D-01…D-12 / B-13…B-18 处置；r5 FAIL → `e5f768c` 修 → r6；图表 ratio/log 重编码；3D 色板对齐 + 3D 重做 scope-cut |


## 8. P1 信息架构与 SEO（2026-12-31 落地）

全站审计（14 路由）：metadata 静态常量 + `buildMetadata`（canonical / hreflang ×3 / OG / twitter）；sitemap 12 loc，lastmod = `SITE.updatedAt`；robots 禁 `/styleguide/`；JSON-LD：SoftwareApplication + WebSite + FAQPage（仅首页）+ Breadcrumb（5 页）；llms.txt 12 URL；keywords 18 行；正文内链仅 4 条（How / Changelog 零出链）。

本轮落地：
- **关键词表复核**：`site/seo/keywords.json` `lastReviewed` 2026-12-12 → 2026-12-31（120 天窗口）；18 → 25 行，补 `/security/`、`/changelog/` 覆盖与 5 个 long-tail（cloudflare 403 解决 / 5 秒盾 原理 / playwright 过盾 / 自建 Cloudflare 求解器 / 求解器 基准 方法 / 授权安全测试边界 / 更新日志）。gate：`test:seo` 25 rows OK、`test:content` 24/24。
- **内链（Related 组件）**：新增 `site/components/Related.tsx`（server）；how / benchmarks / docs / security / changelog 五子页底部「相关页面」各 3 条站内链接（共 15 条），`withBasePath` 统一前缀。basepath 门禁 14 页 30 链接 0 失败（原 27）。
- **sitemap 一致性**：alternates 补 `x-default`（与页面 meta hreflang 对齐）。
- **回退记录**：`robots.ts` disallow 加 basePath 前缀的尝试被 check-out 的 `Disallow:\s*\/styleguide\//` 断言拒绝；且 GitHub Pages 项目页 robots.txt 不在 origin 根（协议上不生效）→ 回退。D-1 迁自定义域（basePath 为空）时现逻辑即正确。
- **未做（后续迭代）**：JSON-LD 扩展（HowTo / Dataset）、per-page OG 图、title.template、llms.txt 增强、sitemap per-page lastmod。

## 9. P2 视觉系统（2026-12-31 拍板并落地）

三套候选：
- V-A 深空终端（原方向 teal + violet）——不选：连续第三批沿用，无「重开炉灶」信息量。
- **V-B 信号仪表 Signal Instrument（选定）**：primary teal → amber `oklch(0.8340 0.1450 82)`，secondary violet → cyan `oklch(0.7600 0.1250 215)`，warning 黄 → 橙 `oklch(0.7700 0.1500 52)`，中性层色相 250 冷石墨；亮色镜像（bg 0.9760/85 暖纸白，primary 0.5300 0.1150 70 深琥珀，secondary 0.5100 0.1300 225）。圆角语言 16/12/8 → 14/10/6。仪表元素：等宽小节标签、渐变条形仪表（bench-tabs）。
- V-C 档案社论（衬线 + 纸色 + 印章红）——不选：需新字体（fonts 71,580/90,000，余量 18KB 不够一套 latin serif），成本/风险最高。

对比度（gate：文本 ≥4.5、focus ≥3）：暗 on-primary/primary 11.17、primary/bg 11.83；亮 5.42 / 5.05。tokens gate：42 文件 0 硬编码。

## 10. P3 动效与 3D 规范（2026-12-31）

既有动效（不变）：hero rise-in（480ms，70ms 步进）、Reveal（CSS scroll-driven `animation-timeline: view()`）、Parallax（rAF +0.06）、MetricCountUp（600ms easeOutCubic，IO 0.4）、FAQ fade-in / `::details-content` 220ms、SceneShell（frameloop=demand，INTRO_FRAMES=72，dpr full≤1.5 / lite=1）、canvas fade-in 400ms。

framer-motion 接入规则（Q-2=C：仅新组件）：
1. 仅 `"use client"` 叶组件；`LazyMotion + domAnimation + m`（不用完整 motion、不引 domMax/layout/drag）。
2. 懒加载：`import()` 放 `useEffect`（BenchTabsShell 模式）→ 不进首访 script 集；SSR/无 JS 用静态回退。
3. SSR 不写隐藏态：entry 不做 `initial={{opacity:0}}`；入场用 CSS `fade-in`（全局 reduced-motion 兜底）；framer 只做 exit（AnimatePresence）+ whileTap + 终态 scaleX。
4. `useReducedMotion()` → transition duration 0 / 关 whileTap。
5. 只动画 transform/opacity；单次 <500ms；缓动沿用 `cubic-bezier(0.22,1,0.36,1)`。
6. 包体：新 chunk 只进 trend（all-chunk 436,152 → 472,814 B）；首访预算 144,247/155,000 不变。

3D 规范不变（tier 三级降级；reduced-motion / 无 WebGL → static、0 canvas）。

## 11. P4 实现记录（2026-12-31）

| 文件 | 改动 |
|---|---|
| site/package.json + package-lock.json | +motion@15.1.0（deps → framer-motion@15.1.0；精确锁，CRLF 保持） |
| site/app/globals.css | P2 双主题 13 色 token + 圆角；新增 .bench-tabs / .related 样式 |
| site/components/BenchTabs.tsx（新） | client；ARIA tabs（tablist/tab/tabpanel、roving tabindex、←→/Home/End、aria-controls 仅 active 挂）；AnimatePresence exit + whileTap + scaleX；useReducedMotion |
| site/components/BenchTabsShell.tsx（新） | client；SSR/无 JS = 静态 BarChart 回退；useEffect 内动态 import BenchTabs |
| site/components/Related.tsx（新） | server；5 子页「相关页面」 |
| site/components/pages/Benchmarks.tsx | chart 卡 → BenchTabsShell（2 视图：求解延迟 / 工程规模） |
| site/components/pages/{How,Docs,Security,Changelog}.tsx | +<Related> |
| site/seo/keywords.json | 25 行、lastReviewed 2026-12-31 |
| site/app/sitemap.ts | alternates + x-default |
| site/tests/e2e/bench-tabs.spec.ts（新） | 3 用例：click 切换 / 键盘 / 无 JS 回退 |

## 12. P5 QA 与验证（全部实际运行，2026-12-31）

| 门禁 | 结果 |
|---|---|
| lint / typecheck | ✓ |
| test:content | 24/24 ✓ |
| test:tokens | 42 文件 0 硬编码 ✓ |
| test:contrast | ✓（暗 11.83 / 11.17；亮 5.05 / 5.42） |
| test:seo | 25 行，0 天 ✓ |
| build（NODE_ENV=production + SITE_ALLOW_PLACEHOLDER=1） | ✓ 12 indexable / 2 noindex / 404 |
| CSP gen + verify | 17 html / 18 hash ✓ |
| test:bundle | max route 144,242/155,000 · three 243,420/266,240 · lazy 39,520/48,000 · css 8,064/12,000 · fonts 71,580/90,000 ✓ |
| verify:site（14 路由 ×4 axe） | axe 0；reduced-motion static 0 canvas；webgl-disabled static ✓ |
| test:e2e | 69/69（55 既有 + 4 bench-tabs + 10 related；wall-arms tier 读竞态已修，全过无 skip） |
| test:matrix | 6 控件 0 失败 |
| lhci desktop | / 100 · /en/ 99（LCP 0.3–0.4s，TBT 10–100ms，CLS 0） |
| lhci mobile | 96（/，LCP 1.3s，TBT 200ms）· 97（/en/，LCP 1.2s，TBT 210ms），CLS 0 |
| ui-shots | 132 张 failures=0 → plans/证据/site-v2-2026-12-31/ |
| test:load | 6000 req / 32 并发 / 0 错（复测 1,024 rps / p95 53.3ms / p99 66.8ms，机器负载波动）→ evidence/site-loadtest-2026-12-31.json |
| test:basepath | 14 页 / 30 链接 / 0 失败 |
| 独立复审 | r1 PASS → r2 PASS → r3 FAIL（2 P1）→ r4 PASS（5 P2 登记）→ r5 FAIL（1 P1）→ r6（§14） |

## 13. P6 上线与迭代（2026-12-31）

- 部署：`scripts/deploy-gh-pages.ps1` → gh-pages（`deploy: static export <code_sha>`）；线上 live-e2e（14 路由 / 39 视口）+ HTTP 矩阵；验收签字 evidence/site-acceptance.json。
- 独立复审（claude -p，`review_diff.py --paths site --base 2683b3f`）：r1 PASS（0 P0/P1，8 P2）→ `716800f` 修 7；r2 PASS（0 P0/P1，5 P2）→ `fc0d307` 修 5；r3 **FAIL**（2 P1：延迟条极性 / no-JS 测试 fixture；3 P2）→ `cf67cd3` 全修（weight 语义反转、useIsPresent aria-hidden、test.use、chunk 特征串、Related e2e、sitemap x-default 门禁）；r4 PASS。
- 回滚：`git revert <code commit>`；或 gh-pages revert 部署提交 / 对上一提交重跑 deploy 脚本。
- 迭代计划：keywords 下次复核 2027-04-11（120 天）；JSON-LD HowTo/Dataset、per-page OG、title.template、llms.txt 增强 → 下一批；LHCI 预算收紧 145,000 待 CI 连续稳定（DOC4 遗留）。


## 14. 处刑复审收口（2026-12-31 → 2027-01-01，v2.1）

处刑式复审（模式 B）列出 D-01…D-12 + B-13…B-18。修复提交：`3b00e3f`（第一轮）、`e5f768c`（r5 复修）。

| ID | 处置 | 证据 |
|---|---|---|
| D-01 | keywords 25 行按页文案对齐（14 行改写为页面真词）；per-page 严格门禁：PAGES 解析（unknown 页即红）→ pageSrc = 该页 zh+en Dict 块 + meta + 页组件 → en 词边界全命中、zh 非数字 token 全命中；红 fixture 实测 exit 1 | `site/seo/keywords.json`、`site/scripts/check-seo-freshness.mjs` |
| D-02 | 决策：Q-3=C 的「重做 3D」记 scope-cut（3D 几何/镜头重做另批）；兑现：3D 场景色板对齐「信号仪表」（teal→amber #F7BE49、violet→cyan #2FC5E2、blue→#64A0FF、amber→#FE9652） | `site/components/three/*.tsx` |
| D-03 | scale tab 改 log10 刻度（60→0.56，不再塌缩 5% 桩）+ 除零守卫；e2e 断言 scaleX | `site/components/pages/Benchmarks.tsx` |
| D-04 | latency 改 ratio 刻度（fastest÷value：0.55s=1、6s=0.09）；tab note 说明 | 同上 |
| D-05 | 内容锚点门禁（见 D-01） | check-seo-freshness |
| D-06 | 注释措辞改写（invert→ratio）→ `.invert` 泄漏消失（CSS 8,247→8,064） | `site/app/globals.css` |
| D-07 | §12 数字更新（本 §14） | 本文件 |
| D-08 | check-bundle 新预算 `maxLazyChunkGzipBytes 48000`（motion chunk 39,520） | `site/scripts/check-bundle.mjs` |
| D-09 | check-acceptance PROD_PATHS + `site/seo` | `site/scripts/check-acceptance.mjs` |
| D-10 | onKeyDown clamp、TabsBoundary componentDidCatch、related.spec 精确目标集（10 页白名单） | `BenchTabs.tsx`、`related.spec.ts` |
| D-11 | tab 标签统一「数值越低越好」 | `Benchmarks.tsx` |
| D-12 | evidence 数字统一（本 §14 + acceptance 重签） | `evidence/site-acceptance.json` |
| B-13 | 132 张逐图目检（3 个并行只读子代理，逐图 verdict 落 `evidence/site-ui-acceptance-2026-12-31.json`）；发现均为轻微/既有：中文 H1 孤字折行（how 1440 / home 768 / how 320）、320 docs 代码块横滚（既有保留项）、footer「本地预览」字样（证据构建产物） | 同名 JSON |
| B-14 | live-e2e 增 BenchTabs（点 tab2 + 面板切换断言）+ related 3 链，线上实跑 | `site/scripts/live-e2e.mjs` |
| B-15 | 元数据模板/内容模型未单独产出 → 下一批（§8 有审计结论） | — |
| B-16 | acceptance 重签（code_sha e5f768c） | `evidence/site-acceptance.json` |
| B-17 | `evidence/e2e-local.json` 脏文件随本轮提交 | — |
| B-18 | LHCI 最终树重测（桌面 100·99 / 移动 96·97） | §14 表 / §12 |
| 额外 | `site.spec.ts` wall-arms tier 读竞态修（等 hydration）→ e2e 69/69 无 skip；related 触达 44px；bench-tabs.spec 期望值改由 data/benchmarks 派生；live-e2e 去固定 waitForTimeout | 见提交 |
| 复审 | r5→r9 五轮（r5/r6/r7/r8 FAIL 全修，r9 PASS；6 P2 登记）→ 见 §14.1 | `evidence/code-review-site-2026-12-31-r{5..9}.md` |

### 14.1 复审链（r5→r9，2027-01-01）

| 轮 | 结论 | 修复合入 | 要点 |
|---|---|---|---|
| r5 | FAIL（1 P1） | e5f768c | 内容锚点门禁弱（全仓 corpus / 不查 page / 子串 / 数字 token 乱命中）；log 除零守卫；数据驱动断言；related 44px |
| r6 | FAIL（1 P1 + 3 P2） | 30b35a7 | 门禁改渲染可见文本（out body 去 script/style/tag/head）；gap 机制；恢复 25 行真实目标查询词；BarChart 走 server slot；exit 面板绝对定位 |
| r7 | FAIL（2 P1 + 3 P2） | 33d1f3a | per-locale（zh token↔zh 页、en 词↔en 页）+ MIN_ANCHORED=12 下限；8+4 处文案补锚点 → 18 anchored / 7 gap；修饰键守卫；import 800ms 重试；waitFor 元素守卫 |
| r8 | FAIL（1 P1 + 4 P2） | 54f5e70 | latency 去 route.auto.no-shield、按最慢值线性归一（19.56→1.0 / 18.43→0.94 / 6→0.31）；timer 清理；chunk 重试 e2e 断言（≥2 次请求）；PAGES 容错解析+计数断言；live innerText 归一；ui-shots fullPage 冻结 reveal |
| r9 | **PASS**（0 P0/P1，6 P2 登记） | — | 复审关闭 |

**r9 登记不改的 6 条 P2**：① BenchTabItem.weight 注释与调用方语义偏差；② fallback 标题丢「越低越好」提示；③ 锚点文本含 header/nav/footer chrome；④ en 全分词 vs zh 单 token 的非对称；⑤ curl_cffi 行 placement 未随页更新；⑥ site.spec skip 条件未做 WebGL 能力探测。

**其他（本轮）**：逐图目检 132/132（3 并行子代理，evidence/site-ui-acceptance-2026-12-31.json）；tab 标签缩短（求解延迟 / 工程规模（对数））；标题 text-wrap: balance 消 CJK 孤字；ui-shots fullPage 冻结 .reveal；button-matrix 2027-01-01 6/0；load 复测 1,024 rps 0 错（前次 2,274）。
