# CF Solver 公开站前端增强开发计划指南

> 审计对象：`site/`（Next.js 16 静态导出双语公开站），基线 `master@ff26a01` + 工作树未提交批次。
> 证据分级沿用项目约定：**已验证**（实际运行观察）/ **静态确认**（读代码确认）/ **合理推断** / **待验证**。
> 本文件是公开站前端**工程线**（响应式 / 性能 / UX / 测试链）的唯一计划源，F-01～F-11 已于 2026-12-11 全部落地并封版。**视觉美学方向**另见 `前端美学升级计划指南-反AI通用美学-v1.0.md`（2026-12-12 新建，接管 §5 设计系统的未来演进）。既有两份计划书——`CF-Bypass-Research-项目总状态与待办清单.md`（项目级状态与施工图）与 `下一步改进指南.md`（后端与运维，其 §11 明确"公开站属运营动作，不动代码"）——均不含站点前端增强专章，本文为新建，不取代它们。

---

## 1. Executive Summary

公开站当前已经是"绿线以上"的工程：桌面 Lighthouse 四项 100、移动 98/100/100/100，CSP、token、对比度、SEO 新鲜度、axe、CLS、reduced-motion、无 WebGL 降级全部有 CI 硬门禁。本次增强不换框架、不重写样式体系、不引入 PWA/webfont/图标库，工作集中在四件事：第一，修复本轮实测发现的一个真实缺陷——Tailwind v4 生成的 `.container` 工具类与站点自定义 `.container` 同名冲突，在 **809–1023px 视口把所有页面的内容列钉死在 768px**，并连带造成 901–1030px 英文版导航换行、sticky 头从 64px 撑到 81px（当前 Lighthouse 只测 1350 与 412 两个视口，恰好绕开该区间，所以门禁全绿而缺陷存在）；第二，把断点回归从"两个 360px 用例"扩展为参数化视口矩阵，堵住同类缺陷再次逃逸；第三，把设计 token 从颜色/阴影扩展到 spacing/radius/motion/字体，并守住亮暗双主题与对比度门禁；第四，把手测的 bundle 预算台账变成 CI 门禁。其余（触摸目标、themeColor 口径、safe-area、可访问名称、hover 媒体查询）为低风险小项，随分期收口。

---

## 2. 实测基线（2026-12-11）

### 2.1 工程事实

| 项 | 现状 | 出处 |
|---|---|---|
| 技术栈 | Next.js 16.4.5（App Router，`output:'export'`，`trailingSlash`）+ React 19.3.1 + Tailwind 4.3.4（仅 preflight，样式全部手写语义 CSS）+ motion 14.9.1（仅 `Reveal`）+ three 0.187 / R3F 9.8.2（2 个装饰场景） | `site/package.json`、`site/next.config.ts` |
| 路由 | 7 页 × 中英 = 14 静态路由（docs/benchmarks 等 6 页可索引 + styleguide 不索引）+ 构建期 OG 图 | `site/content/site.ts:114-145` |
| 断点 | `max-width: 900px`（导航折叠、hero/CTA/栅格单列）、`640px`（container 边距 28px、场景底栏静态化）、`480px`（hero/section 间距收缩） | `site/app/globals.css:63,270,290,297` |
| 容器 | `width: min(1120px, calc(100% - 40px))`，无显式 `max-width` | `site/app/globals.css:62` |
| Token | 15 个变量：12 个颜色 + `--shadow` + `--radius` + `--on-primary`，亮暗双套 | `site/app/globals.css:3-36` |
| 主题 | `data-theme` + 内联脚本防 FOUC + localStorage + 系统偏好回退 | `components/ThemeScript.tsx` |
| Viewport meta | `width=device-width, initial-scale=1`（Next 默认注入，产物已核） | `site/out/index.html` |
| 字体 | 系统栈（PingFang/YaHei/Segoe…），无 webfont 下载；正文 16px | `globals.css:48` |
| 图片 | 无内容图片；仅 `favicon.svg` + 构建期 `/og/{zh,en}.png`；`images.unoptimized: true`（静态导出下的正确选择） | `package.json`、`scripts/gen-og.mjs` |
| 3D 场景 | tier 分级 full/lite/static；`pointer:coarse`、reduced-motion、saveData、低内存/低核数一律 static；`dynamic ssr:false` + idle/IntersectionObserver 延迟挂载；`frameloop="demand"`；移动端不发 242KB three chunk | `components/SceneShell.tsx:39-70` |

### 2.2 门禁与实测分数

