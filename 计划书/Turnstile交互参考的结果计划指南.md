# Turnstile 交互式点击 · 参考对标与差距审计（Phase A）

> 审计状态（2026-12-16）：逐点证据与缺口见 [计划文档审计-20261216](计划文档审计-20261216.md)。当前未满足归档删除门，原件保留。

> 主项目：`C:\Users\Administrator.DESKTOP-EGNE9ND\Desktop\CF-Bypass-Research`（`master` @ `b09038c`（会话开始时为 `70a8f68`；期间用户提交了「站点收口」commit，工作树另有一批未提交后端改动））
> 参考仓库：`D:\参考项目\04-网络安全与渗透\验证码与反爬对抗\0x204__Cloudflare-Turnstile-Solver-Extension`
> 阶段：**ANALYSIS_ONLY** ｜ 日期：2026-12-12 ｜ 版本：v1.0
> 本文件是本次分析的唯一状态源。九部分全文 + 附录都在本文件；源码零改动。

---

## 0. 一页速览

- 参考仓库是 0x204 的 **Chrome MV3 扩展**（v2.2.0，MIT）：监听 Turnstile iframe 的 `postMessage`，用 `chrome.debugger`（CDP）在**任意第三方页面**里定位 widget、滚动、映射 checkbox 坐标、拟人轨迹点击、按下前复验、按配额重试。
- 主项目 **没有这一步**：`want=turnstile` 走「目标 origin 下渲染官方 widget → 轮询 token」（`solver/service.py:1373,1457-1476`），全仓 `grep` 无任何 `click/mouse/dispatchMouseEvent`（DIRECT）。
- 本次 Phase A 做了一个**零真实站流量**的最小实验：官方强制交互测试 key `3x00000000000000000000FF` + 本地存根页 + camoufox headless。**结果：现实现 8s 内拿不到 token（会一直空转到 deadline）；在 checkbox 位置点一次，11.5s 立刻拿到 token**（截图证实 checkbox 可见）。自动通过型 key `1x…AA` 在点击前已出 token，点击不破坏。
- 该实验同时证明：在 camoufox 下 **widget 的 iframe 不出现在 `page.frames` 里**（closed shadow / 不可枚举），所以参考仓库那套「帧树搜索 + 坐标投影」无法移植；能移植的是**点击节奏策略**（2 次上限、点击后 settle、miss 退避、5s 消失即放弃）与**点击前复验**。
- 结论：P0 无；P1 一条（交互式点击，L2）；P2 一条（假 widget 离线 e2e，L1）；P3 两条（文档勘误、负结果记录）。**停在审批门，未动任何源码。**

---

## Task Contract

| 项 | 值 |
|---|---|
| 原始目标 | 对参考仓库做全量只读识别，与主项目对标，输出九部分 Phase A 报告与可渐进实施的路线图 |
| 参考仓库 URL | 未提供；使用本地目录（无 `.git`，见下） |
| 分支 / Commit | **无法记录**：本地副本不含 `.git`（`find . -name .git` 无输出，DIRECT） |
| 克隆目录 | 无需克隆；直接只读引用本地目录 |
| 当前阶段 | ANALYSIS_ONLY |
| 当前授权 | 读取/分析主项目与参考仓库；运行非破坏性验证（已执行 2 次本地浏览器探针）；只写本状态文件 |
| 成功标准 | 九部分全文落盘；每项关键判断带 file:line 或运行证据；结论可独立复现；源码/配置/依赖零改动 |
| 停止条件 | 输出报告后停在实施审批门；不做未批准的实现 |
| 动态状态文件名 | `计划书/Turnstile交互参考的结果计划指南.md` |
| 已避让的其他分析指南 | 同项目 `计划书/` 下 7 份计划文档（见「State File Naming」），全部只读，未覆盖未合并 |

---

## State File Naming

- 领域关键词：**Turnstile 交互**（取自参考仓库的功能本体：交互式 widget 的点击，而非笼统的"验证码"）。
- 本任务状态文件：`计划书/Turnstile交互参考的结果计划指南.md`。
- 落位说明：规则原文建议放主项目根目录；本项目约定所有计划指南在 `计划书/`（`计划书/计划文档审计-20261211.md` 为索引），仓库卫生门禁也只认这条路径，故落 `计划书/` 并在此记录。根目录不存在同名文件，无冲突。
- 全仓 `find -name "*参考的结果计划指南*"` 无命中（创建前，DIRECT）——本文件是首份，无覆盖、无追加其他任务状态。
- 已存在但只读避让的同类文档：`计划书/CF-Bypass-Research-项目总状态与待办清单.md`（项目单一状态源）、`计划书/下一步改进指南.md`、`plans/archive/plans-20261215/Web前端增强开发计划指南.md`、`plans/archive/plans-20261215/前端美学升级计划指南-反AI通用美学-v1.0.md`、`plans/archive/plans-20261215/品牌落地页设计计划指南.md`、`计划书/站点四类验收差距审计与执行编排.md`、`计划书/计划文档审计-20261211.md`。

---

## Task Graph

| ID | Agent/Owner | Goal | Dependencies | Deliverable | Validation | Status |
|---|---|---|---|---|---|---|
| A0 | 协调者 | 工作区/规则/状态文件命名检查 | - | 命名决策 + 避让清单 | `find`/`ls` 输出 | DONE |
| A1 | 协调者 | 读 AGENTS.md / README / 规格 / 状态源 / 未提交 diff | A0 | 主项目约束摘要 | 文件读取 | DONE |
| A2 | 协调者 | 主项目自动识别（栈/入口/测试/契约） | A1 | 现状总结（第 2 部分） | 代码与实跑证据 | DONE |
| A3 | 协调者 | 参考仓库全量盘点（21 文件/1573 行源码/2005 行测试） | A0 | 模块清单（附录 B） | `wc -l`/逐文件阅读 | DONE |
| A4 | 协调者 | 模块评分与筛选 | A3 | 评分表 + 分类 | 六维评分 | DONE |
| A5 | 协调者 | 主项目现状评估（重点：turnstile 路径） | A2 | 第 2 部分 | file:line | DONE |
| A6 | 协调者 | 差距 + 迁移分级 | A4+A5 | 第 4、5 部分 | 交叉验证 | DONE |
| A7 | 协调者 | 最小实验（官方测试 key，零真实站流量） | A5 | 3 次探针运行记录 | 实跑输出 + 截图 | DONE |
| A8 | 协调者 | 九部分报告 + 路线图 + 审批门 | A6+A7 | 本文件 | 自检清单 | DONE |
| B0 | 用户 | 批准实施范围 | A8 | 书面批准（2026-12-13 全阶段授权） | - | DONE |

