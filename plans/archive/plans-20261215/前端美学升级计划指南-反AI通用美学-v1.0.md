# 前端美学升级计划指南 — 反 AI 通用美学（v1.0）

> 对象：`site/`（Next.js 16 静态导出双语公开站），线上 `https://lza6.github.io/CF-Bypass-Research/`。
> 基线：`master@8700ed7` 之上的工作树（2026-12-12 实测/静态确认）。
> 证据分级沿用项目约定：**已验证**（实际运行观察）/ **静态确认**（读代码确认）/ **合理推断** / **待验证**。
>
> 定位：本文接管公开站「视觉美学方向」的决定权。工程缺陷线（响应式容器、触摸目标、bundle 门禁、token/对比度/CSP 门禁）以 `Web前端增强开发计划指南.md` §11 执行记录为准并已封版，两者不重叠、不互斥。项目级状态仍以 `CF-Bypass-Research-项目总状态与待办清单.md` 为唯一状态源。

---

## 1. 目的

站点当前是"工程上正确的站"：桌面 Lighthouse 100/100/100/100、移动 96–100、axe 0、双主题对比度全过、e2e 35 用例含 11 视口矩阵。但它同时是一个"可以被忘掉的站"——系统字体栈、对称 hero、三连卡、统一 fade-up，全部落在 AI 生成站点的通用形状里。本计划只解决一件事：**在既有门禁一个都不放松的前提下，把站点从"没有错误"升级到"有美学观点"。**

判定标准不是"更好看"，而是：离开页面后能记住一个形状、一个数字的呈现方式、一个颜色信号。做不到这一点的改动，即使是趋势，也不做。

---

## 2. 真实基线（2026-12-12）

### 2.1 视觉现状盘点

| 维度 | 现状 | 出处 |
|---|---|---|
| 字体 | 纯系统栈（`-apple-system`/`Segoe UI`/`PingFang SC`/`Microsoft YaHei`），零 webfont；正文 `1rem/1.6`；代码 `--font-mono` 为浏览器默认 `ui-monospace` | `site/app/globals.css:33-34,65`、`:262` |
| 色板 | 15 个 token 双主题：深色底 `#06080d`、青主色 `#4de3c1`、紫辅色 `#a78bfa`；亮色底 `#f4f7fb`、主色 `#0b7f6b` | `globals.css:3-55` |
| 品牌标 | 26px 圆角方块，`linear-gradient(135deg, primary, secondary)`——Linear 系渐变标的标准形状 | `globals.css:100-104`、`SiteHeader.tsx:40` |
| Hero | 对称双列 `1.05fr/0.95fr`，h1 `clamp(38px,5.4vw,68px)`，eyebrow 带 22px 横线（全站唯一有观点的细节） | `globals.css:123-135` |
| 指标 | 三张等宽卡片（border+radius 14px+surface 底），数字 `clamp(24px,2.6vw,34px)` tabular-nums | `globals.css:182-186` |
| 内容布局 | `grid--3` 等高卡片墙；`cta` 1.2fr/1fr 双栏；section 间距单档 56px | `globals.css:159-178,290` |
| 背景 | body 两枚 `radial-gradient` 光晕（紫 10% + 青 9%）叠加 `--bg`，无纹理 | `globals.css:59-64` |
| 动效 | `Reveal`（opacity 0→1 + y 16px→0，220ms，once，全站统一）；card/btn hover `translateY(-2px/-1px)`；header 滚动 82% 底 + blur；faq 展开 220ms fade | `Reveal.tsx`、`globals.css:144-146,166-170` |
| 3D | tier 分级 full/lite/static，触屏/低端/减动效全 static，静态 SVG 兜底 | `SceneShell.tsx`、`globals.css:201-220` |

### 2.2 不可动摇的门禁资产（本计划的硬约束）

