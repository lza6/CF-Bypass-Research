# 站点 Vibe-Coding 升级计划指南——视觉 / 动效 / 3D / SEO

> 审计对象：`site/`（Next.js 静态导出双语公开站），核验基线 `master@f64a465`（2026-12-12 实测 + 线上抓取）。
> 证据分级沿用项目约定：**已验证**（实际运行/抓取观察）/ **静态确认**（读代码确认）/ **合理推断** / **待验证**。
> 与既有计划的分工：`计划书/Web前端增强开发计划指南.md` 是工程增强批次（F-01..F-11 已全部落地，E2E 38/38 绿），本文覆盖**表现层升级**（趋势色板 / Framer 动效 / 3D 沉浸 / SEO 关键词趋势），不改动那份文档的工程底座结论。
> 视觉基底（字体 / 背景 / hero 比例 / metrics 形态）与本文重叠条款（M1 入场、M3 卡片 hover、M4 count-up）的最终仲裁见 `前端美学升级计划指南-反AI通用美学-v1.0.md` §12。
> "Framer"口径澄清：本站使用 `motion` 14.9.1（Framer Motion 官方后继包，`import … from 'motion/react'`），即 Framer 动效技术栈本体。**不迁移到 Framer 建站平台**——静态导出、双语路由、CSP hash、9 道 CI 门禁全部围绕当前栈建成，迁移是纯重写，无收益。

---

## 1. 现状基线（2026-12-12）

| 维度 | 现状 | 出处 |
|---|---|---|
| 栈 | Next.js 16.4.5（App Router，`output:'export'`，trailingSlash）+ React 19.3.1 + Tailwind 4.3.4（仅 preflight）+ motion 14.9.1 + three 0.187.0 + @react-three/fiber 9.8.2 | `site/package.json` |
| 路由 | 7 页 × 中英 = 14 静态路由；styleguide 不索引不导航 | `site/content/site.ts:114-154` |
| 色板 | 双主题 token：深底 `#06080d` / 亮底 `#f4f7fb`；primary 薄荷 `#4de3c1`（亮 `#0b7f6b`）、secondary 紫 `#a78bfa`（亮 `#6d4ae0`）+ 四语义色 + shadow/radius/space/dur/font | `site/app/globals.css:3-60` |
| 动效 | motion 仅 `Reveal` 一处：opacity+y16、220ms、`cubic-bezier(.22,1,.36,1)`、`whileInView once`、`useReducedMotion` 短路 | `site/components/Reveal.tsx` |
| CSS 动效 | transition 140/180ms（hover/主题切换）；FAQ fade-in 220ms；scene canvas fade-in 400ms；reduced-motion 全量降至 0.01ms | `site/app/globals.css:93-404` |
| 3D | 2 个装饰场景 `ChallengeWall`/`Pipeline`；tier full/lite/static；`pointer:coarse`/saveData/低内存 → static；`frameloop="demand"`；camera rig 跟随指针 ±0.35/±0.18；token 模型**刻意静态**（代码注释：设计禁止自动旋转） | `site/components/three/*`、`SceneShell.tsx:40-72` |
| SEO | `buildMetadata`：canonical + hreflang（zh-CN/en/x-default）+ OG + Twitter；JSON-LD：SoftwareApplication、WebSite、FAQPage（每语言 5 问）、BreadcrumbList（每内容页）；sitemap 绝对 URL + 语言 alternates + lastmod；robots 禁 styleguide | `site/lib/metadata.ts`、`site/lib/jsonld.ts`、`site/app/{sitemap,robots}.ts` |
| 关键词表 | `seo/keywords.json` 12 行 × head/body/long-tail 三层 × intent（commercial/technical/comparison/integration/research/support）× placement 精确到 H1/H2/H3/FAQ/表格；`check-seo-freshness.mjs` 门禁：≥10 行、必填字段、120 天复审 | `site/seo/keywords.json`、`site/scripts/check-seo-freshness.mjs` |
| 线上 SEO | GitHub Pages `https://lza6.github.io/CF-Bypass-Research/`：sitemap 绝对 URL、canonical、hreflang x-default、robots、CSP meta、6 个 JSON-LD 块全部实测正确 | 2026-12-12 线上抓取（**已验证**） |
| 门禁 | lint / typecheck / build / CSP 20 hash / content 12/12 / tokens 0 硬编码 / contrast 双主题 / SEO 新鲜度 / bundle 预算 / verify:site 14 路由 axe 0 / Playwright 38/38 / LHCI 桌面 100×4、移动 91–99 | `workflow_status.md` |
| 预算余量 | initial 235,546 / 256,000 B（余 ~20KB）、three 241,853 / 266,240 B（余 ~24KB）、CSS 5,674 / 25,600 B | 2026-12-11 执行记录 |