---

# Phase A 报告

## 1. 项目识别结果

### 1.1 主项目识别

| 项 | 结论 | 依据 | 置信度 |
|---|---|---|---|
| 项目类型 | 自托管的「Cloudflare 凭证获取与回放」HTTP 服务（Python） + Go 回放客户端 + Next.js 公开站 + 研究台 | `docs/项目规格.md:12-31`；`README.md:1` | DIRECT |
| 路径确认 | `C:\...\Desktop\CF-Bypass-Research`，git 根即该目录 | `git rev-parse`/`git status` | DIRECT |
| 分支/HEAD | `master` @ `b09038c`（会话开始 `70a8f68`；期间新增提交）。工作树持续变动：会话开始仅站点/证据/计划书改动，结束前出现未提交后端批次（`solver/service.py` 等） | `git status --short` ×2 | DIRECT |
| 语言/框架 | Python 3.12+（`solver/`、`scripts/`），Go（`gocfsolve/`），TypeScript（`site/`，Next.js） | 文件树与依赖声明 | DIRECT |
| 入口 | `solver/service.py`（HTTP 服务）、`run.py`（运维 CLI）、`gocfsolve/`（客户端） | 规格 §2 | DIRECT |
| 测试规模 | **1313 collected**（本次实跑 `--collect-only`，191.31s）；53 个测试文件 | 本次运行输出 | DIRECT |
| 规模 | `solver/ + gocfsolve/ + scripts/` 的 Python 共 **20,395 行**；`service.py` 3,327 行（规格 L7 自认） | `wc -l`；`docs/项目规格.md:231` | DIRECT |
| 产品定位 | 明确「不是通用反爬平台、不是浏览器插件产品」；只有只读单页控制台 | `docs/项目规格.md:12-31` | DIRECT |

### 1.2 参考仓库基本信息

| 项 | 值 | 依据 | 置信度 |
|---|---|---|---|
| 名称/作者 | Cloudflare Turnstile Solver（Chrome 扩展），0x204 | `extension/manifest.json`；`LICENSE` | DIRECT |
| 版本 / 门槛 | manifest `2.2.0`；Chrome ≥ 128；Node ≥ 22.13（测试侧） | `extension/manifest.json:3-4`；`package.json:6` | DIRECT |
| 许可证 | **MIT**（可改写复用，需保留版权声明；本报告只迁设计，不复用代码） | `LICENSE` | DIRECT |
| 仓库类型 | **单项目**，非 monorepo/workspace（无 `workspaces`、无多包目录） | `package.json`；目录树 | DIRECT |
| 分支/Commit | 无 `.git` 目录，不可得 | `find` 无输出 | DIRECT（不存在） |
| 规模 | `extension/` 21 个文件（19 个 `.js` + `manifest.json` + **空** `icons/`）；源码 **1,573 行**；测试 **2,005 行**（15 个单测文件 + `support.js` + 2 个 e2e） | `wc -l` | DIRECT |
| CI | 两个 job：`check`（npm ci → lint + format:check + 单测）、`e2e`（playwright install chromium → `test:e2e`） | `.github/workflows/ci.yml` | DIRECT |
| 完整性瑕疵 | `manifest.json` 引用 `icons/logo.png`，但 `extension/icons/` 为空 → 本地副本加载时图标缺失；上游是否本就缺 **UNVERIFIED** | `ls extension/icons` | DIRECT（副本事实） |

### 1.3 参考仓库类型与结构

浏览扩展（MV3，service worker 型），无构建步骤、无打包器：

```
extension/
  manifest.json                 声明 debugger+storage 权限、两组 content script
  shared.js                     Turnstile 消息协议（origin 白名单、事件枚举、widgetId 校验）
  content/relay.js              postMessage → service worker 的中继（含 bfcache 重放）
  content/screen-coords.js      MAIN world 修补 MouseEvent.screenX/Y（跨域帧自定义坐标）
  background/index.js           入口：路由 chrome 事件、tab 表、配额、拒绝表
  background/tab.js             每 tab 一个 worker：串行队列 + 调试器生命周期 + 作业轮询
  background/job.js             单 widget 的重试/超时策略（纯状态机）
  background/budget.js          每 tab 点击配额（10 次 / 10 分钟，storage.session）
  background/declined.js        用户点「取消调试」的 tab 记忆
  background/solver.js          一次尝试：定位 → 滚动 → 规划 → 点击
  background/connection.js      CDP 会话树（含 OOPIF auto-attach、帧变更监视）
  background/cdp.js             CDP 封装：5s 命令超时、错误分类、可恢复判定
  background/locator.js         按 iframe id 约定在帧树里找 widget 帧
  background/targeting.js       选点 + 逐层投影到顶层坐标 + 命中测试 + 按下前复验
  background/mouse.js           贝塞尔轨迹 + 人类延迟 + 按下/抬起
  background/geometry.js/random.js/timing.js/log.js/protocol.js  工具层
test/                           15 个单测（fake chrome API）+ e2e（真扩展 + 假 challenge origin）
```

排除目录：无 `node_modules`、无构建产物；`icons/` 空目录仅记录，不深读。

### 1.4 候选模块评分与最终选择

评分 0–5：业务相似度 / 架构参考价值 / 工程成熟度 / 可迁移性 / 产品扩展价值 / 阶段匹配度。

| 模块 | 路径 | 六维 | 分类 | 选择理由 |
|---|---|---|---|---|
| 点击策略状态机 | `background/job.js` | 4/5/5/4/1/4 | **高价值** | 唯一与「拿 token 的时序」直接相关且可脱离扩展语义的模块 |
| 点击管线（定位→复验→点击） | `solver.js`,`targeting.js`,`mouse.js`,`locator.js`,`geometry.js` | 4/5/5/2/2/4 | **局部高价值** | 借「顺序」与「按下前复验」，几何/投影在本项目无落点（实验 3） |
| 验证方法（假 challenge origin e2e） | `test/e2e/pages.js`,`solver.test.js` | 3/4/5/4/0/4 | **高价值（方法）** | 与本项目 `route.fulfill` 存根同构，可直接补一条点击断言 |
| 每 tab 配额 / 拒绝表 | `budget.js`,`declined.js` | 2/3/5/1/0/2 | 不建议 | 多标签页终端语义；请求级服务无对应物 |
| 屏幕坐标修补 | `content/screen-coords.js` | 1/2/5/0/0/1 | 不建议 | 扩展只能伪造坐标；本项目走真实输入管线 |
| CDP 会话/错误分类 | `cdp.js`,`connection.js` | 3/4/5/2/0/3 | 局部参考 | 本项目已有 `ErrorCode`/`stage` 体系，不引入第二套 |
| 消息协议/中继 | `shared.js`,`relay.js` | 2/3/5/1/1/2 | 排除 | 仅事件词表（BEGIN/terminal）偶有参考价值 |
| MV3 工程配置/CI | manifest、eslint、prettier、ci | 2/3/5/1/0/2 | 仅记录 | 产品形态不同 |