| 门禁 | 阈值/规则 | 实现 |
|---|---|---|
| Lighthouse 桌面 | perf/a11y/BP ≥0.9、SEO=1、LCP≤2000ms、CLS≤0.05、TBT≤200ms，error 级 | `site/lighthouserc.json` |
| Lighthouse 移动 | perf≥0.8（warn）、LCP≤2500、CLS≤0.1、TBT≤300（warn） | `site/lighthouserc.mobile.json` |
| JS 预算（gzip-9） | initial ≤256,000 B；three chunk ≤266,240 B；CSS ≤25,600 B；实测 235,546 / 241,853 / 5,674 | `site/scripts/check-bundle.mjs:13-17` |
| CSP | script-src 仅 hash、禁 unsafe-inline/eval；`font-src 'self'`；`img-src 'self' data:`；style-src 允许 unsafe-inline | `site/scripts/gen-csp.mjs:55-68` |
| token | `components/`、`app/` 硬编码色 = 0（three/ 与 OG 图白名单） | `site/scripts/check-tokens.mjs` |
| 对比度 | 8 文本色 × 2 背景 ≥4.5、on-primary ≥4.5、focus ≥3，双主题 | `site/scripts/check-contrast.mjs` |
| e2e | 35 用例：14 路由零错误、h1/canonical 唯一、axe 0、11 视口容器宽=`min(1120,clientWidth-40)`、header 64px、触摸 ≥44px、CLS<0.05、reduced-motion 零 canvas | `site/tests/e2e/site.spec.ts`、`viewport.spec.ts` |

**推论（写进每条改造的前提）**：`font-src 'self'` 与 `img-src data:` 已放行，自托管 webfont 与 data-URI 纹理不需要动 CSP；语义色 token 的值受对比度门禁锁定；e2e 断言的是容器/header/触摸/溢出，不管 hero 内部比例与指标卡形态——这是可以安全重塑的区域。**已验证**（读脚本与 spec）。

### 2.3 与「反 AI 通用美学」清单逐项对照

| 反模式 | 本站是否命中 | 判定 |
|---|---|---|
| 过度使用的字体（Inter/Segoe/Roboto 一类） | **命中**：系统栈落地即 Segoe/Roboto Nowhere，无展示体、无个性 mono | ❌ 需改 |
| 陈腐配色（#4F46E5 蓝紫、彩虹渐变） | **未命中**：青色主导有性格；但品牌渐变方块 + 紫色光晕有 Linear 克隆味 | ~ 局部改 |
| 可预测布局（对称 hero、卡片墙） | **命中**：1.05/0.95 对称 hero、三连指标卡、等高卡片墙、间距单档均匀 | ❌ 需改 |
| 通用动效（统一 fade、无意图 hover） | **命中**：全站同一个 Reveal fade-up；hover 上浮 2px 是模板动作 | ❌ 需改 |
| 缺乏深度（纯色背景） | **未命中**：已有双 radial 光晕；缺纹理级细节 | ~ 补一层 |
| 离开后记不住 | **命中**：唯一记忆点是 eyebrow 横线 | ❌ 需改 |

---

## 3. 美学方向（拍板）

**基调：精工深空（Precision Instrument）。**

这个站卖的是 solver 与 benchmark——数字、管线、可信度。最有说服力的美学不是 cyberpunk 霓虹，也不是插画营销站，而是**精密仪器面板**：数字为尊、网格为骨、青色是信号灯而非装饰。所有后续决定从这一条推导：

1. 字体为数字与代码服务——等宽字形是主角，显示体是配角。
2. 布局给大数字留白，而不是给卡片留位。
3. 动效模拟"仪器点亮"（信号出现、仪表入场），禁止装饰性淡入。
4. 背景是深空台面（微网格 + 极低噪点），不是纯色也不是烟花。

**一句话验收**：截一张 1024 宽首页图，去掉 logo 后仍能认出这是"一个测量工具的官网"。

---

## 4. 改造蓝图

### 4.1 字体战略（P1，收益最大）

**原则**：拉丁字形自托管两个 webfont，CJK 保持系统栈（CJK webfont 是 +MB 级，静态站不做，见 §7 不做清单）。中文标题仍是系统黑体——这是取舍，不是遗漏：收益集中在英文版 `/en/`、代码块、以及**全部数字**（等宽数字决定 metrics 的仪表感）。