**结论**：站点工程底座健康，动效和 3D 处于"克制够用"档——入场有、层次少、滚动无叙事；色板已是 2026 主流组合（暗底 + 高饱和 neon accent），缺的是层次感；SEO 基础管线齐全，关键词表停在 2026-11-06 版本（今天距复审上限还有 ~84 天）。本轮所有升级都必须在既有 9 道门禁内完成，不换栈、不重写。

**工作树既成事实（2026-12-12 核验，属本批基线而非本轮交付）**：hero 已有 CSS 分层入场动画（`rise-in` 480ms，70/140/210/280ms 级联，globals.css:150-158）；自托管 latin 子集 webfont 已引入（Bricolage Grotesque display + IBM Plex Mono，`site/lib/fonts.ts`，CJK 仍走系统栈）；body 已有噪点纹理 + 48px 网格背景；logo 已 SVG 化；metrics 已分栏化；`PipelineStepper` 交互组件已存在。本文后续章节按此基线排程。

---

## 2. 设计原则（vibe 但不破门禁）

1. 任何改动必须过既有全部门禁：bundle 预算、CSP hash、token 0 硬编码、对比度、axe、reduced-motion、视口矩阵、LHCI 双档、38 条 E2E。
2. 新颜色一律走 token：`:root` 双主题定义 → `check-tokens` → `check-contrast`。渐变/光晕用 `color-mix()` 从既有 token 派生，**不新增字面色值**。
3. 动画只碰 transform / opacity / color；3D 保持 `frameloop="demand"` + tier 降级语义；所有新动画 `useReducedMotion` 短路。
4. SEO 落点在内容与结构化数据；不写 `meta keywords`，不堆砌。
5. 该判断就判断：不做页面转场、不做 postprocessing/bloom、不迁建站平台（理由见各节"不做"清单）。

---

## 3. 色板计划

### 3.1 现状评估

深空底（`#06080d`）+ 薄荷 primary + 紫 secondary，配 `body` 上两团 `radial-gradient` 氛围光（globals.css:62-73）——这套组合本身就在 2026 主流行列。问题不在色相，在**层次**：卡片 hover 只有 1px 边框变亮，hero 无光晕层次，场景背光与页面背景脱节。

### 3.2 方案选项（Phase 0 拍板）

**A. 极光层增强（推荐）**
新增派生 token `--glow-primary` / `--glow-secondary`（`color-mix(in srgb, var(--primary) 35%, transparent)`），用于 hero 光晕、卡片 hover 描边光、场景容器的背光渐变。另将 `body` 的两团氛围光按断点微调位置（移动端单团居中）。
- 优点：零新字面色、diff 约 30 行 CSS、双主题自动适配、对比度门禁天然不受影响（仅装饰层）。
- 缺点：视觉提升幅度中等。
- 风险：低。