| 门禁 | 阈值 | 实测（2026-11-06/08 证据） |
|---|---|---|
| Lighthouse 桌面（1350×940） | perf≥0.9、a11y≥0.95、BP≥0.9、SEO=1、LCP≤2000ms、CLS≤0.05、TBT≤200ms，全部 error 级 | 100/100/100/100，LCP 0.3s，CLS 0，TBT 0ms |
| Lighthouse 移动（412×823，4× CPU 节流） | perf≥0.8（warn）、LCP≤2500、CLS≤0.1、TBT≤300（warn），a11y/BP/SEO error 级 | 98/100/100/100，LCP 1.1–1.2s，TBT 140–150ms |
| JS 预算（gzip -9） | initial ≤256,000 B；three chunk ≤266,240 B；CSS ≤25,600 B | 233,186 / 241,853 / 5,438 B（17 个初始文件） |
| E2E | 12 路由加载零运行时错误 + 10 个交互/无障碍用例 = 22 用例 | 全绿（`tests/e2e/site.spec.ts`） |
| axe | 每路由 0 违规（`verify:site`） | 0 |
| 对比度 | 8 个文本色 × 2 背景 ≥4.5、on-primary ≥4.5、focus 环 ≥3（双主题） | 通过（`scripts/check-contrast.mjs`） |
| token | 颜色硬编码=0（`components/`、`app/`，three/ 与 OG 图白名单除外） | 通过（`scripts/check-tokens.mjs`） |
| CSP | 每页 meta + `out/_headers`，禁 unsafe-inline/eval | 通过（`scripts/gen-csp.mjs`、`check-csp.mjs`） |
| 3D 帧率 | 60fps 目标 | 软渲染 10× 节流 60.2fps；20× 降到 21.8fps 后第二轮自动降级 static |
| CI | `site-ci.yml`：lint→typecheck→build→CSP→content/tokens/contrast/seo→verify:site→e2e→LHCI 双档→证据 artifact | 全链在跑 |

### 2.3 有效机制清单（保持不动）

静态导出 + RSC 默认零客户端负担；CJK 用系统字体栈（引入 CJK webfont 必然 +MB 级，不做）；动画只用 transform/opacity + `prefers-reduced-motion` 全量关闭；3D 有等价静态图 fallback 且 `aria-hidden`，数据在下方表格；E2E 已覆盖 reduced-motion 无 canvas、无 WebGL 降级、CLS<0.05、键盘焦点环、主题持久化、双语互跳、360px 场景按钮与汉堡菜单可点击；`SceneBoundary` 错误边界兜 WebGL 上下文丢失。

### 2.4 缺陷与差距总览

| 编号 | 优先级 | 问题 | 状态依据 |
|---|---|---|---|
| F-01 | P1 | `.container` 被 Tailwind v4 工具类覆盖，809–1023px 视口内容列被钉死 768px；901–1030px 英文导航换行、header 81px | **已验证**（见 §3.1） |
| F-02 | P1 | 视口回归只覆盖 360px×2 处，809–1023px 及 320/768/1024/1440 无断言 | 静态确认 |
| F-03 | P2 | 触摸目标不足 44px：桌面 nav 链接高 38px、页脚链接高 29px | **已验证**（实测尺寸） |
| F-04 | P2 | `themeColor`（#0f1419/#f6f8fa）与 CSS `--bg`（#06080d/#f4f7fb）口径不一致 | 静态确认 |
| F-05 | P2 | 无 `safe-area-inset` 处理；iPhone 横屏刘海遮挡 header/footer 内容 | 静态确认（无 env() 使用，grep 全空） |
| F-06 | P2 | `TableWrap` 有 `tabIndex=0` 但无可访问名称（WCAG 2.1 4.1.2 边角） | 静态确认 |
| F-07 | P2 | 位移动画 hover 未包 `@media (hover:hover)`，触摸端 tap 后短暂粘滞 | 合理推断（CSS hover 语义） |
| F-08 | P2 | bundle 预算为手测台账（2026-11-08），无 CI 门禁，回归靠人记得重测 | 静态确认 |
| F-09 | P3 | token 缺 spacing/radius 档位/motion/字体族；数值散落在语义类里 | 静态确认 |
| F-10 | P3 | 装饰场景容器无 `contain`，canvas 重绘对布局隔离不足 | 合理推断 |
| F-11 | P3 | 正文 `16px` 固定值，不随用户默认字号放大（浏览器 zoom 不受影响，仅偏好字号） | 静态确认 |

---

## 3. Responsive Strategy

### 3.1 F-01：容器塌缩缺陷（本轮实测，先修它）