| 角色 | 候选 A（安全） | 候选 B（**已拍板，2026-12-12**） | 依据 |
|---|---|---|---|
| 显示体（h1/h2/品牌） | Space Grotesk 600/700 | **Bricolage Grotesque 200–800 variable**（光学尺寸轴，印刷仪器混合感，AI 站使用率远低于 Space Grotesk） | 规范点名 Space Grotesk 是 Inter 的替代，但它自己正在变成新的通用体 |
| 等宽（代码/metrics 数字） | JetBrains Mono 400/700 | **IBM Plex Mono 400/600**（IBM 工程血统，数字辨识度高） | 数字是本站主角，mono 优先级高于显示体 |

**落地方式**：`next/font/local` 自托管 latin 子集 woff2（Bricolage variable 单文件 ≈40–50KB，Plex Mono 两字重 ≈30KB），`display:'swap'` + `adjustFontFallback` 防 CLS；字体走 `_next/static/media/`，被 `font-src 'self'` 允许，**不需要改 CSP**；字体不计入 JS/CSS bundle 预算口径（记账时注明），但 LCP 门禁会盯首屏文本渲染，预加载只给显示体。
**实施拆分**：P1-a 只换 mono（`--font-mono` 一处变量 + metrics 数字族），一天内可验证；P1-b 换显示体并重测 LHCI 双档。

**验收**：`npm run build` 后产物含 woff2 且 HTML 有 preload；LHCI 双档不回退；CLS 仍 <0.05；`ui-shots.mjs` 截图人工对比 1440/en 与 1024/首页。

### 4.2 品牌标与色彩观点（P1，零预算）

- 品牌 mark 从 CSS 渐变方块改为内联 SVG：两个同心弧 + 一个信号点（`currentColor` + primary），比例冻结在 26×26 viewBox。零依赖、零 CSP 变化，`title`/`aria-hidden` 语义沿用现状。
- **不动** 15 个语义色 token 的值（对比度门禁资产）。本计划不新增颜色 token、不做亮色主题暖化（收益低、门禁回归面大，见 §7）。
- 允许的动作只有一条：hero eyebrow 已在用 primary 横线，保持不变；把 `secondary` 紫光晕在 body 背景中的占比从 10% 降到 6%（CSS 一处），减少 Linear 克隆味，让青色成为唯一信号。

### 4.3 布局：不对称与数字为尊（P1）

| 位置 | 现状 | 改为 | 依据 |
|---|---|---|---|
| Hero 网格 | `1.05fr / 0.95fr` 对称 | `minmax(0,1.3fr) minmax(0,0.7fr)`，标题列独占视觉重量，场景盒收窄后右缘与 metrics 数字条右缘对齐 | 不对称构图，仪器面板的"读数区 + 视窗区" |
| Metrics | 三张带边框卡片 | **editorial 数字条**：顶部 1px `--line` 分隔 + 大号 mono 数字 + 右侧小标签，去掉卡片边框与圆角 | 数字为尊；卡片墙是通用 SaaS 形状 |
| Section 节奏 | 全站 56px 单档 | 引入 `--space-9: 96px`，仅 hero 后第一屏与 CTA 前使用 | 打破均匀，给高价值区块大胆留白 |
| 卡片墙 | `grid--3` 等高卡 | 保留（内容并列，形态合理），但卡片间距从 16px 提到 22px，标题与正文行距收紧一档 | 密度呼吸比换形态收益稳 |

**安全边界（已验证）**：`viewport.spec.ts` 只断言容器宽、header 高、触摸目标、零横向溢出，不断言 hero 内部比例与 metrics 形态；`site.spec.ts` 断言 h1 唯一、文案容器、场景控件，不触及上述类。改这四处不会红任何既有用例——但 hero 收窄后必须自己跑 11 视口矩阵确认无溢出。

### 4.4 背景深度（P2，纯 CSS）