**看似不相关但保留为扩展参考**：无新增。`budget.js` 的「滑动窗口 + `storage.session`」思路与本项目 `solver/ratelimit.py` 的令牌桶（CLI 默认 `1/30`，进程内）功能重叠，迁过来只会多出一套计数语义，明确排除。

---

## 2. 主项目现状总结

### 2.1 当前架构特点

- **四后端有序链**：cfsolve（纯协议）→ pydoll（Chromium CDP）→ Camoufox（默认，Firefox）→ FlareSolverr；`route=auto` 探测后决策（`docs/项目规格.md:47-67`）。
- **请求级求解**：一次 `/solve` 起一个 context、导航、等产物、关闭；浏览器只活在单 worker 线程（规格 §2）。缓存键 = 域 + 出口 + want；一次性 token 永不缓存（`solver/service.py:1320-1352`）。
- **Turnstile 路径**（本题焦点）：`_do_solve` 用 `route.fulfill` 把目标文档换成本地存根页（token 绑 origin），存根页 `api.js?render=explicit` + 主动 `turnstile.render()`，token 落 `window.__cf_token`，`_collect_token` 每 `POLL_INTERVAL` 轮询直到 deadline（`solver/service.py:1373,1443-1476`；模板见 `solver/challenges.py:91-158`）。
- **治理面**：入口 SSRF 守卫、按域令牌桶、inflight 准入、`/health /stats /metrics /logs`、YesCaptcha 兼容层、MCP 适配器（规格 §3）。

### 2.2 当前优点（与本题相关）

1. **存根页方案本身是对的**：token 绑 origin 的坑已被记录并修复（`docs/challenges/turnstile.md:14-24`）。
2. **可测性**：`tests/test_challenges.py` 用假页面/假浏览器把 token 路径打成离线用例（:100-147），点击逻辑可以沿用同一夹具测。
3. **错误语义分明**：`SolveError(ErrorCode.UNSOLVED, stage="wait")`，不把"没点"伪装成成功。
4. **接口契约有门禁**：`docs/openapi.json` 与路由双向校验（规格 §3），任何新增字段都会被门禁发现——因此本路线图刻意不改契约。

### 2.3 当前主要问题（本题范围）

| # | 问题 | 证据 | 类型 |
|---|---|---|---|
| M-1 | **交互式 Turnstile widget 无点击**：存根页里 checkbox 出现后没人点，token 永不出现，空转整个 budget 后报 `unsolved` | `solver/service.py:1457-1476` 只读不点；全 `solver/` 无 `click/mouse/dispatchMouseEvent`（rg 0 命中）；实验 1 实测 8s 空转，点一次 11.5s 出 token | DIRECT |
| M-2 | `docs/challenges/turnstile.md` 自相矛盾：开头写"已在 v2.2 实现 Turnstile token 求解"（:3），实测表里又写"只有 `cf_clearance` 求解，**无** Turnstile 路径"（:27） | 同文件两处 | DIRECT |
| M-3 | "Turnstile 测试 key 冒烟"一直无证据（状态源 2026-11-30 记为待补） | `计划书/CF-Bypass-Research-项目总状态与待办清单.md:130` | 本次已补（实验 1/2） |
| M-4 | 工作树未提交批次 2026-11-30 记录 5 红（`_family_pids` 正则等） | 状态源 `:16`、§3.1 | 文档声称；**当前未复跑，UNVERIFIED** |

### 2.4 风险点 / 技术债（只记录，不立项）

- `service.py` 3,327 行（规格 L7），`Solver`/`Handler` 是状态机本体，按项目纪律不拆。
- Windows 专属逻辑无 CI 覆盖（规格 L5）、`pydoll`/`cfsolve` 不逐跳复检 SSRF（规格 L11）——与本题无关。
- 真机请求台账：上限 100，2026-11-19 已用 64（`policy.md` §2）——任何"真机验证点击收益"都要单独报批。

### 2.5 产品与用户体验现状

项目定位明确「不是有界面的产品」（规格 §1）；`/console`、公开站都是只读展示面。参考仓库的终端用户形态（装扩展即用）与本项目**正交**，不构成产品缺口。

### 2.6 本次新增实验证据（零真实站流量）