**证据链（已验证）**：

1. `out/_next/static/chunks/03rizvh7jje_0.css` 中同时存在两套 `.container` 规则：Tailwind v4 工具类 `width:100%` + 响应式 `max-width: 40rem / 48rem / 64rem / 80rem / 96rem`，以及站点自定义 `width: min(1120px, 100% - 40px)`。对象名相同，`max-width` 与 `width` 互不覆盖，Tailwind 的 `max-width:48rem`（=768px）在 ≥768px 视口生效。
2. Chromium 实测：viewport 901 → `.site-header__inner` computed `max-width:768px`、实际宽 768px（应为 861px）；viewport 960 → 容器 768px（应为 920px）；viewport 1023 → 容器 768px（应为 983px）。
3. 次生症状：`.site-nav` 有 `flex-wrap:wrap`，英文导航 6 项一行需要约 792px，容器被压到 768px 后第 6 项（Changelog）换行，`.site-header__inner` 高度 64→81px；901–1030px 区间全部命中，1039px 起恢复 64px（此时容器需求仍容纳导航，说明纯因容器塌缩）。中文版导航短不换行，但页面内容列同样被压窄。
4. Lighthouse 为何没抓到：桌面 preset 视口 1350×940、移动 412×823，恰好都在缺陷区间（809–1023）之外。
5. 修复验证（临时注入覆盖规则后实测）：注入 `.container{max-width:1120px}`，901 时 en header 回到 64px、容器 861px；830/900/960/1023/1024/1280 容器分别为 790/860/920/983/984/1120，全部等于 `min(1120, vw-40)`，无回归。

**修法（1 行，收在范围内）**：`site/app/globals.css:62` 自定义规则改为 `width: min(1120px, calc(100% - 40px)); max-width: 1120px; margin-inline: auto;`。Tailwind 工具类规则在文件中先出现，自定义规则后出现，同特异性下后者胜出。不采用"改类名为 .site-container"——需要改 10+ 个使用点，收益相同，diff 大 20 倍。不采用"移除 Tailwind"——preflight 提供 reset，自维护 reset 的成本高于收益。

**验收**：新视口测试断言 901/960/1023 视口下容器宽 = `vw - 40`，en `/` header 高 = 64；320–808px 与 ≥1024px 区间容器宽不变。

### 3.2 断点体系（保持 900 / 640 / 480，不新增档位）

现状映射到目标设备档：

| 档位 | 视口 | 现行为 | 判断 |
|---|---|---|---|
| Mobile | 320–639 | hero/pipeline/metrics/footer 全单列，汉堡菜单，scene 底栏并入文档流，container 边距 14px | 实测 320/360/375/414 无横向溢出，合格 |
| Tablet 竖屏 | 640–900 | 汉堡菜单，单列，container 边距 20px | 实测 768/834 无溢出、header 64px，合格 |
| 缺陷带 | 809–1023 | 容器被钉 768px（F-01）；901+ 显示桌面导航 | 修复 F-01 后即为正常 Tablet 横屏 / 小笔记本 |
| Desktop | 1024–1279 | 桌面导航，hero 双列 | 修复后正常 |
| Large | ≥1280 | container 封顶 1120px，居中 | 保持。营销站正文行宽 ≤62ch 是排版优点，不为 1440+ 放宽 |

采用 **desktop-first（max-width 查询）并保持**：全站只有 3 个媒体查询、约 30 行；改造成 mobile-first 的 min-width 体系是纯重写，无行为收益。将来若新增"仅移动端"复杂组件（当前没有），再局部引入 min-width，不整体翻转。**F-01 修复后不需要动 900px 折叠断点**——之前的"折叠提至 960"方案基于"导航在 900–960 本来放不下"的错误假设，实测证伪（修复容器后 en 在 901px 一行放得下），撤销。

### 3.3 触摸目标（F-03）

全站已有的 44px 惯例：`icon-button` 44、`btn` min-height 44、场景按钮 44、汉堡 summary 44。缺口两处：

- `.site-nav a`（桌面导航）：padding `8px 10px` → 高 38px。改 `10px 12px`（高 42px + 链接间距 4px 形成 46px 有效间距），或 `11px 12px`（44px 整）。取后者。
- `.footer p a`：行内链接高 29px。改为 `padding-block: 7px`（高 43px），仅 ≤900px 生效（桌面页脚行高紧凑不受影响）。页脚是次要导航，42–44px 已超 WCAG 2.2 AA 的 24px 要求，无需强到 44。

移动菜单链接已 40px（`10px 12px` + 20px 行高），调 `12px` padding-block 到 44px。