- 微网格：`body::before` 固定层，`repeating-linear-gradient` 1px 线 × 48px 格，`opacity: 0.035`，顶部 420px 内 `mask-image: linear-gradient(#000, transparent)` 淡出。gzip 后 <300B。
- 噪点（P3 可选）：SVG `feTurbulence` data URI 叠加 `opacity: 0.025`；`img-src 'self' data:` 已放行，无 CSP 改动。
- 光晕与网格同时存在时，把 radial 光晕不透明度下调（紫 10%→6%、青 9%→7%），防"脏底"。改完必须重跑 Lighthouse 与双主题截图人工审。

### 4.5 动效：仪器点亮，不是装饰淡入（P2）

- Hero 首屏入场：eyebrow → h1 → lede → actions → metrics 五段 CSS stagger（`opacity/translateY`，70ms 步进，总计 ≤500ms），用纯 CSS animation + `--i` 延迟变量，**不用** JS。`prefers-reduced-motion` 已被全局 `0.01ms` 规则短路，无需新增分支。
- 全站 `Reveal` 保留但降级：仅用于长滚动区块，hero 不再用它（首屏 whileInView 有闪烁风险）。
- 卡片/按钮 hover：去掉 `translateY` 位移（触摸端粘滞 + 模板动作），改为 border 色与 surface 底色 `color-mix` 变化；`@media (hover:hover)` 包裹不变。
- 不做：鼠标跟随光斑。
- **修订（2026-12-12，用户拍板 P-3）**：滚动视差与数字滚动原列于不做清单，后经体验评估保留——视差仅作用于 hero 装饰层（≤24px、IntersectionObserver+rAF、reduced-motion 短路）；数字滚动为 `MetricCountUp`（SSR 输出终值、动画层 aria-hidden、sr-only 终值）。两者均过既有门禁（bundle/LHCI/e2e/CLS），故修订为"保留"，实现见 §11.1，不回退。

### 4.6 组件级细节（P2/P3）

- `CodeBlock` 保持纯文本（语法高亮需要 shiki/prism 依赖或手写 tokenizer，收益不抵成本，见 §7）；但把代码块 bar 的背景从 `--surface` 改为 `--surface-2`，代码区与 bar 形成两级台面。
- `Badge` 保持 pill；`Notice` 保持左 3px 语义条。
- `Styleguide` 页（不索引）同步新增字体展示行与网格背景说明——它是设计系统的自证页，必须与首页一致。

---

## 5. 兼容矩阵（每项改动 vs 每个门禁）

| 改动 | CSP | bundle 预算 | CLS | 对比度 | token 检查 | e2e |
|---|---|---|---|---|---|---|
| 自托管 webfont | font-src 'self' 已允许，**不改** | 字体不计入 JS/CSS 口径；CSS 增量 <200B | next/font fallback 度量，须复测 <0.05 | 不涉及 | 不涉及 | 无断言；LHCI LCP 盯 |
| brand mark SVG | 内联 SVG 不需 CSP | 0（组件内常量） | 固定 26×26，无 | 用 primary，现状对比度不变 | 用 `currentColor`，不新增硬编码色 | 无 |
| hero/metrics/section CSS | 不涉及 | CSS +≤1KB（余量 19.9KB） | transform 无布局位移 | 数字色不变 | 只动 layout 属性 | 复跑 11 视口矩阵 |
| 微网格背景 | 不涉及 | gzip <300B | 固定伪元素，无 | 光晕降不透明度后重测文字底色对比 | 用 `--line` | CLS 门禁盯 |
| CSS stagger 入场 | 不涉及 | 0（纯 CSS） | transform 不引起 CLS | 不涉及 | 不涉及 | reduced-motion 用例兜底 |
| hover 去位移 | 不涉及 | 0 | 无 | 不涉及 | 不涉及 | 无 hover 断言 |

---

## 6. 分期与验收

### Phase 1 — 字体 + 信号区（一个批次，先交付可见差异）

1. P1-a：mono 字体自托管（`--font-mono` + metrics 数字族 + 代码块），`npm run build` 看产物。
2. P1-b：显示体自托管（h1/h2/brand），LHCI 双档复测。
3. 品牌 mark 换 SVG；body 紫光晕降 6%。
4. Hero 网格不对称 + Metrics 数字条 + section 96px 档。