> 方法：本地 `http.server` 返回与 `solver/challenges.py` 相同的存根页模板；Camoufox headless；出口走本机 v2rayN（`HTTP(S)_PROXY=127.0.0.1:10808`，`bypass` 掉 127.0.0.1）；只访问 `challenges.cloudflare.com` 的官方测试 key。脚本留在 `%TEMP%\cf-ts-probe\`（未入仓）。

| 实验 | 设置 | 结果 | 结论 |
|---|---|---|---|
| E-1 强制交互 | sitekey `3x00000000000000000000FF` | 11.4s：`page.frames` 仅顶层；widget 已渲染（截图：`Verify you are human` 复选框 + 红条 `For testing only`）；token 为空（= 现实现 8s 内的表现）。在 (35,42) 点击一次 → 11.5s 得到 `XXXX.DUMMY.TOKEN.XXXX` | 现实现会空转到 deadline；**一次坐标点击即可出 token** |
| E-2 自动通过 | sitekey `1x00000000000000000000AA` | 26.4s：token 在点击前已存在；随后点击未破坏 | 条件点击不伤害自动通过路径（机械验证，测试 key 恒通过） |
| E-3 帧可枚举性 | 同 E-1 | `page.frames` 不包含 widget iframe（closed shadow / OOPIF 不可枚举）；顶层坐标点击命中 | 参考仓库的帧树定位无法移植；坐标点击是可行解 |

限制（如实披露）：headless 下验证，生产是 headed；未验证 headed 的窗口偏移对点击坐标的影响；未在真实站点验证点击对通过率的增益（需台账报批）；E-2 只跑了 1 次。截图与原始输出在会话记录中，可复跑（脚本参数化 sitekey）。

---

## 3. 参考仓库亮点提炼

### 3.1 按模块

**`background/job.js`——把"重试节奏"做成纯状态机（最大亮点）**

- 单 widget 生命周期 30s（:3），最多 2 次点击（:4），点击后等待 `4.5s + 1s×已点击数 + ≤250ms抖动`（:5-7），未点中则 `400ms + 200ms×miss` 退避、上限 2s（:8-11），widget 连续 5s 不在页面上即放弃。
- 状态机只有 `Outcome = CLICKED/ABANDONED/MISSED/NOT_FOUND` 四个出口；「取消」也算一次点击（`spendsClick`），防止页面靠改布局无限骗点击。
- 为什么值得学：它把「等多久、点几次、何时放弃」从流程代码里剥出来，变成可用 `Date.now()` 注入、无需浏览器的单测对象（`test/job.test.js` 正是这样测的）。

**`background/targeting.js` + `mouse.js`——按下前复验**

- 选点后不立即点：先沿帧链把点投影到顶层、逐层做命中测试（`hitsFrame`，:475-489），点击前再整体复验一次（`isTargetCurrent`，:570-581：盒子没变、视口没变、命中元素仍是 widget、宿主仍是 challenge origin）。
- 目标在指针下发生变化就**放弃本次点击**而不是点到别处（`click()` 返回 false → `ABANDONED`）。
- 拟人轨迹：二次贝塞尔 + easeInOut + 10–15 步 + 3–5 次悬停抖动 + 正态分布延迟（`mouse.js:603-651`）。

**`background/locator.js`——按约定而非猜测定位**

- 不扫全 DOM，直接用 widget 自己广播的 `widgetId` 拼出 iframe id `cf-chl-widget-<id>`（`shared.js:38-40`），再用 `DOM.performSearch` 找候选并逐个核验 `src` 属于 challenge origin（`locator.js:307-339`）。
- 多个 session（主帧 + 每个 OOPIF）并发搜索，先命中先用（`firstLocated`，:348-374）。

**`background/tab.js` + `connection.js`——资源生命周期**

- 每 tab 一个串行队列（`SerialQueue`，`timing.js:841-852`），调试器只在有待处理 widget 时附着，空闲立即 `detach`（`tab.js:151-171`）；顶层导航事件直接取消该 tab 全部作业（`index.js:63-65`）。
- CDP 封装给了 5s 命令超时（`cdp.js:169`）+ `fatal / recoverable` 二分（:186-195）：会话没了是致命，命令超时是可恢复；`tolerate()` 让非关键命令失败不炸整条链。

**`test/e2e/`——不碰真 CF 的端到端**

- Playwright 以持久化 profile 加载真扩展，`context.route` 把 `challenges.cloudflare.com` 伪造成本地假 widget，并记录每次点击的坐标/是否 `isTrusted`，断言点击落在 checkbox 矩形内（`solver.test.js:88-100`）。
- 覆盖滚动、1–2 层跨域帧、open/closed shadow、URL 变化、整页导航、二次点击、超时放弃、overlay 遮挡、滚动条、RTL、缩放等 20+ 场景。

### 3.2 共性工程优点

纯函数优先（geometry/random/timing 无副作用）、依赖注入（`Tab` 接受 `attach/solve`）、假 chrome API 夹具（`test/support.js`）、eslint（`eqeqeq/no-var/prefer-const`）+ prettier 门禁、CI 分「检查」与「e2e」两 job。这套纪律与本项目现有的 `tests/`（假浏览器夹具、1313 条用例）同一档次，**不是本项目需要补的差距**。

### 3.3 对主项目最有价值的部分

只有三条，且都是"设计"不是"代码"：① 点击节奏状态机（2 次上限 / settle / 退避 / 消失宽限）；② 按下前复验；③ 假 challenge origin 的离线 e2e 断言法。

### 3.4 适用前提与不应照搬

- 适用前提：参考实现运行在**第三方页面**里，无法控制 DOM，所以需要帧树搜索、坐标投影、命中测试、屏幕坐标修补——这些复杂度全部由"宿主不可控"派生。
- 主项目**拥有存根页**（`route.fulfill`），widget 位置由自己决定，且实验 3 证明 camoufox 下 widget 帧不可枚举——因此帧树/投影/命中测试/屏幕坐标四块**不应照搬**。
- 不应照搬之二：扩展的多标签页配额与"用户取消调试"记忆（`budget.js`/`declined.js`）——请求级服务没有 tab 概念，硬套会造出与 `ratelimit.py` 打架的第二套计数。
- 许可证：MIT，改写复用需保留版权声明；本路线图只迁设计，不复制代码。

---

## 4. 差距分析

按层分开写，每层标注它是"真差距"还是"形态差异"。

**功能层——真差距（DIRECT）**

- 交互式 widget：参考能点，主项目不点。实验 1 用官方强制交互 key 复现：存根页渲染出 checkbox（截图可证），现实现 8s 内 `window.__cf_token` 为空，且代码路径上没有任何点击动作；一次坐标点击后立即出 token。后果是这类站点每次求解空转整个 deadline（默认预算内），最终 `unsolved`。
- 边界要说清：只影响"widget 要求交互"的情形。自动通过型 widget（实验 2）不受影响；`managed` 静默挑战本来就没有 checkbox（`docs/challenges/managed-challenge.md` 踩坑 2），不在此列。

**架构层——形态差异，不是差距**

- 参考是事件驱动的多 tab 常驻进程；主项目是一次请求一次上下文的批处理。两者对"何时点、点几次"的问题域一样，但状态归属不同（tab 常驻 vs 请求内）。不迁架构。

**工程层——无差距**

- 参考的纯函数拆分/依赖注入/假 API 夹具，主项目已有等价物（`tests/test_service.py` 的 `FakePage`/`FakeBrowser`，`tests/test_challenges.py:100-147`）。不重写。

**性能层——无差距**

- 点击引入的开销是毫秒级输入事件；对 16.3s 中位求解时间可忽略。无缓存/并发影响。

**安全层——参考侧风险，主项目不继承**

- 参考 README 明说：点击使用户获得 user activation，页面可在数秒内弹窗/写剪贴板/请求全屏，它靠"每 tab 点击上限"约束。主项目的点击发生在**自己制造的存根页**上，页面内容由 `build_turnstile_stub` 生成、外部输入全量转义（`solver/challenges.py:130-147`），不存在第三方页面借点击获得激活的通路。这条差异必须在实现时写进注释，防止后人照抄参考的配额机制。

**运维层——无差距**

- 无需新进程/新端口/新存储。

**测试与真实用户体验层——真差距（小）**

- 现有点击路径无任何断言（因为根本没有点击逻辑）；参考的 e2e 断言"点击坐标落在 checkbox 矩形内、且 `isTrusted=true`"可直接演化为一条离线回归：假 widget 记录点击位置，断言落在 widget 左缘 16–44px 区间。注意主项目 e2e 依赖浏览器二进制，无浏览器时必须 skip 而不是假绿。

**产品层——形态差异，明确不跟**

- 参考是终端用户装扩展的形态；主项目规格自我定义为服务（`docs/项目规格.md:22`）。做扩展等于新开产品线，不在本轮范围，也不建议作为"顺便"。

---

## 5. 可迁移 / 半可迁移 / 不建议迁移

### 5.1 可迁移（设计层面，需按主项目风格重写）

| ID | 内容 | 迁入形态 | 预期收益 | 成本/风险 | 验证 |
|---|---|---|---|---|---|
| M-1 | **点击节奏**：最多 2 次；点击后 settle 4.5s（可加 ~1s/次递增与抖动）；未出 token 则第二次；两次后停止点击、继续轮询到 deadline | `solver/challenges.py` 新增常量与纯函数（如 `click_due_at(attempt, now)`），`_collect_token` 消费；不引入异步框架 | 交互式 widget 从"必失败"变为可解；自动通过型零影响 | L2；若 CF 改版导致点击误触，可能干扰个别 widget（实验未覆盖） | 实验 1/2 + 离线单测 + 假 widget e2e |
| M-2 | **点前复验、点后复查**：点击前读一次 token（已出则跳过点击）；点击后不盲点第二次，先等 settle 窗口并复查 token | 与 M-1 同模块；不引入几何复验（我们控制页面，widget 不会漂移） | 避免对已通过的 widget 补刀 | 与 M-1 同一批 | 同上 |
| M-3 | **假 widget 离线 e2e**：拦截 `challenges.cloudflare.com`，返回会记录点击的假 widget 页面 | `tests/`（或 `scripts/`）新增一条浏览器级用例；无浏览器/无网络时 skip | 点击策略有真回归；替代每次真机验证 | L1；约一个测试文件 | 本地跑通即可 |

### 5.2 半可迁移

| ID | 内容 | 迁移程度 | 理由 |
|---|---|---|---|
| H-1 | widget iframe id 约定 `cf-chl-widget-<widgetId>` | 只借"命名约定"，不借定位实现 | 实验 3：camoufox 下 widget 帧不可枚举；我们的存根页里 widget 宿主是 `#ts` 内的 div，坐标由容器决定 |
| H-2 | CDP 错误二分（fatal/recoverable） | 不迁 | 主项目已有 `ErrorCode` + `stage` 体系，再加一套分类只会产生两套语义 |