**B. OKLCH 色域迁移（与 A 同批或独立）**
全部 token 色值改写为 `oklch()`。收益：渐变插值不再经过 sRGB 灰带，极光/光晕观感更干净，且支持更宽色域（P3 屏）。
- 优点：同样的色相更"通透"，是 A 的底层升级；`check-contrast.mjs` 用 `getComputedStyle` 取色，现代 Chromium 已支持 oklch 计算（**待验证**：落地时先跑一遍 contrast 门禁确认）。
- 缺点：token 全线改写（约 30 行）；旧浏览器（IE 级）不支持——与本站目标受众无关。
- 风险：中低。若 contrast 脚本对 oklch 返回值处理不当，回退为 sRGB 十六进制即可（一行级回滚）。

**C. 换整套色系（如克因蓝/酸性黄绿）**
- 优点：辨识度重置。
- 缺点：需重过 contrast + 全量截图验收 + 3D 场景材质色（`ChallengeWall` 里是字面量 `#4DE3C1` 等，白名单外）也要同步；回归面最大。
- 判断：本轮不做，记录为"品牌视觉决策"备选。

### 3.3 落地规则与验收

- 新增 token 同时定义在 `:root` 与 `html[data-theme="light"]`；3D 材质若引用新 token，需评估 `check-tokens` 白名单（`three/` 目前豁免）。
- 验收：`npm run test:tokens && npm run test:contrast`，再跑 `site/scripts/ui-shots.mjs` 双主题截图人眼过一遍（28 张模板不变）。

---

## 4. motion（Framer 动效）计划

### 4.1 现状

`Reveal` 只负责"区块入场"（opacity+y16，once）。hero 四个元素同一节奏进场；滚动时无任何叙事；metrics 数字静态；FAQ 只有 fade-in。动效应答"层次感与完成度"，不上"处处动"。

### 4.2 升级项

**M1 hero 分层入场（P1）**
`Home.tsx` hero 内 eyebrow / h1 / lede / actions / 场景容器按 `delay = index * 0.06` 依次 Reveal（复用现有组件，改 4-5 处调用 + 场景容器包一层 div）。bundle 增量为 0。
- 验收：hero 在 reduced-motion 下静态呈现；LHCI 移动 TBT 不劣化（现 60–230ms，warn 线 300ms）。

**M2 滚动视差（P2，可选）**
hero 装饰场景随滚动轻微位移（`translateY` ≤ 24px）。实现有二：
- IO 方案（推荐）：IntersectionObserver 驱动 className 切换 + CSS `transform`，零新依赖、可被 reduced-motion 全局关断。
- `useScroll`/`useTransform`：motion 的滚动钩子在 `LazyMotion features={domAnimation}` 之外，需引入 `domMax` 或单独引入，bundle 会涨。**不做**，理由是增量收益不抵预算与复杂度。
- 注意：视差只作用于 `aria-hidden` 的装饰层，不作用于正文。

**M3 卡片 hover 微交互（P1）**
现有位移（-2px，`@media (hover:hover)` 内）保留，加边框光：`border-color` 过渡至 `color-mix(...primary 45%...)` 已有（globals.css:166），新增一层 `box-shadow: 0 0 0 1px var(--glow-primary)` 淡入。纯 CSS，~6 行。

**M4 metrics 数字 count-up（P1）**
`Metric` 组件的数值在进入视口后 600ms 内从 0 滚动到目标值。
- 实现：客户端小组件（~40 行），IO 触发，`requestAnimationFrame` 线性插值，结尾吸附精确值。
- 可访问性硬约束：动画数字层 `aria-hidden`，旁边放 `<span class="sr-only">`（或现有语义结构）呈现最终值；reduced-motion 直接渲染终值；数字 `tabular-nums` 保持（防宽度抖动）。
- 禁止：不为 count-up 引第三方库。

**M5 FAQ 展开过渡（P2）**
`<details>` 已可用；把 `fade-in 220ms` 升级为 `grid-template-rows: 0fr → 1fr`（现代三浏览器均支持）的展开过渡，content 包一层 `overflow:hidden`。局限：动画期间容器高度变化属 layout 变化，仅限 FAQ 单项内部（页面不跳），注明为有意取舍。