**验收（每步都跑）**：

```powershell
cd site
$env:NODE_ENV="production"; npm run lint; npm run typecheck; npm run build
npm run csp; npm run verify:csp
npm run test:tokens; npm run test:contrast; npm run test:content
npm run verify:out; npm run verify:site
npx playwright test
node scripts/check-bundle.mjs
npm run lighthouse; npm run lighthouse:mobile
```

> 环境注意（既有记录）：本机全局 `NODE_ENV=development` 会让 `next build` 在 `/_global-error` 预渲染崩溃，构建必须 `NODE_ENV=production`。**已验证**（12-11 执行记录）。

### Phase 2 — 背景与动效

微网格 → hero CSS stagger → hover 去位移 → CodeBlock 两级台面。验收同上，另跑 `node scripts/ui-shots.mjs`（4 视口 × 2 主题 × 3 页）人工逐图过一遍 hero 与 metrics。

### Phase 3 — 择机

噪点纹理、Styleguide 同步、把新截图登记为基线证据（`plans/证据/site-v2/`）。

### 线上复验（部署后）

```powershell
# gh-pages 重建后
curl -I https://lza6.github.io/CF-Bypass-Research/          # 200 + CSP 头
curl -I https://lza6.github.io/CF-Bypass-Research/_next/static/media/<font>.woff2  # 200
node scripts/ui-shots.mjs https://lza6.github.io/CF-Bypass-Research/
```

---

## 7. 不做清单（防止范围膨胀）

- **不换栈**：Next 静态导出 + RSC 零客户端负担是资产，迁 Astro/Vite 收益（初始 JS 减半）不抵 7 页 × 双语 + 全门禁链的重写风险。
- **不引入中文 webfont / 全量字体子集化**：CJK webfont 是 +MB 级，静态站正确解是系统栈。
- **不加图标库、不用图标字体**：新图标一律内联 SVG（现状规则沿用）。
- **不做语法高亮依赖**（shiki/prism/手写 tokenizer）：代码块 3 处，收益不抵依赖与预算。
- **不做 PWA/Service Worker**：缓存陈旧是内容站最贵的事故。
- **不重写 3D 场景**：tier 分级 + 静态兜底已是正确解，美学改的是"容器与周边"，不是渲染器。
- **不动 15 个语义色 token 的值**、不做亮色主题回炉：对比度门禁是核心资产，回炉的回归面大、感知收益小。
- **不做鼠标跟随光斑、滚动视差、彩虹渐变、玻璃卡片墙**：前两个是 gimmick 且有成本，后两个是规范明列的反模式。
- metrics 数字滚动（count-up）例外：2026-12-12 拍板按 Vibe M4 落地（实现与 a11y 约束见 §11、§12），不计入本条禁令。
- **不为 hover 加声音/触感**：零用户需求。

---

## 8. 质量检查单（发版抽检）

- 视口：320 / 360 / 768 / 901 / 1024 / 1440，深浅双主题，首页与 `/en/` 各一遍（`ui-shots.mjs` 产图）。
- 字体：DevTools Network 确认 woff2 200 且 `font-display: swap`；首屏文本无长时间不可见；系统字体回退下无跳版。
- 动效：DevTools 模拟 `prefers-reduced-motion`，hero 入场与卡片 hover 全停；CLS 面板 <0.05。
- 对比度：改动光晕/背景后，8 文本色 × 2 背景的 `check-contrast` 必须复跑通过。
- 键盘：Tab 全路径焦点环可见（既有 e2e 覆盖，改动 hover 后补一遍）。
- 记忆点验收：1024 首页截图给未接触过项目的人看 3 秒，能说出"这是个测过的工具站"。

---

## 9. 本文件自身验证记录