### 5.3 不建议迁移（附理由，防止以后重复评估）

| ID | 内容 | 理由 |
|---|---|---|
| N-1 | 每 tab 10 次/10 分钟配额、declined tabs、多 tab 生命周期 | 扩展的终端语义；请求级服务无 tab；与 `solver/ratelimit.py` 令牌桶重叠 |
| N-2 | `screenX/screenY` 修补（`content/screen-coords.js`） | 扩展只能伪造事件坐标；主项目走 Playwright/CDP 真实输入管线 |
| N-3 | 帧树搜索 + 逐层投影 + 命中测试（`locator/targeting/geometry` 主体） | 我们拥有页面；且实验 3 证明帧不可枚举，无实现落点 |
| N-4 | MV3 打包、service worker、CI 形态 | 产品形态不同 |
| N-5 | `budget.js` 的滑动窗口存储 | `ratelimit.py` 已有等价语义 |

---

## 6. 优先级路线图与从 P0 到全部完成的计划

### 6.1 分级结论

- **P0：无。** 参考仓库没有暴露安全、稳定性或数据正确性缺陷；本对标不产生止血项。
- **P1：M-1 + M-2 合成一条批次（Turnstile 交互式点击）**——影响核心路径（want=turnstile）在交互式 widget 上的成功率，直接对应"空转整个 budget 后失败"。
- **P2：M-3 假 widget e2e**——给 P1 提供可重复回归；不改变线上行为。
- **P3：文档勘误（M-2 台账）+ 负结果记录**（若真机 A/B 无增益）。

### 6.2 前置依赖（必须写在批准范围里）

1. **状态源 §3.1 的"工作树收口（5 红）"先闭环**：新批次若叠在红树上，任何验证都不可信。该项属于用户进行中的 6.7.0 批次，本任务不接手、不触碰。
2. 现有本地未提交改动（`site/components/SiteHeader.tsx`、`plans/证据/*.png`、两份计划书新文档）全程避让；本批次不修改 `site/`。
3. 真机预算：任何目标站验证按 `policy.md` §2 报批（台账 100，已用 64）。

### 6.3 端到端批次计划（P0 → 全部完成）

| 批次 | 优先级 | 目标 | 依赖 | 涉及文件 | 验收标准 | 回滚 | 风险 |
|---|---|---|---|---|---|---|---|
| B0 | 审批 | 确认范围与授权项 | Phase A | - | 用户书面批准 M-1/M-2/M-3/P3-1 | - | - |
| B-P1-1 | P1 | 交互式点击：常量+纯函数 → `_collect_token` 接线 | B0 + 状态源 §3.1 绿树 | `solver/challenges.py`、`solver/service.py`、`tests/test_challenges.py` | 离线单测：未出 token 4.5s 后点一次、9s 后点第二次、两次后不再点；实验 1 复跑出 token；实验 2 无回归；现有 1313 条用例不降 | 单 commit revert（无数据/契约变更） | L2 |
| B-P2-1 | P2 | 假 widget 浏览器 e2e（点击坐标断言；无浏览器 skip） | B-P1-1 | `tests/`（新文件）+ 可选 `scripts/` | 断言点击落在 widget 左缘 16–44px、`isTrusted=true`；CI 无浏览器时 skip 而非假绿 | revert 单 commit | L1 |
| B-P3-1 | P3 | `docs/challenges/turnstile.md` 勘误（删除 :27 矛盾行，改为现状）、CHANGELOG、`项目规格.md` §7 如需 | B-P1-1 合入 | 文档 3 处 | 全文无自相矛盾；文档命令校验通过 | revert | L1 |
| B-P3-2 | P3 | 若真机 A/B 无增益：记录负结果与默认值决策 | 独立报批 | 状态源 + 证据文件 | 负结果有证据、决策有落款 | - | - |

### 6.4 批次纪律

- P1 未闭环不进入真机 A/B（省预算）；P1+P2 闭环后再评估是否花台账做真机。
- 每批独立可验证、可回滚；不混入无关重构（尤其不碰 `site/`、不碰 `service.py` 其他函数）。
- 全部完成后的交付摘要：改动文件清单、验证命令与输出、剩余风险（headed 差异、真实站点增益未知）。

### 6.5 下一步怎么做（审批门）