### 3.4 手势、hover、键盘

- 手势：无 drag/swipe 交互（3D 场景只响应按钮，`pointer:coarse` 直接 static），无手势冲突面。
- hover：`card:hover`（-2px）、`btn:hover`（-1px）、`icon-button:hover`（变色）——位移动画在触摸端 tap 后会短暂粘住，把两条 transform hover 包进 `@media (hover: hover) and (pointer: fine)`（F-07）。颜色类 hover 不受影响，不动。
- 键盘：skip-link → `#main`、`:focus-visible` 全局 2px 环、桌面导航 `aria-current="page"`、汉堡为原生 `<details>`（Enter/Space 展开、Tab 进入、Esc 不关闭——原生行为，E2E 已测链接可点）、代码块 `pre` 可聚焦、场景按钮 `aria-pressed`。键盘路径无缺口。

### 3.5 刘海、动态视口单位、字体缩放

- **safe-area（F-05）**：全站无全屏元素、无 `100vh` 依赖（grep `dvh|svh|lvh|100vh` 全空），动态视口单位**不引入**。唯一真实可达场景是 iPhone 横屏刘海遮挡 sticky header / footer 边缘内容：`body { padding-inline: env(safe-area-inset-left) env(safe-area-inset-right); }` 一行，桌面与无刘海设备恒为 0。
- **字体缩放（F-11）**：正文改 `1rem`（等价 16px），使浏览器"默认字号"偏好生效；h1/h2/lede/metric 已用 `clamp(px, vw, px）` 平滑缩放，vw 部分不随字号偏好变化——对营销站标题可接受（浏览器 zoom 仍生效，WCAG 1.4.4 满足），不改成纯 rem 阶梯。
- **图片**：无内容图片，srcset/art direction 不适用；OG 图 1200×630 由 `gen-og.mjs` 构建期产出并冻结路径。

---

## 4. Performance Blueprint

### 4.1 目标与现状

Core Web Vitals 目标与实测对照：LCP 桌面 0.3s / 移动 1.1–1.2s（目标 <2.5s）；CLS 0（目标 <0.1）；TBT 桌面 0ms / 移动 140–150ms（目标 <100ms 对应 INP——注意 TBT 是 lab 代理，真实 INP 未测，站内交互仅有"场景按钮 → setState 文本更新"一条路径，量级 <4ms，判断为**合理推断达标**，不新增 INP 工具链）；动画 60fps 已有软渲染 10× 节流实测证据。结论：**性能处于"守住"而非"优化"阶段**。

### 4.2 已有机制（不动）

静态导出（无运行时服务端）；RSC 默认，客户端 bundle 只有 Header/ThemeToggle/Reveal/SceneShell/CodeBlock 五处 `'use client'`；three.js 走 `dynamic(ssr:false)` 且移动端 tier=static 根本不发 chunk；`frameloop="demand"` 静止不渲染；`dpr` 在 lite 档锁 1；延迟 arm 用 `requestIdleCallback(2000)` / `IntersectionObserver(rootMargin: 200px)`；动画只走 transform/opacity（无布局属性动画），已满足 GPU 合成要求。

### 4.3 F-08：bundle 预算进 CI

现状：`plans/证据/ui-v1/bundle.json` 是 2026-11-08 手测台账（initial 233,186 / three 241,853 / CSS 5,438 B，预算 256,000 / 266,240 / 25,600），无脚本复测——回归只能靠人记得重跑。做法：新增 `site/scripts/check-bundle.mjs`，复用台账的同一测法（遍历 `out/_next/static`，`zlib.gzipSync(level:9)`，源码含 `WebGLRenderer` 的 chunk 计为 3D 分块），超预算 exit 1，输出与 `bundle.json` 同形 JSON 追加到 CI artifact。接入 `site-ci.yml` 的 build 之后一步。判定依据：该检查替代"人工重测 + 对比台账"这个更贵的操作，且结果直接决定 CI 红绿，符合校验投入标准。

### 4.4 F-10：场景容器 contain

`.scene { contain: layout paint; }` 一行：canvas 高频重绘与页面布局双向隔离。风险为零（场景是独立装饰盒，尺寸由 CSS 定死）。

### 4.5 不做的事