- 基线数字全部来自仓库实测/产物：`site/app/globals.css`（行号逐条核对）、`site/scripts/{gen-csp,check-bundle,check-tokens,check-contrast,ui-shots}.mjs`、`site/tests/e2e/{site,viewport}.spec.ts`、`plans/证据/site-v2/live-1024-dark-home.jpg`（线上现状目检）。
- 门禁阈值与 `check-bundle.mjs:13-17` 的 `BUDGETS` 逐字一致；CSP 指令与 `gen-csp.mjs:55-68` 逐字一致。
- "改 hero/metrics 不会红既有用例"的结论来自逐条读 `viewport.spec.ts`（断言容器宽/header 高/触摸/溢出）与 `site.spec.ts`（断言 h1 唯一/场景控件/CLS/焦点环），**静态确认**。
- 线上地址与部署事实来自 `workflow_status.md` 部署记录（`gh-pages` 分支、`SITE_BASE_PATH=/CF-Bypass-Research`），**已验证**（12-11 冒烟）。
- 待验证项：webfont 的实际 LCP 影响（需 P1 落地后 LHCI 实测）；Bricolage Grotesque 字形在 14px 以下的可读性（需截图人工审）。

---

## 10. 拍板记录

- **字体组合：B（Bricolage Grotesque + IBM Plex Mono）**，2026-12-12 主人拍板。
- **改造档位：全量（Phase 1 + 2 + 3）**，2026-12-12 主人拍板。

---

## 11. 执行记录（2026-12-12，全量落地）

### 11.1 落地清单

| 项 | 实现 | 文件 |
|---|---|---|
| 字体 | `next/font/local` 自托管：Bricolage variable（41,344 B）+ Plex Mono 400/600（14,648 + 15,588 B），latin 子集，显示体 preload，`adjustFontFallback` 生成 size-adjust 112.88% 的 fallback 防 CLS | `site/lib/fonts.ts`、`site/fonts/`、双语 layout |
| 标题字体 | `--font-heading` 应用到 `.hero h1`、`.section__head h2`、`.cta h2`、`.brand__text`；CJK 回退系统栈 | `globals.css` |
| 等宽 | `--font-mono` 换 Plex Mono，用于代码块与 `.metric__value` | `globals.css` |
| 品牌标 | CSS 渐变方块 → 内联 SVG（刻度环 + secondary 弧 + primary 信号点） | `SiteHeader.tsx`、`globals.css` |
| Hero | 网格 `1.05fr/0.95fr` → `1.3fr/0.7fr`；五段 CSS stagger 入场（480ms，70ms 步进） | `globals.css` |
| Metrics | 三张卡片 → editorial 数字条：顶部 1px 线、列间竖线、mono 大数字；≤900px 单列竖排 | `globals.css` |
| 背景 | 48px 微网格（`--line` 22% 混合）+ 3.5% feTurbulence 噪点（data URI，`img-src data:` 已放行）；紫光晕 10%→6%、青光晕 9%→7% | `globals.css` |
| Hover | 删除 btn/card 的 `translateY` 位移，卡片改 border + 底色 mix | `globals.css` |
| Styleguide | 字体展示行（Bricolage/Plex Mono 字样 + 数字样例）、背景说明、卡片文案修正 | `Styleguide.tsx` |
| 截图工具 | `ui-shots.mjs` 等待 220ms → 900ms（覆盖 stagger 上限，防捕获动画中途的 opacity 0） | `scripts/ui-shots.mjs` |
| metrics count-up | 新增 client 组件：静态 HTML 输出终值（无 JS/SEO 可见），hydration 后归零、进视口 600ms easeOut 滚到终值；可见层 `aria-hidden` + `sr-only` 终值；reduced-motion 直出终值；`tabular-nums` + 固定小数位防抖动 | `MetricCountUp.tsx`、`Home.tsx` |

### 11.2 验证矩阵（实际执行，机器：本机 Windows）