1. **建议优先批准 B-P1-1**（L2），范围＝`solver/challenges.py` + `solver/service.py` 的 `_collect_token` + `tests/test_challenges.py`。这是唯一改变线上行为的批次。
2. 验证方式：`python -m pytest tests/test_challenges.py -q`（离线）；复跑本次探针（官方测试 key，零真实站流量）；必要时 `python run.py verify`。
3. 回滚：单 commit revert；无配置/数据/契约变更，无迁移。
4. 需要额外单独审批的：任何真实目标站请求（台账）、`--headed` 真机 A/B。
5. 暂不批准也可继续的只读/零成本工作：B-P2-1 的假 widget 页面设计（不接线）、B-P3-1 的文档勘误（纯文档）、把 E-1/E-3 探针参数化留在 `%TEMP%` 或按批批准后入 `scripts/`。

---

## 7. 全栈实施方案

只写会受影响的面；不创建立项清单以外的工程。

**后端（唯一改动面）**

- `solver/challenges.py`：新增点击策略常量（`CLICK_SETTLE_MS=4500`、`MAX_CLICKS=2`、`CLICK_SETTLE_STEP_MS=1000`、抖动上限 250ms）与两个纯函数：`clicks_due(elapsed_ms, clicked)`、`click_point(box)`（返回 widget 左缘 + 27px、垂直居中；依据实验 1 命中点与官方 65px widget 版式）。
- `solver/service.py::_collect_token`（Turnstile 分支）：轮询循环里增加状态——「已等待 ≥ settle 且 token 为空且点击数 < 2」→ 调 `page.mouse.click(*click_point(box))`；`box` 取 `#ts > div > div`（widget 宿主）的 `bounding_box()`，取不到则退回 `#ts > div` 左上角 + 固定偏移（实验 1 即用后者）。点击本身包 `try/except`，点击失败不升级为求解失败（继续轮询）。
- **不加 CLI 开关**（决策 D-3）：行为改动以单 commit 承载，回滚 = revert；项目已有 `--no-stealth` 类开关的教训是"开关本身就是新的测试矩阵"，在没有 A/B 结论前不新增。
- 注释必须写清两条约束：① 点击只发生在自建存根页，**不要**照抄参考仓库的每 tab 点击配额（那是防第三方页面滥用 user activation）；② widget 坐标依赖官方 65px 版式与 `#ts` 容器结构，CF 改版时这里会先坏，坏掉的表现是"点了但没 token"，按现有 `unsolved` 语义上报即可。

**数据层**：无改动。token 仍是一次性、不缓存（`solver/service.py:1476` 返回空串路径不变）。

**接口层**：无改动。`/solve` 请求/响应字段不变；`docs/openapi.json` 门禁应保持全绿。

**配置管理**：无新增参数/环境变量。

**日志与监控**：沿用 `stage=wait` + `error_code=unsolved`；不新增指标（点击次数只影响单次预算内行为，没有跨请求聚合价值）。若要观测，先看 `/logs` 现有条目即可，不新增字段。

**测试策略**：
- 离线：`tests/test_challenges.py` 的假页面加一个可记录 `mouse.click` 调用的假对象；断言（a）4.5s 前不点、（b）settle 后点一次且坐标合法、（c）9s 后第二次、（d）两次后不再点、（e）token 提前出现时一次不点。
- 浏览器级（P2）：真实 Camoufox/Chromium + 假 widget（route 拦截 challenge origin），断言点击坐标落在 checkbox 矩形内。
- 已有 1313 条用例不得回归；`python run.py verify` 作为收口门禁。

**部署与运维**：无变化（同镜像、同端口、同缓存）。

**产品与用户体验**：无变化；`/console` 与站点不涉及。

**实施批次与顺序**：B-P1-1 → B-P2-1 → B-P3-1；真机 A/B（独立报批）可在 P2 后择机。

---

## 8. 实施授权状态

- 当前**未授权**修改源码、配置、依赖、数据库或部署文件；本次只新增本状态文件。
- 建议批准：**B-P1-1（L2）**，次选 **B-P3-1（L1）** 与 **B-P2-1（L1）**。
- 各批次影响范围：B-P1-1 只碰 3 个文件（2 源码 + 1 测试）；B-P2-1 只新增测试文件；B-P3-1 只改文档。
- 风险等级：B-P1-1 = L2（改变 `want=turnstile` 的行为，但无契约/数据影响）；其余 L1。
- 验证方式与回滚见 §6.3。
- 需单独审批：真实目标站请求（台账）、headed 真机 A/B、把探针脚本从 `%TEMP%` 收进 `scripts/`（若希望留档）。

---

## 9. 需要用户补充的信息

| # | 缺什么 | 为什么需要 | 不提供的后果 | 默认假设（可继续） |
|---|---|---|---|---|
| 1 | B0 批准范围（批准哪几批） | 进入 Phase B 的硬前提 | 停在审批门，不实施 | 视为未批准，保持只读 |
| 2 | 状态源 §3.1 工作树收口的时间线 | 新批次必须基于绿树验收 | 若红树叠加，验收证据不可信 | 由用户既有 6.7.0 批次处理，本任务等待 |
| 3 | 真机验证预算（是否花台账做 A/B） | 证明"点击提升真实通过率"需要真实站 | 结论只到测试 key 级（已足够支撑实现） | 先用测试 key + 假 widget, 不花台账 |
| 4 | 参考仓库上游 URL | 本地副本无 `.git`、`icons/` 缺失, 无法核对版本与 release 差异 | 不影响任何结论；只影响"是否还有更新版本可参考" | 以本地副本为分析基准 |

---

# 附录

## A. Evidence Ledger