- **不做 PWA/Service Worker**：纯静态站本身就是 HTML 直出，SW 唯一收益是离线重访，代价是缓存陈旧（内容站最贵的事故）+ CSP hash 重新设计；"graceful degradation"已由静态产物本身保证。
- **不预加载 three chunk**：`<link rel=prefetch>` 只会在桌面端提前吃 242KB，臂展逻辑已在 idle 期载入，无收益。
- **不引入字体子集化/webfont**：无 webfont，无需动。
- **不换 Tailwind 或删 Tailwind**：preflight 即全站 reset，gzip 后单项 CSS 仅 5.4KB。
- **LHCI 阈值收紧（F-12，仅记时机）**：桌面当前全 100，连续 10 次 CI 稳定后可将 perf minScore 0.9→0.95、LCP 2000→1800ms；移动档维持 warn 现状（runner 负载波动大，收紧会引入 flaky）。

---

## 5. Design System Specification

### 5.1 Token 现状

颜色 15 变量双主题（`bg/surface/surface-2/line/ink/muted/primary/secondary/success/warning/danger/info/on-primary` + `shadow` + `radius`），由 `check-tokens.mjs`（禁硬编码色，`three/` 与 OG 图白名单）与 `check-contrast.mjs`（8 文本色 × bg/surface ≥4.5、on-primary ≥4.5、focus ≥3）双重把守。**这套颜色体系与门禁是本项目的核心资产，不做任何改动。**

### 5.2 F-04：themeColor 口径对齐

`app/(zh)/layout.tsx` 与 `app/(en)/en/layout.tsx` 的 `viewport.themeColor` 为 `#0f1419 / #f6f8fa`，与 `--bg`（`#06080d / #f4f7fb`）不一致，浏览器 UI 栏与页面底色在滚动边缘有可见色差。对齐为 `--bg` 两值，2 文件各 1 行。

### 5.3 F-09：token 扩展（只加定义与使用，不迁移存量）

| 类别 | 新增 token | 值 | 依据 |
|---|---|---|---|
| 间距 | `--space-1..-8` | 4 / 8 / 12 / 16 / 22 / 28 / 40 / 56 px | 现有 CSS 高频值归纳（`pipeline__node` 8/12、`card` 22、`section` 56 等） |
| 圆角 | `--radius-sm / -md / -lg` | 8 / 12 / 16 px | 现有 8/10/12/14/16/999 用法中前三档占 90%；999 保留裸值（pill 专用） |
| 动效 | `--dur-fast / -base / -slow`；`--ease-out` | 140ms / 180ms / 400ms；`cubic-bezier(.22,1,.36,1)` | 与现有 transition 值逐一对应；ease 曲线与 `Reveal` 的 motion 参数一致 |
| 字体 | `--font-sans / --font-mono` | 现有 body 与 `pre` 的字族栈 | `globals.css:48,235` 提取 |

规则：**新组件与新增声明必须用 token；存量 315 行 CSS 不迁移**（一次性替换 100+ 处数值属于为抽象而抽象，diff 大、回归面广、零行为收益）。`--radius` 保留为 `--radius-lg` 的别名避免断崖改动。不为 token 增加新 lint——颜色已有门禁，spacing 规则误报率高，judgment 交给 code review。

### 5.4 色板策略与阴影

新增颜色只允许走"先加 `:root` 双主题 token → 过 `check-tokens` → 过 `check-contrast`"三步；语义色（success/warning/danger/info）只用于状态徽章与提示条，禁止用于大面积背景。阴影保持单档 `--shadow`（页面只有 card 与移动菜单浮层两层级，Elevation 阶梯是没人用的抽象）。

### 5.5 图标与插画

不引图标库、不用 webfont 图标。现有做法是字形（☰ ☾ ☀）+ 字母（GH / 中 / EN）+ 内联 SVG（场景 fallback、BarChart）。规则：新图标一律内联 SVG，`width/height` 18–20px，`stroke="currentColor"` stroke-width 2，`aria-hidden="true"` 或配可见文本；数据图形（BarChart）保持 `role="img"` + `<title>` + figcaption。

### 5.6 组件级一致性

`components/ui.tsx` 六个基础件（Container/Section/Card/Badge/ButtonLink/Notice/Metric/TableWrap）为唯一入口，页面组件（`pages/*`）只组合不新造样式类；`three/` 的颜色是渲染材质参数，不在 token 管辖内（`check-tokens` 白名单已如此设定，保持）。F-06：`TableWrap` 增加 `aria-label` prop（调用方传 locale 文案）+ `role="region"`，堵上"可滚动区域无名称"的可访问缺口。

---

## 6. UX/UI Pattern Library Plan

### 6.1 层级与可扫描性（保持）

`.section__head` max 760px、lede 62ch、metric 数字 `tabular-nums`、badge 语义色——现有层级手段足够。新内容遵守：每节一个 h2、正文不超过 62ch、数字类一律 `tabular-nums`。

