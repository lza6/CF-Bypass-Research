# workflow_status

> 本文件是**批次轨迹账页**，记录滚动执行明细与证据指针。**状态裁决以 `计划书/CF-Bypass-Research-项目总状态与待办清单.md`（项目单一状态源）为准**；两者冲突时以该清单为准，并在 6.7.0 收口时把本文件登记进该清单索引。
> 最近更新：2026-12-11（公开站前端增强批次 + 四轨验收补齐）。本文件只记录事实、证据与阻塞，不记录私有推理。

## 当前批次：公开站前端增强（计划书/Web前端增强开发计划指南.md）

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

## 批次：公开站 Vibe-Coding 视觉升级（2026-12-12，计划书/站点Vibe-Coding升级计划指南.md）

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
- 补充实测：三处新内链真实点击均落到目标页（docs→benchmarks、en/security→en/docs、benchmarks→how-it-works）；首页 FAQ 渲染 7 条。
- 已知（并行批次）：工作树 `docs/facts.json` 的 `python_tests` 1313→1331（后端在途批次），站点 `site/data/benchmarks.ts` 仍 1313；HEAD 两者一致（CI 绿）。该后端批次提交时须同步 `tests.python` 基准值与 `docs/facts.json`，否则 `test:content` 红。

## 下一步

- 真机 iOS（含横屏刘海）/ Android 手测（safe-area 与触摸目标）。
- 用户回留在工作树的后端 6.7.0 批次收口后，把站点修复并入版本记录。
- F-12 到时按规则收紧 desktop LHCI 阈值。