| 门禁 | 结果 |
|---|---|
| lint / typecheck | ✓ 0 错 |
| build（`NODE_ENV=production NEXT_PUBLIC_SITE_URL=https://ci.cf-solver.dev`） | ✓ 12 可索引 + 2 noindex + 404，OG 冻结 1200×630；产物含 woff2 preload、`@font-face` + fallback 度量 |
| CSP 生成/校验 | ✓ 17 HTML、18 hash；`font-src 'self'` 放行本地字体，未改指令 |
| tokens | ✓ 35 文件 0 硬编码色 |
| contrast | ✓ 双主题文本 ≥4.5、focus ≥3（光晕降透明度后复测） |
| content / SEO | ✓ 12/12；关键词 12 行 35 天 |
| bundle | initial 238,378 / 256,000 B；three 243,420 / 266,240 B；CSS 7,564 / 25,600 B（含 count-up 组件与同日并行批次的增量） |
| count-up 行为 | ✓ 手动采样：350ms 中途值 `12.37 s`、1300ms 终值 `18.43 s`；`sr-only` = 终值；可见层 `aria-hidden=true`；reduced-motion 250ms 内即终值 |
| verify:site | ✓ 14 路由 axe 0；reduced-motion / 无 WebGL 均 static 零 canvas |
| Playwright e2e | ✓ **41/41**（含 11 视口矩阵、safe-area、触摸 44px、CLS<0.05） |
| LHCI 桌面（1350×940） | ✓ 100/100/100/100，LCP 0.3–0.4s、CLS 0、TBT 0ms |
| LHCI 移动（412×823，4× CPU） | ✓ 复跑 `/` 100 分 LCP 1.2s TBT 40ms；`/en/` 99 分 LCP 1.2s TBT 100ms（首跑 `/en/` 出现一次 LCP 5.5s，复跑不复现，判定单次 runner 噪声） |
| ui-shots | ✓ 28 张（4 视口 × 2 主题 × 3 页 + 4 交互态），failures=0；1024 深/亮首页已人工过目 |

### 11.3 未执行项

- 线上部署与线上冒烟：`gh-pages` 推送属外部写入，未授权，等主人指示；本地已按 staging 口径全链通过。
- 真机 iOS / Android 手测：无设备，safe-area 与字体渲染仅桌面 Chromium 与模拟断言。
- Vibe-Coding 指南的 M4（metrics count-up）与本指南 §7 冲突，见 §12。

---

## 12. 与并存计划的边界仲裁（2026-12-12）

同日 `计划书/` 下并存三份计划，重叠区的最终归属如下，避免执行者两头照做：

| 重叠区 | 归属 | 仲裁结论 |
|---|---|---|
| 字体、背景纹理、hero 比例、metrics 形态 | **本指南** | 已落地，见 §11 |
| 落地页叙事、信息架构、回落链步进器 | `品牌落地页设计计划指南.md` | 其 §3 已声明引用本指南、不另立视觉规范；其 Phase 1（PipelineStepper 等）已在同一工作树落地，与本指南同屏共存并通过全部 41 用例 |
| hero 入场 | **本指南的 CSS stagger** | `站点Vibe-Coding升级计划指南.md` M1（Reveal + delay 包 client 边界）被本实现取代：零 JS 增量、保持 RSC，目标一致 |
| 卡片 hover | **本指南的去位移 + 底色** | Vibe M3 的"保留 -2px 位移 + 加光"不执行：位移是模板动作且触摸端粘滞 |
| metrics count-up | ~~待主人裁决~~ **已裁决：做**（2026-12-12） | 按 Vibe M4 落地；a11y 约束全部执行（`aria-hidden` 动画层 + `sr-only` 终值 + reduced-motion 直出），实现与验证见 §11。本节原"不做"立场作废 |
| 色板值域（glow token / OKLCH） | `站点Vibe-Coding升级计划指南.md` | 本指南不新增颜色 token；Vibe 的 A/B 方案走"双主题定义 → check-tokens → check-contrast"三步，自身范围内合法，与本指南无条款冲突 |
| 3D 材质与一次流动性动画（D1/D2） | `站点Vibe-Coding升级计划指南.md` | 本指南不动 3D 渲染器（容器与周边除外） |
| SEO 关键词、结构化数据 | `站点Vibe-Coding升级计划指南.md` | 本指南不涉及 |
| 滚动视差（Vibe M2） | `站点Vibe-Coding升级计划指南.md` | 本指南不做；若 Vibe 落地，须过 CLS<0.05 与 reduced-motion 门禁 |