### 6.2 反馈与加载态

站内无异步数据请求（构建期静态），无 skeleton/loading 需求，不为不存在的场景造组件。已有反馈面：场景按钮 `aria-pressed` + 面板 `aria-live="polite"`；复制按钮 `aria-live` 且 1600ms 自复位；3D arm 前的静态图即等价骨架屏。`SceneBoundary` 兜 WebGL 崩溃 → 回落静态图（E2E 已覆盖无 WebGL 路径）。

### 6.3 导航模式

单层信息架构：首页 + 5 内容页 + styleguide（不导航）。桌面 6 项 + 语言/主题/GitHub 三个 44px 动作；≤900 收进原生 `<details>` 汉堡。**不做面包屑**（层级只有一层）、**不做底部导航**（内容站无高频任务）。wayfinding 已由 `aria-current` + 页内 h1 唯一性（verify:site 断言）覆盖。

### 6.4 可访问性（WCAG 2.1 AA 对照）

已通过：1.4.3 对比度（门禁）、1.4.4 缩放（zoom 可用）、2.1.1 键盘（全路径可达，含 details）、2.4.1 跳过链接、2.4.7 焦点可见、3.1.2 语言标记（zh-CN/en + 切换链接 lang 属性）、4.1.2 名称/角色（个别例外见下）、axe 每路由 0 违规。

待修：F-06（TableWrap 名称）；F-05（safe-area 属 1.4.10 重排的边角延伸）；F-03 触摸目标为 WCAG **2.2** AA（24px 下限）与项目自定 44px 惯例的对齐，非 2.1 违规，如实标注。

### 6.5 表单

站内无表单输入（无 input/textarea/select）。唯一"类输入"是复制按钮与各类切换按钮，全部 `type="button"`，不存在输入校验/错误消息面。将来若加表单（如订阅），按项目规范补齐 label、inline error、`autocomplete`，不在本次范围。

### 6.6 动效规范

| 场景 | 时长/曲线 | 现状 |
|---|---|---|
| hover 位移动画 | 140ms ease | 保留，加 `@media (hover:hover)`（F-07） |
| header 背景过渡 | 180ms ease | 保留 |
| FAQ 展开、Reveal 进场 | 220ms / 400ms ease-out | 保留（`Reveal` 已按 `useReducedMotion` 短路） |
| 全站 reduced-motion | 动画/过渡降至 0.01ms、平滑滚动关闭 | 已实现且 E2E 断言 |

### 6.7 空状态与错误

无运行时数据 → 无空态/错误态矩阵。唯一降级面是 3D：WebGL 不可用/低端设备/触屏/reduced-motion → 静态 SVG + 说明 caption + 下方等价表格数据。`data-scene` 属性暴露 tier 供测试断言。

---

## 7. Technical Architecture

### 7.1 栈决策（不迁移）

Next 16 静态导出与"双语 + 强 SEO 门禁 + 14 路由 + 零服务端"完全契合，且全部门禁（CSP/OG 冻结/artifact 断言）围绕它建成。迁 Astro/纯 Vite 的收益是初始 JS 233KB→约一半，代价是重写 7 页 × 双语 + verify 链，而 233KB 已在预算内且 LCP 0.3s——收益不抵重写风险。**结论：维持现状，不换栈。**

### 7.2 CSS 策略

手写语义 CSS + CSS 变量 token，Tailwind 仅作 preflight（reset）。不迁 CSS Modules（当前全站样式共用一套 token 与语义类，模块化会在 14 路由里重复注入）；不引入 CSS-in-JS（RSC 静态导出下纯属反向）。F-01 修复后新增一条工程规则：**任何新类名前查 `out/_next/static/chunks/*.css` 是否与 Tailwind 工具类同名**（`.container` 已是实例教训）。

### 7.3 目录与组件边界（保持）

`app/` 路由壳 + `components/pages/*` 页面组合 + `components/ui.tsx` 基础件 + `components/three/*` 场景 + `content/site.ts` 双语字典（DICT/PAGES/NAV_KEYS 单源）+ `data/benchmarks.ts` 数据 + `lib/` 工具。不新增 feature 目录、不提前拆包——当前 7 页规模远未到需要分层抽象的阈值。

### 7.4 测试策略（F-02 核心）

新增 `site/tests/e2e/viewport.spec.ts`（不改现有 22 用例）：