**M6 页面转场（不做）**
静态导出 + 客户端路由下 View Transitions 集成成本高、对 SEO 零收益，记录为候选不做。

### 4.3 验收

- `npm run build && node scripts/check-bundle.mjs`：initial ≤ 256,000 B（余量 ~20KB，M1/M3/M5 纯 CSS，M4 约 +1KB gzip）。
- `npx playwright test`：38 条全绿（reduced-motion、CLS、场景、主题持久化用例原样保留）。
- `npm run lighthouse && npm run lighthouse:mobile`：桌面四项不降；移动 TBT 仍 ≤ 300ms warn、CLS ≤ 0.1。

---

## 5. 3D 计划（three / R3F）

### 5.1 现状

两个装饰场景均为 demand 帧循环：静止不渲染、指针移动才 invalidate；camera rig 已有指针视差；token 模型按设计保持静态；触屏/低端/reduced-motion 一律 static 并回落等价 SVG + 表格数据。

### 5.2 升级项

**D1 材质与灯光层次（P1）**
- 调 `ambientLight`/`directionalLight` 强度与 `emissiveIntensity` 曲线（选中 0.52→0.6，未选中 0.16 保持），加一盏低强度点光制造纵深。
- 光晕不引 postprocessing（bloom 需 `@react-three/postprocessing` 新依赖 + 全屏 pass，预算与耗电都不值）：用 additive 半透明 sprite/plane 贴在 panel 背后模拟辉光。
- 验收：软渲染 10× 节流实测 ≥ 60fps 目标（沿用 2026-11-06 的 `3d-fps` 口径）。

**D2 入场"一次性流动"动画（P2）**
场景 armed 后，在 ≤1.2s（≤72 帧）内手动 `invalidate()` 循环播放一次 token 沿 wall→pipeline 的流动，然后回 demand 静默。
- 约束：不改 `frameloop`；动画结束必须停帧；reduced-motion/static tier 不参与；帧数上限写进代码常量并在 E2E 里断言 `__sceneFrames`（已有 metrics 钩子 `w.__CF_SCENE_METRICS`）。
- 这是本轮唯一改 3D 行为的项，先做 D1 再评估是否需要它。

**D3 场景↔页面联动（P2）**
`SceneShell` 的 `selected` 状态已有；把 selected 节点对应的高亮传到下方 benchmark 表格行（`aria-current="true"` + 行背景淡高亮）。纯标记层改动，需把 `SceneShell` 的 state 上提或加回调，改 2-3 个文件。

**D4 保持不动的约束（硬性）**
- `pointer:coarse` → static 不发 three chunk（242KB）不变。
- `SceneBoundary` 错误边界、SVG fallback、`aria-hidden`、等价表格不变。
- three chunk ≤ 266,240 B（余量 ~24KB，D1/D2/D3 均在现有 three 代码内，不新增依赖）。

### 5.3 不做

postprocessing/bloom、GLTF/外部资产、场景自动旋转（代码注释已明确设计禁止）、移动端加载 3D。

---

## 6. SEO 计划

### 6.1 现状（已验证，含线上）

canonical、hreflang（含 x-default）、OG/Twitter 卡片、sitemap（绝对 URL + 语言 alternates + lastmod）、robots、JSON-LD 四类 schema、每页唯一 h1（verify:site 断言）——基础管线完整且线上正确。关键词表本轮由 12 行刷新为 18 行（lastReviewed 2026-12-12），120 天门禁内。

### 6.2 增量