| Claim | Evidence | Type | Confidence |
|---|---|---|---|
| 参考是 MV3 扩展, 需 `debugger`+`storage` 权限 | `extension/manifest.json:8-19` | DIRECT | 高 |
| 参考源码 1,573 行 / 测试 2,005 行 / 21 文件 | `wc -l`、`find` | DIRECT | 高 |
| 参考为 MIT | `LICENSE` | DIRECT | 高 |
| 参考无 git 元数据 | `find . -name .git` 无输出 | DIRECT | 高 |
| 参考 e2e 用 route 伪造 challenge origin 并断言点击坐标 | `test/e2e/solver.test.js:88-100`、`test/e2e/pages.js:1-40` | DIRECT | 高 |
| 点击策略常量（2 次 / 4.5s settle / 400–2000ms 退避） | `background/job.js:3-11` | DIRECT | 高 |
| 每 tab 10 次 / 10 分钟 | `background/budget.js:4-5` | DIRECT | 高 |
| 按下前复验目标 | `background/targeting.js:570-581`、`background/mouse.js:675-687` | DIRECT | 高 |
| 主项目 turnstile 路径只轮询不点击 | `solver/service.py:1457-1476`；全 `solver/` rg `click/mouse/dispatchMouseEvent` 0 命中 | DIRECT | 高 |
| 主项目存根页 + render=explicit | `solver/challenges.py:91-158`；`solver/service.py:1373` | DIRECT | 高 |
| 交互式 widget 在现实现下拿不到 token | 实验 E-1（3x…FF，8s 无 token） | DIRECT（本机运行） | 高 |
| 一次点击即出 token | 实验 E-1（11.5s `XXXX.DUMMY.TOKEN.XXXX`） | DIRECT（本机运行） | 高 |
| 自动通过型不因点击损坏 | 实验 E-2（1x…AA） | DIRECT（单次） | 中（n=1） |
| camoufox 下 widget 帧不可枚举 | 实验 E-3（`page.frames` 仅顶层） | DIRECT（本机运行） | 高（本引擎） |
| 主项目 1313 条用例 | `pytest --collect-only` 实跑 2026-12-12 | DIRECT | 高 |
| 工作树 5 红 | 状态源 `:16`（2026-11-30） | 文档声称 | 中（未复跑） |
| `turnstile.md` 自相矛盾 | `docs/challenges/turnstile.md:3` vs `:27` | DIRECT | 高 |
| pydoll 上游自带点击但仅产 cookie | `solver/pydoll_backend.py:12-13,24-26` | DIRECT | 高 |
| 官方测试 key 语义（3x=强制交互, 1x=恒通过） | Cloudflare 官方文档；本机实测其行为与语义一致 | INFERENCE（文档）+ DIRECT（行为） | 高 |
| 参考 README 自述 headless/自动化浏览器常在点击后被拒 | `README.md` Limitations | DIRECT | 高（对方自述） |

## B. Module Inventory and Score

见 §1.4 表（六维评分 + 分类 + 理由）。补充两条硬事实：`icons/` 空目录、`package.json` engines `node>=22.13`。

## C. Decisions and Assumptions

- **已确认事实**：见 Evidence Ledger 中 DIRECT 行。
- **当前假设**：
  1. 真实站点的交互式 Turnstile 与测试 key 的 widget 结构一致（官方 drop-in widget；INFERENCE）。
  2. 生产 headed 模式下点击坐标与 headless 相同（同一布局；未验证，标 待验证）。
  3. ~~用户未提交改动不涉及 `solver/`~~ → **已被会话内后续观测推翻**：结束前工作树出现未提交后端改动（`solver/service.py`、`gocfsolve/`、`docs/` 等）。本报告的 `solver/` 行号在变动后复核仍一致（1373/1443/1457），但实施前必须重新对行号。
- **决策**：
  - D-1 只迁设计不迁代码（MIT 允许改写，但无必要）。
  - D-2 不引入扩展形态产品线。
  - D-3 不新增配置开关；以单 commit 回滚。
  - D-4 真机 A/B 与实现解耦，单独报批。
  - D-5 状态文件落 `计划书/`（项目约定），偏离规则字面路径并记录。
- **被否决的方案**：
  - 用 `page.frame_locator` 找 widget 复选框：实验 3 证明帧不可枚举，否决。
  - 照搬参考的每 tab 配额：请求级服务无 tab 语义，否决。
  - 在 `_collect_token` 里加几何命中测试：我们自己控制存根页，widget 不会漂移，属过度防御，否决。

## D. Risks and Blockers

| ID | 风险 | 触发条件 | 影响 | 缓解 |
|---|---|---|---|---|
| R-1 | 点击对真实站点无增益 | CF 在点击后仍拒（参考 README 自述 headless 常被拒） | P1 价值落到"测试 key 级" | 实现前已用测试 key 证伪"必失败"；真机 A/B 独立报批后再定默认 |
| R-2 | widget 内部版式变化导致点空 | CF 改版 / 非 65px 版式 | 点了没 token，退回 `unsolved` | 坐标取自 widget 宿主盒子而非魔数页面坐标；失败静默继续轮询 |
| R-3 | 误点自动通过型 widget | token 已出但被点击 | 实验 2 未见破坏，但 n=1 | 点击前先读 token，已出即不点；只在 settle 超时后点 |
| R-4 | headed 下坐标偏移 | 窗口位置/缩放下 | 点击落空 | 真机 A/B 前先在 headed 本地复跑 E-1 |
| R-5 | 与工作树 5 红叠加 | 未收口就开工 | 验收证据不可信 | 批次前置依赖（§6.2） |
| R-6 | 浏览器二进制/网络不可得 | CI 或离线环境 | P2 e2e 无法跑 | 用例在无浏览器时 skip 并显式标注 |

**阻塞项**：无技术阻塞。审批门本身是流程阻塞（B0 未批）。状态源 5 红为外部依赖，非本任务可解。

## E. Implementation Batches

见 §6.3。补充回滚细节：B-P1-1 为单 commit（`solver/challenges.py`、`solver/service.py` 的 `_collect_token`、`tests/test_challenges.py`），revert 后行为等价现状；无数据迁移、无缓存格式变化、无接口变化。

## F. Validation Matrix

| Requirement | Validation Method | Actual Command/Action | Result | Evidence |
|---|---|---|---|---|
| 参考仓库全量识别 | 文件枚举 + 逐文件阅读 | `find`/`wc -l`/`cat`（19 个源码文件全部读过） | 完成，1573 行源码、2005 行测试 | 本会话工具输出 |
| 主项目当前无点击 | 静态检索 | `rg -n "click\|mouse\|dispatchMouseEvent\|Input.dispatch" solver/` | 0 命中 | 本会话输出 |
| 交互式 widget 现实现卡死 | 浏览器探针 E-1 | `%TEMP%\cf-ts-probe\probe2.py`（3x…FF） | 8s 无 token；点一次 11.5s 出 token | 运行输出 + `shot.png` |
| 自动通过型不回归 | 探针 E-2 | `probe3.py`（1x…AA） | token 先于点击出现，点击无破坏 | 运行输出 |
| 主项目测试基线 | 收集 | `python -m pytest --collect-only -q` | 1313 collected in 191.31s | 运行输出 |
| 状态源 5 红是否仍在 | 未执行 | - | **UNVERIFIED**（未复跑全量） | - |
| headed 下点击坐标 | 未执行 | - | **UNVERIFIED**（需浏览器 + 批预算） | - |

## G. Review Findings

- 覆盖限制（如实披露）：① 全量 pytest 未复跑，仅收集；② 探针在 headless 下完成，未验证 headed；③ E-2 只跑 1 次；④ 参考仓库无 git 元数据，版本/commit 不可考；⑤ `icons/` 缺失，未验证扩展能否原样加载（与结论无关）。
- 自查结论：报告中的"可迁移"三项均已在主项目定位到落点或被显式否决（N-1..N-5），不存在"参考有、主项目其实已有、却被建议重复实现"的情况；`ratelimit.py`、`ErrorCode/stage` 两处已按规则否定迁移。
- 未发现需要列 BLOCKER 的问题。