- 参数化视口 `[320, 360, 414, 768, 834, 901, 960, 1023, 1024, 1280, 1440]` × 页面 `['/', '/benchmarks/', '/en/']`，断言：`document.documentElement.scrollWidth === innerWidth`（零横向溢出）；`.site-header__inner` 宽 = `min(1120, vw-40)`（把 F-01 钉死为回归用例）；header 高 = 64（en 901/960 显式覆盖，堵住导航换行）。
- ≤900 视口：`.site-nav` 不可见、汉堡 summary 尺寸 ≥44×44 且链接可点（吸收现有两个 360px 用例的意图，原用例保留不动）。
- 触摸目标：桌面 nav 链接高 ≥42、移动菜单链接高 ≥44（F-03 落地后生效）。
- 运行成本：约 33 次 `goto`（本地静态服务器，单 worker），估算 +40–60s，可接受；不并入每视口全量 22 用例（会 ×11 倍）。

既有测试不动：22 用例、verify:site、LHCI 双档、content/tokens/contrast/seo 四个脚本。CI 仅在 `site-ci.yml` build 后插入 `node scripts/check-bundle.mjs`（F-08）。

### 7.5 主题实现（保持）

`data-theme` + 内联脚本 + localStorage + `color-scheme` + 双 themeColor。E2E 已断言切换后 `aria-pressed` 同步与持久化。不回退 Next built-in theme（防 FOUC 的 inline script 是当前最优解）。

---

## 8. Phased Rollout Plan

**Phase 1 — 缺陷修复 + 回归网（P1，本轮）**

1. 先写 `viewport.spec.ts` 中 F-01 的对应用例（901/960/1023 容器宽 + en header 高），确认在当前代码上**红**（预期 768px 容器、81px header）。
2. 修 F-01（globals.css 1 行）→ 用例转绿。
3. 跑既有 22 用例 + verify:site + LHCI 双档确认零回归。

**Phase 2 — 小项收口（P2，随日常批次）**

F-03 触摸目标（3 处 CSS）→ F-04 themeColor（2 行）→ F-05 safe-area（1 行）→ F-06 TableWrap 名称（组件 + 2 调用点）→ F-07 hover 媒体查询（2 处包裹）→ F-08 check-bundle + CI 挂载。全部完成后 `viewport.spec.ts` 的触摸断言启用（若随 Phase 1 一起写，先 skip 再开）。

**Phase 3 — 优化与收紧（P3，择机）**

F-09 token 扩展（新代码强制使用）；F-10 contain；F-11 正文 rem；F-12 LHCI 收紧（按"连续 10 次 CI 稳定"规则执行）。

**不做**（防止范围膨胀）：PWA/SW、面包屑、底部导航、图标库、webfont、CSS 方案迁移、框架迁移、Tailwind 移除。

每项完成即跑对应验收命令（见 §9），不攒大批次。

---

## 9. Quality Checklist

**每批次必跑（最小集）**

```bash
cd site
npm run lint && npm run typecheck
npm run test:tokens && npm run test:contrast   # 动 CSS/token 时
npm run build                                   # 动组件/样式后
npm run verify:out && npm run verify:site       # 动页面结构后
npx playwright test tests/e2e/viewport.spec.ts  # 动断点/布局时（先起 3100 静态服务器）
```

**发版前全量**

```bash
cd site
npm ci && npm run lint && npm run typecheck && npm run build
npm run csp && npm run verify:csp
npm run test:content && npm run test:tokens && npm run test:contrast && npm run test:seo
npm run verify:out && npm run verify:site && npm run test:e2e
node scripts/check-bundle.mjs                  # F-08 落地后
npm run lighthouse && npm run lighthouse:mobile
```

**人工矩阵（发版抽检）**

- 视口：320 / 360 / 414 / 768（iPad 竖）/ 820 / 901（F-01 回归点）/ 1024 / 1280 / 1440。
- 真机：iOS Safari（含横屏刘海）、Android Chrome；深/浅主题各一遍；系统字体调大 200% 一遍。
- 键盘：Tab 全路径（skip-link → header → hero → 场景按钮 → 内容 → footer），Enter 打开汉堡与 FAQ。
- 降级：DevTools 禁 WebGL、模拟 reduced-motion、Slow 4G——场景均回落静态图且控制按钮可用。

**常见坑（集成时）**

- Tailwind v4 工具类与自定义类同名静默冲突（F-01 根因）：新类名先查产物 CSS。
- sticky header + 锚点：新增锚点跳转时给目标加 `scroll-margin-top: 64px`（当前站内无锚点使用，Section id 仅作语义）。
- E2E 里 `<details>` 用 `page.locator('details.mobile-menu').evaluate(d => d.open = false)` 复位，别点 summary 两次（第二次会重新打开）。
- LHCI 本地要求 3100 端口静态服务已就绪，端口被上一轮占用时 `lhci autorun` 会连到旧产物——先 `curl` 验 200 再跑。
- 静态导出 `basePath` 只影响资源前缀，不影响断点——预览与 CI 无差异。