**S1 关键词表刷新（P1）**
现表缺 2026 检索面的两类语义：
- 生态对标组（intent=comparison）：`scraping api alternative`、`cloudflare bot management bypass`、`puppeteer cloudflare 403`、`curl_cffi ja3`——对应竞品站（ScraperAPI/BrightData/FlareSolverr 生态）的真实检索路径；
- 研究/长尾组（intent=research/technical）：`nodriver cloudflare`、`camoufox cloudflare`、`cloudflare turnstile 自动通过`。
规则：每行必须有 zh/en/page/tier/intent/placement 六字段，placement 指向**实际存在的**标题或区块；更新 `lastReviewed`。表结构不改，只加行（≥10 行门禁天然满足）。
- 标注：候选词基于同类工具站检索面归纳，**不是搜索量实测**（无 GSC 数据）；上线 2-4 周后以 GSC 曝光/点击复盘取舍。

**S2 FAQ 扩充（P2）**
现每语言 5 问。补 3-5 个长尾问（如 "cf_clearance 复用与过期"、"Turnstile token 有效期"、"route=auto 降级顺序"），答案必须与 `docs/` 事实同源，禁止编造数字；FAQPage schema 自动跟随 `home.faqs` 数组，无需改 schema 代码。

**S3 结构化数据（判断：不加）**
docs 页加 HowTo schema 曾被考虑——Google 已弱化 HowTo 富结果展示，收益趋零，不做；改在 docs 页 H 结构与首段强化 "Cloudflare solver API" 集成词（keywords.json 已把该词指向 docs 的 H2/code，保持）。

**S4 内链（P1）**
3 处上下文深链：benchmarks → how-it-works（机制解释）、docs → benchmarks（性能数据）、security → docs（授权边界）。文案级改动，进 `DICT`。

**S5 复审机制（规则，不新增脚本）**
现有 `check-seo-freshness.mjs` 120 天门禁即硬保险；叠加人工规则：每季度或 GSC 曝光变化 > 20% 时复审一次，更新 `lastReviewed` 与行内容。写入本文档即生效，不再造第二套工具。

### 6.3 不做

`meta keywords`（Google 2009 起忽略）、关键词堆砌/隐藏文本、自动 locale 跳转（hreflang 已够）、FAQ 文案与 docs 事实脱钩。

---

## 7. 分期与拍板

### 7.1 待拍板选项（Phase 0）

| 编号 | 问题 | 选项 | 推荐 |
|---|---|---|---|
| P-1 | 色板方向 | A 极光层增强（低风险）／ B OKLCH 迁移（观感更通透）／ C 换整套色系（不做） | A，B 倾向同批 |
| P-2 | 动效范围 | 起步包（M1+M3+M4）／ 完整包（+M2+M5） | 起步包先上，M2/M5 看效果 |
| P-3 | 3D 范围 | 仅 D1 材质灯光 ／ D1+D3 联动 ／ D1+D2+D3 全量 | D1+D3，D2 之后评估 |

**拍板结果（2026-12-12）**：P-1 = **A+B 同批**（OKLCH token 迁移 + glow 层）；P-2 = **完整包 M1–M5 全量**（M1 以既有 `rise-in` 为准，不另造）；P-3 = **D1+D2+D3 全量**。执行合并为单批，一次全量验证。

### 7.2 分期（按拍板结果）

**批次一（已执行）**：OKLCH token 迁移 + glow token + hero/scene 光晕 + 卡片描边光（M3）→ M2 视差 + M4 数字滚动 + M5 FAQ 高度过渡 → D1 灯光光晕 + D2 一次性入场（≤72 帧）+ D3 场景↔表格联动 → S1 关键词刷新 + S4 内链。验收：§8 全量命令，结果见 §11。

**待时机**：S2 FAQ 扩充（需文案批次）、LHCI 收紧（沿"连续 10 次 CI 稳定"规则）、D-1 正式域部署授权。

---

## 8. 验收命令

**每批次最小集**

```bash
cd site
npm run lint && npm run typecheck
npm run test:tokens && npm run test:contrast      # 动色板/样式时
npm run build                                      # NODE_ENV=production（本机全局 NODE_ENV=development 会崩 _global-error）
node scripts/check-bundle.mjs
npx playwright test
```

**发版前全量**