- 会话内环境变动：HEAD 从 `70a8f68` 前进到 `b09038c`，工作树中途出现未提交后端批次；`solver/service.py:1373,1443,1457` 与 `docs/challenges/turnstile.md:3,27` 已在变动后复核，仍指向同一代码/文本。批次开工前需重新核对这些位置。

## H. Next Gate

> **状态注记（2026-12-13）**：本节"等 B0 审批"已过时——B-P1-1（`solver/challenges.py`、`_collect_token`、`tests/test_challenges.py`）与 B-P2-1 已随 v6.7.1 发布（CHANGELOG 6.7.1：万盾嫁接层补齐 turnstile_x 的 real_page/verify_url 与 hcaptcha real_page，逐条过 SSRF 守卫）。剩余仅有：许可证归属书面确认（用户侧）+ 真机 real_page 验证（license 到位后）。本文保留为分析记录。

- 下一步动作：B0 已批准（2026-12-13 全阶段授权），实施与验证见文末「Phase B 执行记录」。
- 是否需要用户批准：**是**。
- 需要批准的准确范围：B-P1-1（`solver/challenges.py`、`solver/service.py::_collect_token`、`tests/test_challenges.py`）；可选同时批准 B-P2-1（新增测试文件）与 B-P3-1（文档 3 处）。
- 若不批准，可继续的只读工作：假 widget 页面设计草案、文档勘误清单、把探针参数化（不落仓）。
- 阻塞原因（若有）：无技术阻塞；等待审批与状态源收口。


---

## Phase B 执行记录（2026-12-13，用户批准全部阶段后闭环）

| 批次 | 状态 | 实际改动 | 证据 |
|---|---|---|---|
| B-P1-1 交互式点击 | **DONE** | `solver/challenges.py`（信号桥脚本 + `READ_TURNSTILE_STATE` + 点击策略常量/函数）、`solver/service.py`（`_click_turnstile` + `_collect_token` 接线） | 单测 42 passed（7 条新用例）；官方测试 key 真浏览器 E2E 4/4（5.25/5.38/10.27/10.47s）；替代组 1x…AA 11.65s 无回归；`evidence/turnstile-click-2026-12-13.json` |
| B-P2-1 离线/浏览器回归 | **DONE（以真 E2E 替代假 widget）** | `scripts/turnstile_click_probe.py`（生产路径探针，`--json`）；7 条离线单测覆盖策略矩阵 | 同上。假 widget 用例未单独建：官方测试 key 的真浏览器 E2E 更接近生产路径，且零真实站流量 |
| B-P3-1 文档勘误 | **DONE** | `docs/challenges/turnstile.md` 删矛盾表述、补交互要点与两条踩坑；`docs/项目规格.md` L13；CHANGELOG `[6.8.0]`；版本 6.8.0 五处同步；README/00-索引/test_ledger 数字随实测刷新 | `node scripts/validate-docs.mjs` 13 处一致；`validate-openapi`/`validate-doc-commands`/`check_repo_hygiene` 全绿 |
| B-P3-2 负结果记录 | 不适用 | 结果为正向（4/4），无需负结果分支 | - |

验证补充（2026-12-13 实测）：`pytest tests/` **1359 passed / 9 skipped / 0 failed**（1368 收集）；覆盖率 `solver/` 90.97%（门禁 80）、`captchas/` 29.16%（门禁 28），69 模块全达标；ruff E/F、compileall、Go `vet`+`test -race`、`validate-docs`（13 处）、`validate-openapi`（14 操作）、`validate-doc-commands`（20 份）、`gates.selftest` 26/26、`check_repo_hygiene` 全绿；HTTP staging E2E（真实 Handler+Solver，`POST /solve` 交互式 key）3.62s solved；热路径压测 5758.6 QPS / p99 2.91ms / 0 错。`run.py verify` 整链唯一的失败点是 research doctor（T-67）缺本机参考二进制（`stage2_snapshot` 等），属环境缺失，已逐项单独执行其余门禁。

**实现期间发现并修正的既有问题**：camoufox 下 Playwright `evaluate` 跑在隔离世界，页面脚本写的 `window.__cf_token/__cf_err` 读不到（token 一直靠 DOM 隐藏 input 回退，属于"碰巧能工作"）；交互信号与 token 读取已统一走 DOM。

**未闭环项（如实披露）**：
- 真实站点验证：未做（真机台账需按 `policy.md` §2 报批）；收益只到官方测试 key 级。
- headed 模式点击坐标：未复测（探针为 headless）。
- 生产部署：本仓库为自托管服务，工作区内无生产主机/凭证；公开站与本次改动无关，不做热更新。
- 发版：版本号与 CHANGELOG 已升到 6.8.0，tag / GitHub release 在本地验证与独立审查通过后创建（见最终提交记录）。


## 独立审查（reviewer）与修复闭环（2026-12-13）

独立子代理只读审查（不继承实现结论），Verdict：**Request Changes**（无阻塞级）。发现与处置：

| 级别 | 发现 | 处置 | 复验 |
|---|---|---|---|
| Required | `locator.bounding_box()` 默认等 30s，与"点不到要便宜失败"冲突，最坏把一次求解拖成长阻塞 | 传 `timeout=500`；FakeLocator 改为缺失时抛异常以覆盖失败分支 | 全量用例 + 修复后真 E2E 5.62s / staging 3.81s |
| Required | error-callback 仍写 `window.__cf_err`，camoufox 隔离世界读不到 → 配置类错误（如非法 sitekey）永远判不出、不可重试 | 存根页同时写 `<html data-cf-error>`，`READ_TURNSTILE_STATE` 从 DOM 读回；新增配置错误与非法返回两条用例 | 46 条 challenge 用例全绿 |
| Required | `test_ledger.md` 用例数与"最近结果"自相矛盾 | 以最终复跑为准修正为 1359 passed + 9 skipped（v6.8.0） | `validate-docs` 13 处一致 |
| Suggestion | 选择器字面量重复 / 探针 None 显示 / 文档"两条要点"措辞 | 全部采纳 | - |
| Suggestion（未采纳） | 点击失败退避；探针发非 challenge 请求 | timeout=500 后每次失败开销 ≤1s，退避价值低；探针改为文档如实描述出网范围 | 记录在案 |

审查后复跑：`pytest tests/` 1359 passed / 9 skipped；覆盖率 solver 90.97% / captchas 29.16%；`e2e_local` 40/40；ruff/compileall/Go 全绿；`validate-docs` 13 处一致。