---

## 10. 验证记录（本文件自身）

- 基线数字全部来自仓库实测/产物：`lighthouserc*.json`（阈值）、`plans/证据/ui-v1/{lighthouse-summary,bundle,3d-fps}.json`（分数/体积/帧率，2026-11-06/08 口径）、`evidence/ui-acceptance.json`（Python 运维页 70/70，与本文无关仅作区分）。
- F-01 证据：`out/_next/static/chunks/03rizvh7jje_0.css` 双 `.container` 规则抽取；Chromium 实测 901/960/1023 容器 768px、en header 81px；注入 `max-width:1120px` 后全区间恢复（830–1280 六个宽度复测）。
- 触摸目标尺寸、断点行为、溢出检查：Playwright 于 11 个视口 × 3 页面实测（320–1440，`overflowX` 全 0）。
- 临时探测脚本与产物已清理，未入库；复跑方法见 §9 命令与本节出处文件。

---

## 11. 执行记录（2026-12-11，全部分期落地）

F-01 至 F-11 已实施并全链验证，F-12 按既定规则待时机。证据：`evidence/site-frontend-2026-12-11.json`。

**F-01 落地结果（已验证）**：`globals.css` 自定义 `.container` 补 `max-width: 1120px` 后，901/960/1023px 容器宽恢复为 `vw−40`（861/920/983px），900px 以上英文导航单行、header 恒 64px。回归由新用例钉死：修复前一跑 5 红（834/901/960/1023 容器 + 触摸 38px），修复后全绿。

**验证矩阵（实际执行）**：lint ✓ · typecheck ✓ · build ✓（12 可索引 + 2 noindex + 404，OG 冻结）· CSP 17 文件 20 hash ✓ · content 12/12 ✓ · tokens 34 文件 0 硬编码色 ✓ · contrast 双主题 ✓ · SEO 12 行 35 天 ✓ · bundle initial 235,546/256,000 B、three 241,853/266,240 B、css 5,674/25,600 B ✓ · verify:site 14 路由 axe 0 ✓ · Playwright **34/34**（22 既有 + 12 新视口矩阵）✓ · Lighthouse 桌面 100/100/100/100（LCP 0.3s、CLS 0、TBT 0）✓ · 移动 96–100/a11y 100（LCP 1.1–1.2s、TBT 60–230ms）✓。

**环境注意（构建必读）**：本机存在全局 `NODE_ENV=development`，`next build` 会在 `/_global-error` 预渲染处崩溃（`useContext` null，digest 3048788998，与仓库代码无关——HEAD 基线同样复现）。构建必须 `NODE_ENV=production`；CI 与新终端无此变量不受影响。

**未执行项及原因**：生产部署（无 Cloudflare Pages 凭证/域名，D-1 待授权，本地已按 staging 标准全链通过）；tag/release（版本归用户进行中的 6.7.0 批次，CHANGELOG 未动以避免裹挟）；真机 iOS/Android 手测（无设备，safe-area 仅静态确认）。

**独立审查轮（reviewer，有罪推定）与本轮修正**：首轮推送后独立审查判定无阻塞项、3 项 Required 全部成立并已修复——① F-05 原实现是空操作（`env()` 仅在 `viewport-fit=cover` 下非零），现补 `viewportFit:'cover'`（双 layout）+ `skip-link` 左侧 `max(8px, env())`，并以 CDP `Emulation.setSafeAreaInsetsOverride` 注入 47px 刘海做自动断言（body padding 47px、零溢出），适配从"声明"变为"可验证生效"；② 视口矩阵期望值改用 `documentElement.clientWidth` 口径并量 `.site-header`，同时修掉 ≤360px 经典滚动条下 320px 的 2px header 溢出（收窄 actions gap、隐藏品牌文字、brand 补 `aria-label`）；③ `site-verify.json` 恢复父版本（其内容生成于含用户 6.7.0 批次的工作树，与提交树不符，不冒充证据）。审查 Suggestion 一并处理：17 个新 token 全部投入实际引用（`--ease-out` 无引用已删、`--radius` 改为 `--radius-lg` 别名），nav 触摸断言提升到 44px，bundle 脚本注明口径。第二轮后 E2E **35/35**（含 safe-area 用例）、LHCI 双档、全部门禁再次全绿。