```bash
cd site
npm ci && npm run lint && npm run typecheck && npm run build
npm run csp && npm run verify:csp
npm run test:content && npm run test:tokens && npm run test:contrast && npm run test:seo
npm run verify:out && npm run verify:site && npm run test:e2e
node scripts/check-bundle.mjs
npm run lighthouse && npm run lighthouse:mobile
node scripts/ui-shots.mjs                          # 双主题截图
```

**3D 改动追加**：软渲染 10× 节流帧率实测 + static tier 不发 three chunk 的断言（E2E 已覆盖）。

---

## 9. 风险与限制

- 真机 iOS/Android 手测仍缺设备（沿既有批次结论），动效观感以 Chromium 仿真 + 截图为准。
- 3D 只有软渲染（SwiftShader）环境，材质/光晕的真实 GPU 观感**待真机或独显环境验证**；D1 落地后以静态截图 + 帧率数据作为本机可给出的最强证据。
- 关键词候选无搜索量实测（无 GSC 接入），S1 是策略性刷新，效果复盘要等上线 2-4 周。
- OKLCH 与 `check-contrast.mjs` 的兼容性已解决：脚本扩展 oklch 解析（OKLab 矩阵），色值往返误差 0，门禁通过（见 §11）。
- GitHub Pages 是占位部署，正式域（D-1）未授权；SEO 排名类收益要等正式域名落地后再评估。

## 10. 已确认保持不动的机制

静态导出、RSC 客户端边界（5 处 `'use client'`）、系统字体栈（不引 CJK webfont）、reduced-motion 全量关断、`frameloop="demand"`、tier 降级、CSP hash 体系、`check-tokens`/`check-contrast`/`check-seo-freshness`/`check-bundle` 四道脚本门禁、双语 hreflang 结构、关键词表 JSON 结构。

---

## 11. 执行记录（2026-12-12，拍板后单批落地）

**落地清单**

| 项 | 实现 | 文件 |
|---|---|---|
| 色板 A+B | 13 个颜色 token 双主题改 `oklch()`（往返误差 0）；新增 `--glow-primary`/`--glow-secondary`（`color-mix(in oklch…)` 派生，不新增字面色值）；hero 光晕 + 底部渐变细线；scene 卡片双层背光；卡片 hover 描边光 | `globals.css` |
| 对比度门禁升级 | `check-contrast.mjs` 支持 `oklch()` 解析（OKLab→linear RGB 矩阵），阈值逻辑不变 | `scripts/check-contrast.mjs` |
| M2 视差 | `Parallax` 组件（IO+scroll rAF，≤24px 位移，reduced-motion 短路），包 hero 场景 | `components/Parallax.tsx` |
| M3 卡片光 | `.card:hover` 增加 `glow-primary` 1px 光边 + 外部辉光，随 `--dur-fast` 过渡 | `globals.css` |
| M4 数字滚动 | `MetricValue` 组件：IO 触发 600ms 缓动，`aria-hidden` 动画层 + `sr-only` 终值，reduced-motion 直接终值 | `components/MetricValue.tsx`、`ui.tsx` |
| M5 FAQ 过渡 | `@supports selector(::details-content)` 内 block-size 高度过渡（220ms），旧浏览器保留原 fade-in | `globals.css` |
| D1 灯光光晕 | 环境/点光重配 + additive 光晕 sprite（程序化 canvas 纹理，零新依赖，不用 postprocessing） | `three/ChallengeWall.tsx`、`three/Pipeline.tsx` |
| D2 一次性入场 | armed 后 ≤72 帧手动 `invalidate()` 循环播放面板浮起/节点聚拢/扫描光点，结束回 `demand` 静默 | 同上 |
| D3 场景↔表格联动 | `SceneLink` context：场景选中节点同步高亮下方等价数据行（`aria-current` + `tr.is-linked`） | `components/SceneLink.tsx`、`SceneShell.tsx`、`Home.tsx` |
| S1 关键词刷新 | 12 行 → 18 行（新增 scraping api alternative / bot management / puppeteer 403 / curl_cffi ja3 / nodriver / cf_clearance 复用），`lastReviewed` 2026-12-12 | `seo/keywords.json` |
| S4 内链 | benchmarks→how、docs→benchmarks、security→docs 三处上下文深链 | `pages/{Benchmarks,Docs,Security}.tsx` |
| E2E 更新 | 3D 用例增加入场帧预算断言（≤90 帧后静默）；交互断言改重试式点击（hydration 容错）；FAQ 断言改 `toBeVisible` 等待过渡 | `tests/e2e/site.spec.ts` |

**验证矩阵（全部实际执行）**：lint ✓ · typecheck ✓ · build ✓（`SITE_ALLOW_PLACEHOLDER=1 NODE_ENV=production`，本机无真实 origin；占位模式 canonical/sitemap=localhost:3000，check-out OK，12 索引 + 2 noindex + OG 1200×630）· CSP 17 文件 18 hash ✓ · content 12/12 ✓ · tokens 38 文件 0 硬编码 ✓ · contrast 双主题（oklch 解析）✓ · SEO 18 行新鲜度 ✓ · bundle initial 239,079/256,000 B、three 243,420/266,240 B、CSS 7,597/25,600 B ✓ · verify:site 14 路由 axe 0、reduced-motion/WebGL 禁用均回落 static ✓ · Playwright **41/41** ✓ · LHCI 桌面 100/100/100/100（LCP 0.3s、CLS 0、TBT 0ms）、移动 100/100/100/100（LCP 1.2s、CLS 0、TBT 40ms）✓ · ui-shots 28 张双主题截图 failures=0 ✓（`plans/证据/site-v2/`）。

**环境注意**：本机全局 `NODE_ENV=development` 时必须 `NODE_ENV=production` 构建；`check-env` 要求显式 `SITE_ALLOW_PLACEHOLDER=1` 才允许本地占位构建；构建前需清掉 3100 端口的旧 `http.server` 残留。

**未执行项及原因**：正式域部署（D-1 凭证未授权）；真机 iOS/Android 手测（无设备）；GSC 接入与关键词效果复盘（正式域落地后）。

**S2 FAQ 扩充（2026-12-12 追加执行）**：每语言 5→7 条，新增"cf_clearance 能复用多久"（30 分钟窗口、cookie+UA+出口 IP 绑定、--prewarm 续期）与"Turnstile token 和 cf_clearance 有什么区别"（sitekey 上下文签发、单次提交 vs 站点级 cookie）；答案与 DICT/docs 既有事实同源，FAQPage JSON-LD 自动跟随。content 12/12、typecheck、lint、E2E 41/41 复验通过。

**本地压测（2026-12-12，仅本地测试桩，未触生产）**：`python -m http.server` 测试桩，混合 5 路由。5 并发 × 30s：35,960 请求全部 200、内容校验 100% 一致、0 连接错误，吞吐 ~1.2k req/s（延迟随队列线性增长为单线程桩特性）。20 并发 × 20s：23,215 连接因客户端 5s 超时被销毁（测试桩排队打满），成功请求内容零错误。生产为 GitHub Pages 静态 CDN，未做线上压测（按规则禁止把生产当压测环境）。

**部署与发布（2026-12-12）**：构建 `NEXT_PUBLIC_SITE_URL=https://lza6.github.io/CF-Bypass-Research`，推送 `main` 后经 `scripts/deploy-gh-pages.ps1` 部署 gh-pages；线上逐路由冒烟与截图见 `workflow_status.md` 部署记录；tag `v6.7.1` 与 release 附变更与验证数据。

**已知限制**：3D 观感仅在软渲染（SwiftShader）环境验证，真实 GPU 待真机；LHCI 单次运行出现过一次首页 LCP 5.5s 波动（复测两轮均 1.2s/100 分，判定为机器负载抖动，非回归）。
