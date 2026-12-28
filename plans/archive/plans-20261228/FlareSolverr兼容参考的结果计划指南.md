# FlareSolverr 兼容与浏览器池 · 参考对标与差距审计（Phase A）

> 主项目：`C:\Users\Administrator.DESKTOP-EGNE9ND\Desktop\CF-Bypass-Research`（`master` @ `6b97828`，工作树仅 32 个未跟踪 `solver_*.err` 日志，与本次分析无关，全程避让）
> 参考仓库：`https://github.com/athuld/GoAndBypassCloudflare`（`main` @ `dcc416b0a00e59e544809918a4091fbb07f13c9e`，v3.0.9）
> 阶段：**DONE**（Phase A 2026-12-27；B0 获批后 B-P1-1 实施收尾 2026-12-28） ｜ 起始：2026-12-27 ｜ 终版：2026-12-28 ｜ 版本：v2.0
> **终版状态（2026-12-28）**：B-P1-1 已实施并 commit（`master` @ `5c4431d`，未 push）；4 轮复审（R4 PASS）+ Prowlarr 真机冒烟通过；全部门禁绿；无待批准批次、无未关闭 P0/P1。§0–附录 I 为 Phase A 时点原文（「未授权」「停在审批门」等描述当时状态）；**当前状态以 §6.5 表、Phase B 记录与文末「收尾记录」为准**。
> 本文件是本次分析的唯一状态源。九部分全文 + 附录都在本文件；源码零改动。

---

## 0. 一页速览

- 参考仓库是 **Go 单二进制**（v3.0.9，MIT，Go 1.27.5，88 文件 / 21.9k 行 Go 含测试）：把 **FlareSolverr 兼容 API**（`POST /v1` + sessions + request.get/post）、**CloudflareBypassForScraping 兼容路由**（`/cookies` `/html` `/fetch` `/turnstile` `/browsers` `/cache/*`）和 **x-hostname 镜像回放**（httpcloak 浏览器匹配 TLS 指纹）做在一个 **Camoufox 浏览器池**（默认 3 浏览器，SIGSTOP 空闲挂起，每请求隔离 context）上，附带 4 工具竞品对照 benchmark（TRAWL/FlareSolverr/Byparr）。
- 主项目与它是**同一问题的两种产品形态**：主项目是「凭证获取与回放服务」（Python 求解服务 `solver/` + Go 回放客户端 `gocfsolve/`，多后端回落链 cfsolve→pydoll→Camoufox→FlareSolverr，加密 SQLite 缓存，SSRF 三态守卫，1466 py + 59 go 测试），**对外 API 是 `/solve` + YesCaptcha 兼容层**——**没有 FlareSolverr 服务端兼容入口、没有 mirror、没有 TLS 指纹回放**（DIRECT：`solver/service.py:2735-2800` 路由表；`rg x-hostname` 无命中）。
- 逐模块比完，真正值得动的只有一个结构性缺口：**FlareSolverr 服务端兼容层（`POST /v1`）**——参考仓库的 `flareresolverr.go`（929 行）给了完整兼容面与逐字对齐的错误文案，主项目只需新增一条路由 + 会话表 + 信封适配，复用现有 `/solve` 后台的全部治理（SSRF/缓存/令牌桶/后端链）。参考仓库自带的 3 个 session 实现缺陷（未知 ID 自动新建、同 session 并发丢 cookie、懒初始化无锁 race）必须作为反面教训吸收。
- **明确不迁**：mirror/relay（与项目规格「不是通用爬虫、不存页面内容、不是匿名代理池」冲突）、response cache、单进程多浏览器池 + SIGSTOP park（跨技术栈：Python sync playwright 绑线程，主项目已有多进程池 + worker 看门狗等价物）、自研测试 runner（pytest 已有）。
- **条件触发、不立项**：gocfsolve 的 TLS 指纹回放（主项目方案矩阵已实测「同 cookie 同 UA 换三种 TLS 指纹均 200」——不是当前瓶颈，出现回放被 TLS 指纹卡的实测才立项）；benchmark 竞品对照材料（对外展示可选用，非工程升级）。
- 结论：**P0 无；P1 一条（FlareSolverr 兼容层，L2，等用户确认是否需要接 FlareSolverr 生态）；P2 一条（TLS 指纹回放，触发条件登记）；P3 若干只记录**。停在实施审批门，未动任何源码。（Phase A 时点；此后 Q1=立项、B-P1-1 已 DONE，见 §6.5）

---

## Task Contract

| 项 | 值 |
|---|---|
| 原始目标 | 对参考仓库做全量只读识别，与主项目对标，输出九部分 Phase A 报告与可渐进实施的路线图 |
| 参考仓库 URL | `https://github.com/athuld/GoAndBypassCloudflare` |
| 分支 / Commit | `main` / `dcc416b0a00e59e544809918a4091fbb07f13c9e`（2026-12-27 00:28:53 +0530，`chore: bump version - 3.0.9`） |
| 克隆目录 | `C:\Users\Administrator.DESKTOP-EGNE9ND\AppData\Local\Temp\ref-repo-audit-GoAndBypassCloudflare\repo`（系统临时目录，未污染主项目） |
| 克隆方式 | **浅克隆 `--depth 1`**——无历史/blame；结构分析全量完成，不受限（88 文件全在盘，`git ls-files` 实查） |
| 当前阶段 | ANALYSIS_ONLY |
| 当前授权 | 只读分析主项目与参考仓库；只写本状态文件；不改源码/配置/依赖/数据库；不提交不推送 |
| 成功标准 | 九部分全文落盘；每项关键判断带 file:line 或实际运行证据；证据分级 DIRECT/INFERENCE/UNVERIFIED；结论可独立复现；源码/配置/依赖零改动 |
| 停止条件 | 输出报告后停在实施审批门；不做未批准的实现 |
| 动态状态文件名 | `计划书/FlareSolverr兼容参考的结果计划指南.md` |
| 已避让的其他分析指南 | `计划书/Turnstile交互参考的结果计划指南.md`（另一任务，只读未动）；根目录已无 `*参考的结果计划指南.md`（历史两份已归档删除，git `9bb148e` / `6b97828`） |

---

## State File Naming

- 领域关键词：**FlareSolverr 兼容**（取自参考仓库领域本体：面向 FlareSolverr 客户端生态的服务端兼容 API + 浏览器池；区别于泛词"参考/分析"）。
- 本任务状态文件：`计划书/FlareSolverr兼容参考的结果计划指南.md`。
- 落位说明：规则原文建议放主项目根目录；本项目约定所有计划指南在 `计划书/`（`计划书/计划文档审计-*.md` 为索引，且上一份 Turnstile 指南同落此目录），故落 `计划书/` 并在此记录。根目录不存在同名文件，无冲突。
- 创建前全仓 `find . -maxdepth 3 -iname "*参考的结果计划指南*"` 唯一命中 `计划书/Turnstile交互参考的结果计划指南.md`（DIRECT）——只读避让，未覆盖、未追加、未合并。
- 其他只读避让的同类文档：`计划书/CF-Bypass-Research-项目总状态与待办清单.md`（项目唯一状态源）、`计划书/下一步改进指南.md`、`计划书/计划文档审计-*.md`（10 份）、`plans/archive/`（历史归档）。

---

## Task Graph

| ID | Agent/Owner | Goal | Dependencies | Deliverable | Validation | Status |
|---|---|---|---|---|---|---|
| A0 | 协调者 | 工作区/规则/命名避让检查 | - | 命名决策 + 避让清单 | `find`/`ls` 实查 | DONE |
| A1 | 协调者 | 读 AGENTS.md / README / 项目规格 / 状态源 / git 状态 | A0 | 主项目约束摘要 | 文件读取 | DONE |
| A2 | 协调者 | 主项目自动识别（栈/路由/缓存/SSRF/客户端） | A1 | 第 2 部分 | file:line 证据 | DONE |
| A3 | 协调者 + 3 个 Explore 子 Agent | 参考仓库全量盘点（88 文件）：① 浏览器池核心 ② HTTP API/缓存/mirror/安全 ③ 工程体系 | A0 | 模块清单（附录 B） | `git ls-files` / `wc -l` / 逐文件深读 | DONE |
| A4 | 协调者 | 模块评分与筛选（六维 0-5） | A3 | 评分表 + 分类 | 六维评分 | DONE |
| A5 | 协调者 | 主项目现状评估（重点：对外 API 面、回放、缓存、SSRF） | A2 | 第 2 部分 | file:line | DONE |
| A6 | 协调者 | 差距 + 迁移分级 | A4+A5 | 第 4、5 部分 | 交叉验证 | DONE |
| A7 | 协调者 | 高影响方案 Red Team | A6 | 第 6 部分 Red Team | 反证检查 | DONE |
| A8 | 协调者 | 报告落盘（九部分 + 附录）+ 停审批门 | A6/A7 | 本文件 | `wc -l` / 结构自检 | DONE |

---

## 1. 项目识别结果

### 1.1 主项目识别

**结论**：CF-Bypass-Research 是「Cloudflare 过盾求解服务 + 回放客户端」的单仓项目（`master` @ `6b97828`，版本 v6.9.1，`docs/facts.json` 实测 2026-12-17）。

| 维度 | 事实 | 证据（置信度） |
|---|---|---|
| 语言/形态 | Python 求解服务（`solver/`）+ Go 客户端库（`gocfsolve/`）+ Next.js 静态站（`site/`） | `README.md` 架构图；`solver/service.py` 3454 行（DIRECT） |
| 同源多包? | 单仓三块：服务端 Python（`solver/` 20 模块）、Go 客户端（`gocfsolve/` 8 文件）、万盾嫁接层（`captchas/` 11 厂商）、MCP 适配器（`solver/mcp_server.py`）、站点 `site/` | `docs/00-索引.md` 代码地图（DIRECT） |
| 对外 API | `POST /solve`（want=clearance/turnstile/recaptcha_v3/awswaf + 11 扩展）、`POST|GET /detect`、`GET /health /stats /status /logs /metrics /audit /console /`、`POST /shutdown`、**YesCaptcha 兼容层** `POST /createTask` `/getTaskResult`（27 种 task type） | `solver/service.py:2735-2800`（do_GET/do_POST 路由表）（DIRECT） |
| 对外**没有** | FlareSolverr `/v1` 兼容路由；`x-hostname` 镜像；`/cookies` `/html` `/fetch` `/browsers` `/cache/*` 路由；HTTP 清缓存端点 | `rg` 无命中 + 路由表逐条（DIRECT） |
| 多后端 | 有序链 cfsolve（纯协议 Rust CLI）→ pydoll → Camoufox（Playwright sync）→ FlareSolverr（**客户端**后端 `backends.py:147-360`） | `solver/backends.py` 文件头 + `:147`（DIRECT） |
| 浏览器模型 | 单进程**串行**求解（Playwright sync 绑线程）；吞吐靠多进程池（`scripts/run-pool.ps1` + `gocfsolve.Pool` 按域一致性哈希/摘除回归）；per-solve `browser.new_context()` | `docs/项目规格.md` §1「单进程串行求解（浏览器 API 绑线程）。要吞吐只能加进程」；`solver/service.py:805,1397`（DIRECT） |
| 缓存 | SqliteStore(WAL，Fernet+PBKDF2 加密，多进程共享) / FileStore / MemoryStore；键=域+出口+want；prewarm 续期 | `solver/cache.py:311,827`（DIRECT） |
| 回放 | Go 客户端 `gocfsolve.Do()` 用 `net/http` 默认 Transport（ForceAttemptHTTP2，无 TLS 指纹伪造）；UA 强制覆盖 | `gocfsolve/cfsolve.go:390-405,737`（DIRECT） |
| TLS 指纹 | `curl_cffi==0.16.0` 仅可选依赖（对照实验用，`requirements.txt:16`）；方案矩阵结论「纯 HTTP + TLS 指纹只能回放已有 cookie ⚠️ 三种 TLS 指纹回放均返回 200」 | `requirements.txt:16`；`docs/方案矩阵.md` §四点五；`docs/Cloudflare过盾方案可行性侦察报告.md:324,505`（DIRECT） |
| SSRF | 入口守卫 + 每跳 redirect 复检 + WebSocket 守卫；`--allow-private-hosts` 全开逃生门 | `solver/service.py:1015-1107,1614-1739`（DIRECT） |
| 测试/门禁 | 1466 py 测试（覆盖率 91%）+ 59 go 测试；findings 54 条；openapi 双向核对；facts.json 单源 | `docs/facts.json`（DIRECT） |
| 部署 | Dockerfile 非 root + HEALTHCHECK（python urllib 打 /health）+ SLIM_FONTS 瘦身；docker-compose | `Dockerfile:1-130`（DIRECT） |
| 定位（显式非目标） | 「不是通用爬虫（不发批量抓取、不做链接发现、**不存页面内容**）」「不是匿名代理池」「不是高并发平台」 | `docs/项目规格.md` §1 表格（DIRECT） |

**判断依据**：`git branch --show-current`=master；`git log -5`（HEAD `6b97828`）；`git status --short` 仅 32 个未跟踪 `solver_*.err`（用户已有文件，避让未动）；`docs/facts.json` `_measured_at` 2026-12-17 / version 6.9.1。

### 1.2 参考仓库基本信息

| 项 | 值 |
|---|---|
| URL | `https://github.com/athuld/GoAndBypassCloudflare` |
| 分支 / Commit | `main` @ `dcc416b0a00e59e544809918a4091fbb07f13c9e`（2026-12-27 00:28:53 +0530） |
| 版本 | `const Version = "3.0.9"`（`config.go:11`） |
| 克隆 | 浅克隆 `--depth 1` → `%TEMP%\ref-repo-audit-GoAndBypassCloudflare\repo`（3.0 MB，88 文件全在盘） |
| 语言 / 栈 | Go 1.27.5 单模块 `github.com/athuld/GoAndBypassCloudflare`；Fiber v2 HTTP；slog；httpcloak v1.7.4（TLS 指纹）；foxbridge（Juggler→CDP 桥）；gorilla/websocket |
| 许可证 | **MIT**（`LICENSE`）——与主项目 MIT 兼容，代码级复用无阻碍（但本报告原则仍是只迁设计思想） |
| 规模 | 23 个源文件 10,661 行 + 32 个测试文件 ~11.9k 行（`wc -l`；含根 30 个 `*_test.go` 11,228 行 + cmd 2 个） |
| 发布 | GHCR 多架构镜像（`publish.yml`：tag→verify→build amd64/arm64→merge） |
| 定位 | 「**drop-in replacement for FlareSolverr** + CloudflareBypassForScraping 的 mirroring API」复用 Camoufox 浏览器池（`README.md`） |

### 1.3 参考仓库类型与顶层结构

**类型**：单 Go 模块（非 monorepo）。按功能边界划分模块（全部根目录同包 `goandbypasscloudflare`）+ `cmd/` `benchmarks/` `docs/` `examples/`。

| 顶层 | 内容 | 行数 |
|---|---|---|
| 根 `*.go`（23 源） | 库本体：池/求解/API/缓存/安全/日志/配置 | 10,661 |
| 根 `*_test.go`（30） | 单测 + live 测试（env 门控） | 11,228 |
| `cmd/goandbypasscloudflare/` | CLI + `healthcheck` 子命令 | 163 + 174 |
| `cmd/testsuite/` | 自研 Go 测试 runner（`go test -json` 解析 + AST 定位 + 覆盖率） | 1002 + 522 |
| `benchmarks/` | 4 工具竞品对照（run.py/tui.py/report.py/verify_test.py/observer.ts/targets.json/results/latest.json） | ~2,000 + 4.5k JSON |
| `docs/` | USAGE.md 316 / CONFIGURATION.md 132 / PROWLARR.md 141 | 589 |
| `examples/` | server / library 两个 Go 示例 | 77 |
| 工程配置 | Dockerfile 71、docker-compose×4、.github/workflows/publish.yml、.githooks/pre-commit、.dockerignore | — |

### 1.4 模块清单（含评分）

评分维度（0–5）：业务相似度 / 架构价值 / 工程成熟度 / 可迁移性 / 产品·UX·扩展价值 / 阶段匹配度 → 分类。
（可迁移性针对**主项目现状**评——主项目已有等价或更强实现 → 低分；主项目缺且能直接落地 → 高分。）

| 模块 | 路径:行 | 功能定位 | 相似 | 架构 | 成熟 | 可迁 | 产品 | 阶段 | 分类 | 证据 | 置信度 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| **FlareSolverr 服务端兼容层** | `flareresolverr.go` 929 | `POST /v1` 五命令 + sessions + 信封对齐 + 快路径 | 5 | 4 | 3 | 4 | 5 | 4 | **高价值参考** | `flareresolverr.go:59-70,192-213,234-283,645-763` | DIRECT |
| Mirror + TLS 指纹 | `mirror.go` 515 + `httpclient.go` 167 | x-hostname 镜像 + httpcloak TLS-only 头模式 | 4 | 4 | 4 | 2 | 4 | 2 | 局部参考（TLS 指纹点保留） | `mirror.go:191-218,340-511`；`httpclient.go:23-52,159-167` | DIRECT |
| 挑战识别/求解 | `challenge.go` 519 | hard block vs 可解 challenge；标题轮询；重导航 | 5 | 4 | 4 | 2 | 2 | 2 | 局部参考 | `challenge.go:93-150,254-405` | DIRECT |
| 浏览器池 | `pool.go` 406 + `browser.go` 443 | 固定池、租约、maxJobs 回收、SIGSTOP park | 4 | 5 | 4 | 1 | 2 | 1 | 局部参考（设计思想） | `pool.go:220-299`；`browser.go:320-353` | DIRECT |
| Camoufox Juggler→CDP 桥 | `camoufox.go` 1076 + `cdp.go` 230 + `page.go` 980 | 自研 Firefox 桥 + CDP 封装 + 主世界 eval | 4 | 5 | 4 | 1 | 2 | 1 | 局部参考（不可迁） | `camoufox.go:232-320,536,597`；`page.go:56-88` | DIRECT |
| 求解编排门面 | `bypasser.go` 993 | 缓存/快路径/租约/信任门禁/下载 | 5 | 4 | 4 | 2 | 2 | 2 | 局部参考 | `bypasser.go:201-206,578-598,720-757,810-938` | DIRECT |
| HTTP 服务层 | `server.go` 997 | 路由/鉴权/x-auth-token/trace/OpenAPI 内嵌 | 4 | 3 | 4 | 2 | 3 | 3 | 低价值参考 | `server.go:272-286,290-330,879-997` | DIRECT |
| Cookie/响应缓存 | `cache.go` 311 + `response_cache.go` 180 | md5(host+proxy) cookie 缓存 + LRU 响应缓存 | 4 | 3 | 3 | 1 | 1 | 1 | 低价值（response 缓存不建议） | `cache.go:42-49,121-163`；`response_cache.go:28-45` | DIRECT |
| SSRF 守卫 | `security.go` 260 | blocklist + allowlist CIDR + inet_aton 形态防绕过 | 4 | 3 | 3 | 2 | 1 | 3 | 低价值参考 | `security.go:20-33,39-55,77-131,139-165` | DIRECT |
| 日志/trace | `trace.go` 607 | tag 单行日志 + 黑名单脱敏 + trace id | 4 | 3 | 4 | 2 | 1 | 3 | 低价值参考 | `trace.go:145-243,279-329,534-606` | DIRECT |
| typed 客户端 | `client.go` 492 + `api_types.go` 191 | 全端点 typed client + APIError 分层 | 4 | 3 | 3 | 2 | 2 | 2 | 局部参考 | `client.go:20-27,89-158,237-241` | DIRECT |
| 配置 | `config.go` 167 | env 全表 + CLI flags 回灌 env | 4 | 2 | 3 | 2 | 1 | 2 | 低价值参考 | `config.go:54-90`；`cmd/.../main.go:49-98` | DIRECT |
| 测试 runner | `cmd/testsuite/` 1524 | `go test -json` 流式 + AST file:line + 覆盖率 | 1 | 2 | 4 | 1 | 1 | 1 | 不建议参考 | `cmd/testsuite/main.go:1-17,431-460` | DIRECT |
| 竞品对照 benchmark | `benchmarks/` 9 文件 | 4 工具同 workload 容器级对照 + sidecar 观测 | 3 | 2 | 4 | 3 | 4 | 3 | 局部参考（材料级） | `benchmarks/README.md`；`run.py:144-165,257-259`；`observer.ts:3-43` | DIRECT |
| 文档体系 | `docs/*` + README | USAGE/CONFIGURATION/PROWLARR 接入指南 | 4 | 2 | 4 | 3 | 4 | 3 | 局部参考 | `docs/PROWLARR.md:1-141` | DIRECT |
| Docker/CI | Dockerfile + compose×4 + publish.yml | 多阶段瘦身/非 root/healthcheck 子命令/tag 校验 | 4 | 3 | 4 | 3 | 2 | 3 | 局部参考 | `Dockerfile:3-71`；`publish.yml:21-36` | DIRECT |
| 本地代理 relay | `relay.go` 664 | CDP 不能带 proxy 认证 → 本机 relay | 3 | 4 | 3 | 1 | 1 | 1 | 不建议参考 | `relay.go:349-362,418-479` | DIRECT |
| 示例 | `examples/*` 77 | server/library 用法 | 3 | 1 | 2 | 2 | 1 | 1 | 低价值参考 | `examples/library/main.go` | DIRECT |

### 1.5 最终选中与排除

- **高价值参考（唯一）**：`flareresolverr.go` — FlareSolverr **服务端**兼容层（主项目只有客户端后端，对外生态缺口）。
- **局部参考（保留观察，不立项）**：`mirror.go`+`httpclient.go` 的 TLS 指纹手法（触发条件触发后立项）；`challenge.go` 的 hard-block/可解-challenge 判据与标题轻量轮询；`pool.go`/`browser.go` 的「任务超时 poison 换浏览器 + N 次 job 回收」与主项目看门狗对照；`client.go` 的响应头 presence 区分上游非 2xx 与 API 错误（仅 mirror 语境有用）；`benchmarks/` 对照方法论；`docs/PROWLARR.md`（若做 P1 即现成验收用例）。
- **看似不相关但保留为扩展参考**：`benchmarks/`（对外展示材料 + 竞品参考数字）；`relay.go`（记录「CDP proxy 认证限制」这一事实，主项目 Python 侧走 Playwright proxy 无此问题 → 排除）；`docs/PROWLARR.md`（Prowlarr 生态接入说明，对 P1 验收有价值）。
- **排除目录/文件及原因**：`go.sum`（依赖锁）；`docs/assets/*.png`（横幅图）；`benchmarks/results/latest.json`（4.5k 行原始采样——只取摘要入证据）；`.git/`（浅克隆元数据）。
- **许可证**：MIT（`LICENSE`）→ 与主项目 MIT 兼容。**复用方式建议：仅参考设计**（本报告不建议代码级复制；若 P1 获批也按主项目风格重写适配器，不搬 Go 代码）。

### 1.6 置信度

- 主项目识别与路由表/缺位判断：**DIRECT**（file:line + `rg` 实查）。
- 参考仓库结构与行为：**DIRECT**（三个子 Agent 逐文件阅读，各论断附行号；协调者抽检 `README/go.mod/config.go/flareresolverr 头/路由表` 交叉一致）。
- 「用户是否需要 FlareSolverr 兼容层」：**UNVERIFIED**（无法从仓库推断，见第 9 部分）。
- 「主项目回放是否会被 TLS 指纹卡」：**UNVERIFIED**（现有证据反而是三种指纹均 200）。

---

## 2. 主项目现状总结

### 2.1 当前架构特点

- **分层**：HTTP 层（`service.Handler`，ThreadingHTTPServer：Bearer 鉴权 → 入口 SSRF 守卫 → route=auto 探测决策 → inflight 准入）→ 路由层（`backends.BackendRouter`，治理挂这里：缓存查询/写入、inflight、按后端/域计数）→ 后端链（cfsolve 纯协议 → pydoll → Camoufox → FlareSolverr 兜底）→ 缓存层（SqliteStore WAL 加密 / FileStore / MemoryStore）。（DIRECT：`docs/项目规格.md` §2；`solver/backends.py:1-25`）
- **并发模型**：**单进程串行求解**（Playwright sync 绑线程；`solver/service.py:805,1397` 每 solve `browser.new_context()`）；吞吐靠**多进程池**（`scripts/run-pool.ps1` + `gocfsolve.Pool`：按域一致性哈希、失败摘除 2s、自动回归 28s、`gocfsolve/pool.go:172-364`）。（DIRECT）
- **凭证模型**：`cf_clearance` + UA + cookie_list（结构化）；want=clearance/turnstile/recaptcha_v3/awswaf（`solver/challenges.py:22-56`）；缓存键 = 域 + 出口标识 + want；token 类**不缓存**（`TOKEN_WANTS`）。（DIRECT）
- **回放模型**：Go 客户端进程内回放（`gocfsolve.Do()`：`cfsolve.go:390-405` defaultReplayClient `net/http` ForceAttemptHTTP2，UA 强制覆盖 `:737`，403 自愈，per-host 单飞，本地缓存 + 提前续期）。（DIRECT）
- **对外 API 面**（`solver/service.py:2735-2800`）：GET `/`（只读状态页，免鉴权）、`/health`（两级）、`/console /detect /status /logs /stats /audit /metrics`（Bearer）；POST `/createTask /getTaskResult`（YesCaptcha 兼容，Bearer 或 body clientKey）、`/shutdown`（只回环）、`/detect`、`/solve`。（DIRECT）

### 2.2 当前优点（与本次对标相关者）

| 优点 | 证据 |
|---|---|
| 多后端有序回落 + `route=auto` 探测分流（无盾站 0.55s 0 次求解） | `docs/项目规格.md` §3；`solver/route.py` |
| YesCaptcha 兼容层 27 task type（7 主链路 + 12 嫁接 + 8 明确拒绝）+ 生态错误码词表 | `docs/API.md:460-610`；`solver/compat.py` |
| 加密多进程共享缓存（SqliteStore WAL + Fernet/PBKDF2）+ prewarm 续期 | `solver/cache.py:311,727-826` |
| SSRF 三段守卫：入口 + 每一跳 redirect + WebSocket；`--allow-private-hosts` 逃生门 | `solver/service.py:1015-1107,1614-1739` |
| 日志白名单（`/logs` 环形 200 条，凭证类不可能进入，`dropped_fields` 可见） + `/audit` 尾读 | `docs/API.md:610-700`；`solver/eventlog.py` |
| worker 看门狗（wedged → 退出码 75 → supervisor 拉起）；headed 窗口治理（屏外 + win-janitor） | `README.md`；`solver/service.py:475-478,704` |
| 质量门禁：1466 py / 59 go 测试、91% 覆盖率、facts.json 单源、openapi.json 双向核对、findings 54 条三态 verdict | `docs/facts.json`；`docs/00-索引.md` §三 |
| 压测/AB 工具链：`scripts/loadtest.py`（hot/cold/share，4929 QPS/p99 3.43ms 热路径）、`ab_test.py`、`ab_persona.py` | `README.md`；`docs/00-索引.md` |
| 部署：非 root、HEALTHCHECK、SLIM_FONTS 瘦身（实测 3.52 GB 镜像、5-6s 就绪） | `Dockerfile:1-130`；`docs/部署-容器.md` |

### 2.3 当前主要缺口（仅限本次对标维度，不重复状态源已有待办）

1. **对外 FlareSolverr 兼容入口缺位**（结构性）：`POST /v1`（sessions.create/list/destroy、request.get/post）与 `GET /` index 均不存在；`rg "sessions.create" solver/*.py` 唯一命中是 `backends.py:250` 的**客户端**调用（向外部 FlareSolverr 新建会话）。任何 FlareSolverr 生态客户端（Prowlarr、scrape 工具）接不进主项目。（DIRECT）
2. **mirror / TLS 指纹回放不做且与定位冲突**：无 `x-hostname` 代理、无 httpcloak/utls 级 TLS 指纹；`curl_cffi` 仅可选实验依赖。**这不是缺陷**——项目规格显式声明「不是通用爬虫、不存页面内容、不是匿名代理池」。（DIRECT）
3. **单进程浏览器不池化**：受「Playwright sync 绑线程」约束；横向已有等价物（多进程池 + 节点摘除回归 + 看门狗）。无 `SIGSTOP`/park 机制（本地 worker 常驻，多进程池由 `run-pool.ps1` 管理）。（DIRECT）
4. **运维小缺口**：无 HTTP 清缓存端点（参考有 `/cache/clear`）、无 `/browsers` 池状态端点（主项目 `/health` 有 browser 状态字段）。（DIRECT）
5. **FlareSolverr 兜底后端只契约级验证**：`backends.py:154-157` 自述「未对真实自托管实例做真机验证」。（DIRECT，主项目自述）

### 2.4 风险点与技术债（本次对标触及范围）

- **容量假设是设计输入不是缺陷**：项目规格 §1 已声明「稳态 ≈0.08 QPS、并发求解 ≤8/进程、缓存域数 ≤4096」→「单进程串行」是取舍。参考仓库的并发池是一种「更强的横向形态」，采纳它意味着换服务端语言/重写浏览器层——不属于渐进改造。（INFERENCE，基于规格自述）
- **cfsolve 上游停维护**（状态源 4.3 已记录，非本次新增）。
- **主项目已发现无**由本次对标暴露的新 P0/P1 缺陷（缺口均为「生态兼容扩展」，不是现有功能坏）。

### 2.5 产品与用户体验现状

- 产品面：只读单页控制台 `GET /console`（零写入）；Next.js 公开站（GitHub Pages）；MCP stdio 5 工具；接入对象是 new-api 号池与采集器（`docs/对接-new-api.md`）。
- 参考仓库的产品面：FlareSolverr drop-in（Prowlarr 等现成客户端零改动接入）+ CloudflareBypassForScraping 路由 + Go 包 + typed client + OpenAPI Swagger 页。**差异是「生态入口」而非「功能强弱」**。（DIRECT）

### 2.6 已确认事实 vs 推断

- **已确认（DIRECT）**：路由表、缺位判断、缓存/SSRF/回放/TLS 现状、测试与门禁数字、Docker 现状。
- **已确认（主项目自述）**：「单进程串行是约束」「不是通用爬虫/不存页面内容」「FlareSolverr 后端未真机」。
- **推断（INFERENCE）**：FlareSolverr 兼容层对主项目是「纯增量路由 + 复用现有后台含治理」，风险主要是新公共接口的契约维护。
- **未验证（UNVERIFIED）**：用户是否需要 FlareSolverr 生态入口（无需求记录，`rg prowlarr` 0 命中）；主项目回放是否曾被 TLS 指纹阻断（证据相反）。

---

## 3. 参考仓库亮点提炼

### 3.1 按模块亮点（全部附 file:line）

**A. FlareSolverr 服务端兼容层（`flareresolverr.go` 929 行）— 唯一高价值模块**
- 五命令分发：`sessions.create/list/destroy`、`request.get/post`（`flareresolverr.go:260-283`；常量 `api_types.go:15-21`）；未知 cmd 报错。
- 会话模型：`flareSession{ID,Proxy,Cookies,UserAgent,CreatedAt}` + mutex map（`:59-70`）；`session_ttl_minutes` 读时过期（`:315-319`）。
- 信封逐字对齐：成功 `status:"ok"`+`solution{url,status,headers,response,cookies,userAgent,screenshot}`（`:192-203,388-405`）；错误恒 HTTP 500 + `status:"error"` + `"Error: "` 前缀（`:205-213`）；超时文 `Error solving the challenge. Timeout after N seconds.`（`:368-370`）；`returnOnlyCookies` 置空 response/headers（`:402-405`）；`Challenge solved!` / `Challenge not detected!`（`:406-409`）。
- 快路径：session 的 UA + cookie 已知 → httpcloak 直接发；无 session 时校验 cookie 缓存 + response 缓存（`:645-763`，433ms 级 repeat）。
- 代理默认值：`PROXY_URL/PROXY_USERNAME/PROXY_PASSWORD` 环境变量兜底（`:248-254`）。
- **它自己的 3 个缺陷（必须作为反面教训）**：① `get()` 对未知/过期 session **自动建空 session**（`:141-143`，与 FlareSolverr 报 `The session doesn't exist` 不一致）；② 同 session 并发丢 cookie——`get`（`:319`）与 `updateCookies`（`:380-382`）分离加锁，无 per-session 串行；③ `handleFlareV1` 懒初始化 `s.flares == nil` 无锁（`:239-241`）数据竞争。另：忽略 `headers/userAgent/download/returnRawHtml/tabs_till_verify` 字段（`api_types.go:146-155`）；快路径返回状态码写死 200（`:757`）。

**B. Mirror + TLS 指纹（`mirror.go`/`httpclient.go`）**
- `x-hostname` 请求头把任意路径/方法转为「经清关会话转发」；`stripMirrorHeaders` 只剥 `x-hostname/x-proxy/x-bypass-cache/x-auth-token/host`（`mirror.go:174-184`）——入站与响应 `Set-Cookie` 透传（`server.go:795-810`），安全面宽（缺陷 12）。
- TLS：`httpcloak/client.NewClient(preset, WithTLSOnly())`——**TLS-only 头模式**：保留浏览器抓到的 header 顺序，仅套 TLS/HTTP2 指纹；preset 与浏览器族绑定（Firefox→`firefox-latest`，Chromium→`chrome-latest`，`CF_TLS_PROFILE` 覆盖）（`httpclient.go:23-52,159-167`）。
- Cookie 来源：每轮 `GetOrGenerateCookies` → `MergeCookies`（CF cookie 覆盖同名）（`mirror.go:370,134-167`）。
- 403 → `InvalidateCookies` 后重试（最多 `CF_MIRROR_MAX_RETRIES`=2，固定 500ms 无退避）；硬 block → 立即 `ErrCloudflareBlocked` 不重试（`mirror.go:465-481`）。
- 特点：mirror 会话 LRU（key=hostname:proxy，默认 128，`mirror.go:244-257`）。

**C. 挑战识别 / 求解（`challenge.go`）**
- 三层判据：`activeChallengeHTML`（剔除 template/noscript/注释再找 challenge 信号，`:39-89`）→ `isHardBlockDocument`（WAF 阻断页标记，`:93-105`）→ `isChallengeDocument`（被动遥测 `__CF$cv$params` 只在 body<3000 字节时才算，`:119-150`）。**把「可解的 challenge」与「WAF 硬阻断」分开判定**。
- 求解循环：先 `Title` 轻量轮询（100ms），标题变了才序列化整页 DOM（`:334-358`，性能要点）；每 500ms 按域名+路径评分查 `cf_clearance`（`page.go:175-229`）；**有 clearance 但 5s 后仍是挑战页 → 主动重新导航一次**（`:363-388`）；`ClickTurnstile` 受 3s cooldown 约束（`:393-396`）。
- 监听 `Page.responseReceived` 捕获 JS 跳转文件下载（`:409-489`）。

**D. 浏览器池（`pool.go` + `browser.go`）**
- 固定池（默认 3），`idle` 缓冲通道 + `Acquire` 三路 select（`pool.go:220-248`）；`Lease.Release(poison)` 四条件统一回收：poison / maxJobs(200) / !Alive / Dirty（`:270-289`）。
- **空闲挂起**：`Suspend` 对整棵进程树发 SIGSTOP / NtSuspendProcess（`browser.go:320-353`；`process_unix.go:53-58`），Resume 恢复——空闲 CPU≈0 而不拆热进程（benchmark 支持：idle 0.01%）。
- 隔离：每 job `Target.createBrowserContext{disposeOnDetach:true, proxyServer}`（`page.go:60-72`）；释放时清 cookie → dispose → 验证 context 不存在，任何一步失败即 `MarkDirty`（`page.go:233-263`）。
- 重启退避 1/2/4/8/16/30s 后保持 30s 无限重试（`pool.go:302-375`）——无最大次数（缺陷 3）。
- job 超时 120s（`bypasser.go:305-330`）→ poison 换浏览器；`ErrCloudflareBlocked` 不 poison（`:320-322`）。

**E. 求解编排（`bypasser.go`）**
- 顺序：清过期缓存 → 响应缓存 → cookie 缓存 → HTTP fast path → 浏览器（`bypasser.go:720-757`）；fast path 6s 超时，非 2xx/空体/hard block/挑战页一律回退浏览器（`:810-938`）。
- **per-key inflight mutex** 去重 + `bypass_cache` 等待者按**请求时间戳**判断是否接受刚生成的新结果（`:578-598`）。
- 信任门禁：检测到 CF 但无 `cf_clearance` → 丢弃结果（`:201-206,780-783`）。
- 出口 IP 检查：`CF_IP_CHECK_ENABLED` 缓存命中时复查出口 IP，变了就失效（`:255-264`）。

**F. 缓存（`cache.go` / `response_cache.go`）**
- cookie key=`md5(host+"\x00"+proxy)`（`security.go:254-260`）——**不含 scheme/path**；TTL 29min；Set 内持锁整表 JSON 落盘（临时文件+fsync+rename，`cache.go:121-163`）→ 锁内 IO、无条目上限（缺陷 8）。
- response LRU：512 条 / 64MiB / TTL 29min，只缓存 2xx（`response_cache.go:28-45`；`bypasser.go:802-804`）。

**G. SSRF（`security.go`）**
- blocklist 21 个前缀（含 198.18/15 FakeIP、IPv4-mapped、NAT64 等，`:20-33`）；allowlist `CF_SSRF_ALLOW_CIDRS` 优先于 blocklist（`:39-55`）；`parseIPLiteral` 支持整数/十六进制/八进制 inet_aton 防绕过（`:77-131`）；DNS fail-closed（`:139-165`）。
- 已知窗口：校验期 LookupIP 与实际请求再解析之间有 DNS rebinding TOCTOU（INFERENCE）；不拦端口；只显式禁 `file:`。

**H. 日志（`trace.go`）**
- 自定义 slog handler：`[TAG] body` 单行、无 timestamp/level/trace_id 噪声；六 tag（`[ERROR][WARN][CACHE HIT][REQUEST][INFO][DEBUG]`，`:279-329`）；成功 `/health` 不记；`CF_LOG_TRACE_ID=true` 才附 trace_id（否则仅 X-Request-ID 头，`:57-79`）；query/proxy/URL 黑名单脱敏（`:534-606`）+ 单测断言无泄漏（`logging_test.go`）。

**I. 工程体系**
- 测试：32 个 `*_test.go` ~11.9k 行（与生产等量），表驱动 + 接口注入 fake（`server.go:36,50`）；live 三级门控（默认 skip → `CF_TEST_LIVE=0`/`-short` → `CF_TEST_TURNSTILE_LIVE=1`/`CF_TEST_REAL_SITES=1` opt-in，`browser_live_test.go:18-19,151,294`）。
- `cmd/testsuite`：`go test -json` → 逐测试流式 `RUN/PASS + file:line + 耗时`、按文件汇总、逐源码语句覆盖率；`--race/--short/--summary/--no-live`；pre-commit 全量门禁（`.githooks/pre-commit:5`）。
- benchmark：4 工具（TRAWL/FlareSolverr/Byparr）同 payload 容器级对照（2 轮×3 站×3 请求）；**验证优先**（内容 marker + 目标 path + 挑战墙特征三重校验，失败不计最快，`run.py:144-165`）；sidecar observer 250ms 采 cgroup/`/proc`（CPU/RAM/working set/OOM，`observer.ts:3-43`）；结果落 `latest.json` → `report.py` 生成 `RESULTS.md`；采集器自身 275 行单测。
- CI：唯一 workflow 由 `v*` tag 触发：tag↔`Version` 一致 → gofmt → vet → `go test -race` → benchmark 单测 → 多架构 build → **每平台 digest 镜像 smoke test**（起容器打 `/health` + `/v1 sessions.list`）→ merge 打 semver/`latest`（`publish.yml:21-36,83-117,160-177`）。
- Docker：多阶段，`CGO_ENABLED=0 -trimpath -ldflags="-s -w"`；字体组裁剪（删 fonts/M、MW、W 与 iosevka）；`apt` 白名单运行库 + 删 doc/man/locale；uid 1000 非 root；tini；`healthcheck` 子命令（不走 curl，`main.go:113-139`）。
- 文档：CONFIGURATION 逐项「Variable/Default/Description」+ 风险说明；PROWLARR 9 步配置 + 6 条症状→处置 troubleshooting（`docs/PROWLARR.md:113-141`）。

### 3.2 共性工程优点

1. **兼容面按契约逐字对齐**（错误前缀、超时文案、字段名都抄 FlareSolverr 原文并写有对照测试）——「drop-in」不是口号，可验收。
2. **可验证的对外口径**：benchmark 有方法学、有校验判据、有可复现命令、有原始 JSON——数字可复算。
3. **失败语义分类贯穿**：`DeterministicError` 不重试、hard block 快失败、challenge 可解继续、403 清缓存重试——不是一刀切。
4. **测试与生产同构的注入点**（BypassService/MirrorService 接口 + fake），无浏览器也能测核心。
5. **单行 tag 日志 + 集中脱敏 + 测试断言无泄漏**——可读且可证。

### 3.3 对主项目最有价值的部分

按价值排序：**① FlareSolverr 兼容层（含信封文案表与三缺陷教训）→ ② TLS-only 头模式 + 浏览器族绑定 preset 的指纹思路（触发才用）→ ③ challenge 判据里的「硬阻断 vs 可解」「被动遥测按体积阈值」→ ④ benchmark 验证优先/结果溯源方法论（材料级）→ ⑤ PROWLARR 接入指南（P1 现成验收清单）**。

### 3.4 产品 / UX / 扩展性亮点

- **生态零改动接入**：Prowlarr 只需把「FlareSolverr URL」指过来；FlareSolverr 协议被几十种客户端实现过——兼容一纸协议 = 打通整个生态。
- **CloudflareBypassForScraping 路由**（/cookies /html /fetch /turnstile /browsers /cache/*）是另一族客户端契约；主项目定位与之冲突（返回 HTML/字节流），只点名不采纳。
- typed Go client 全端点覆盖（含 `Flare`/`Mirror`），SDK 可直接 `go get`。
- Swagger 内嵌（`/docs` `/redoc`）——主项目有 openapi.json + validate 无 UI，可不做。

### 3.5 适用前提与不应照搬内容

- **适用前提**：Go 单进程 + 自研 Juggler 桥才能承载「池化并发浏览器」；主项目 Python sync playwright 绑线程，**不满足前提 → 不照搬池**。
- **不应照搬**：① 单进程多浏览器池 + SIGSTOP park（跨栈、已有等价横向方案）；② mirror/relay/response cache（定位冲突 + 安全面宽 + 入站 Authorization 透传缺陷）；③ 会话语义里的 3 个缺陷（自动新建/无 per-session 串行/无锁懒初始化）；④ 每 Set 落盘整表 JSON 的缓存写放大；⑤ `WORKERS` 死配置、`docker-compose.test.yml` 引用不存在的 Dockerfile.test（前者 `docker-compose.yml:8`，后者 `docker-compose.test.yml:5`）。
- **许可证**：MIT → 兼容；仍按「只迁设计」执行。

---

## 4. 差距分析

### 4.1 功能层

| 能力 | 参考仓库 | 主项目 | 差距判定 |
|---|---|---|---|
| FlareSolverr 服务端 `/v1`（sessions + request.get/post） | ✅ `flareresolverr.go:234-283` | ❌ 只有调用外部 FlareSolverr 的**客户端**后端 `backends.py:147-360` | **缺口（结构性）** |
| CloudflareBypassForScraping 路由（/cookies /html /fetch /turnstile /browsers /cache/*） | ✅ | 功能等价物存在但形状不同（/solve、/health） | 不追（定位冲突/无需求） |
| x-hostname mirror（服务化回放） | ✅ | ❌（有 gocfsolve 进程内回放，非代理） | 定位冲突，不追 |
| TLS 指纹回放（httpcloak） | ✅ `httpclient.go:23-52` | 仅 curl_cffi 可选实验；gocfsolve 回放 net/http 默认 | 观察项（触发条件） |
| 浏览器池（单进程 N browser/并发/挂起） | ✅ | 单进程串行 + 多进程池横向 | 架构取舍，不追 |
| cookie 缓存 | ✅ JSON 文件 md5(host+proxy) | ✅ 更强（加密 SQLite 多进程共享 + prewarm） | 主项目胜 |
| 响应内容缓存（HTML/bytes） | ✅ LRU 64MiB | ❌ 显式非目标（不存页面内容） | 不追 |
| SSRF 守卫 | ✅ blocklist+CIDR allowlist+inet_aton | ✅ 入口+逐跳+WS 守卫 | 主项目胜（粒度略异） |
| turnstile 求解 | ✅ /turnstile 注入 | ✅ want=turnstile（纯协议+浏览器+点击 probe） | 持平 |
| 多后端回落 | ❌ 只有 Camoufox/Chromium | ✅ cfsolve→pydoll→Camoufox→FlareSolverr | 主项目胜 |
| 厂商探测（detect） | ❌（CF 专用） | ✅ 34 厂商 | 主项目胜 |
| YesCaptcha 兼容层 | ❌ | ✅ 27 task type | 主项目胜 |
| MCP | ❌ | ✅ stdio 5 工具 | 主项目胜 |
| 清理缓存/池状态端点 | ✅ /cache/clear /cache/stats /browsers | ❌（/health 含 browser 字段） | 小差（P3） |
| 竞品对照 benchmark | ✅ 4 工具容器级 | 仅自有压测/AB | 材料级差 |

### 4.2 架构层

- 参考：**单进程 Go + 自研 CDP/Juggler 桥**（foxbridge）→ 原生 goroutine 并发池 + SIGSTOP。
- 主项目：**Python sync Playwright 绑线程 → 单进程串行**，横向用多进程池（`docs/项目规格.md` §1「要吞吐只能加进程」——已写入规格是「设计输入」）。
- 差距本质是**语言/运行时约束**，不是设计缺陷。将其改造成本 = 重写浏览器层；违反「不推翻重写、渐进改造」原则。**结论：架构层不追，保持多进程池路线**。（INFERENCE + 规格自述 DIRECT）

### 4.3 工程层

| 维度 | 参考 | 主项目 | 判定 |
|---|---|---|---|
| 测试规模 | ~11.9k 行 Go 测试 / 32 文件 | 1466 py + 59 go | 主项目胜（规模/门禁） |
| 测试 runner | 自研 cmd/testsuite（流式+AST+覆盖） | pytest（成熟生态） | 主项目胜 |
| 覆盖率门禁 | 无公开门槛 | 80% 门槛实测 91% | 主项目胜 |
| CI | tag 触发 publish（verify+build+merge） | ci + site-ci（push/PR 触发全绿运行） | 主项目胜 |
| 文档 | USAGE/CONFIGURATION/PROWLARR 清晰 | docs/ 30+ 篇 + 单源 facts + findings | 主项目胜 |
| 「契约逐字对齐」验收 | 有对照测试（文案逐字） | YesCaptcha 兼容层已有同类实践 | 持平 |
| benchmark 方法论 | **验证优先 + 容器级 + sidecar 采样 + 数据/表现分离** | loadtest（自有离线）+ AB（真机） | 参考在「对外可复算」上更成体系 → 材料级参考 |

### 4.4 性能层

- 参考自报（benchmark/RESULTS.md，2026-12-22 四工具同机）：首次 4.9–7.9s / 重复 34–39ms / 峰值 800 MiB / idle CPU 0.01% / idle RAM 364 MiB。
- 主项目自报（README/方案矩阵）：求解中位 16.3s（n=37）；热路径 4929 QPS / p99 3.43ms（离线压测）；回放 1.3–1.7s；纯协议 --pure-only 72MB。
- **不可直接对比**（站点/挑战/机器不同、口径不同）：参考「重复 34ms」是**它自己的 cache + HTTP fast path**；主项目「热路径 <3ms」是 SQLite 缓存 + Go 客户端本地缓存——两者「缓存命中」语义不同（参考返回整页 HTML/bytes；主项目返回凭证让调用方自己发）。
- 差距结论：就「**重复请求拿页面**」这一参考仓库的主场景，参考更快（34ms vs 主项目无此服务）；就「**凭证获取 + 回放**」主项目的主场景，两者不可比。**不需要作为优化项**。（INFERENCE）

### 4.5 安全层

- 参考：SSRF blocklist/allowlist + inet_aton 防绕过 + fail-closed DNS；但 mirror **透传入站 Authorization/Cookie 并回传上游 Set-Cookie**（`mirror.go:174-184`、`server.go:795-810`）——自述「仅在可信网络 + CF_AUTH_TOKEN」；SSRF 有 TOCTOU 窗口。
- 主项目：SSRF 三段（入口+逐跳+WS）+ 白名单事件日志 + Bearer compare_digest + /shutdown 仅回环。
- 结论：主项目安全面更严；参考的 `parseIPLiteral` 支持 inet_aton 形态、`CF_SSRF_ALLOW_CIDRS` 粒度白名单是两个可借鉴小点（P3，不立项）。

### 4.6 运维层

- 参考：healthcheck 子命令、`/browsers` `/cache/stats` `/cache/clear`、`CF_IP_CHECK_ENABLED` 出口 IP 复查、多架构镜像 digest smoke。
- 主项目：HEALTHCHECK（python urllib）、/health /stats /status /logs /audit /metrics、--prewarm、worker 看门狗、headed 窗口治理、run-pool.ps1、doctor。
- 差距：主项目缺 HTTP 清缓存端点与出口 IP 复查（但按 egress-id 建键 + doctor --verify-egress 已覆盖）；参考缺主项目的看门狗与审计。

### 4.7 测试与真实用户体验差距

- 主项目测试量级大 2 个数量级；参考 live 测试门控（3 级 env）与 fake 注入值得对照——主项目已有「CI 永远离线 + 真机台账」自己的纪律，等价。
- 用户体验：参考有 Swagger 页 + Prowlarr 指南（外部用户上手 9 步）；主项目有 `docs/新人上手-保姆级.md` + /console。**若做 FlareSolverr 兼容层，需要一份「接入方怎么接」的客户端侧文档**（参考 PROWLARR.md 是现成模板）。

### 4.8 产品定位 / 小白易用性 / 可解释性 / 扩展能力

| 维度 | 参考 | 主项目 | 差距 |
|---|---|---|---|
| 定位 | FlareSolverr 生态 drop-in + mirror 代理 | 凭证服务 + 回放客户端（显式不是代理/爬虫） | 互补而非重叠 |
| 生态入口 | FlareSolverr 客户端即插即用 | YesCaptcha 兼容 + /solve JSON | **FlareSolverr 生态入口缺位** |
| 可解释性 | 响应头 x-cf-bypasser-*、Swagger | /solve attempts 轨迹、stage/hint、/logs 白名单 | 主项目胜 |
| 小白易用性 | README quick start + Prowlarr 9 步 | 新人上手 30 分钟 + 对接-new-api 手册 | 持平（各有生态） |

---

## 5. 可迁移 / 半可迁移 / 不建议迁移

每项：分类、原因、证据、预期收益、实施成本、风险、主项目适配方式、是否需要最小实验、许可证与复用方式建议。

### 5.1 可迁移（1 项）

**M1. FlareSolverr 服务端兼容层（`POST /v1` + `GET /` index + sessions + request.get/post）**
- 分类：**可迁移**（唯一跨过「缺口门槛」的项）。
- 原因：主项目对外只有 /solve JSON 与 YesCaptcha 兼容；FlareSolverr 协议被大量采集/下载工具（Prowlarr 等）现成实现——「兼容一纸协议 = 打通一个生态」。参考仓库 929 行证明了兼容面可控。
- 证据：`flareresolverr.go:192-213,234-283,388-409`（信封/命令/文案）；主项目 `solver/service.py:2735-2800` 无 `/v1`；`backends.py:147` 只做客户端侧。
- 预期收益：FlareSolverr 客户端（Prowlarr 等）零改动接入主项目（复用全部后端链/SSRF/缓存/令牌桶/审计）；补齐主项目「兼容层双生态（YesCaptcha + FlareSolverr）」。
- 实施成本：新增 1 个模块（FlareSolverr↔/solve 适配器，~250-400 行）+ service.py 路由 2 条 + openapi.json 双向核对 + 测试 ~20-30 条 + 文档一节。**L2**（新增公共接口）。
- 风险：新公共接口的契约面维护；会话状态的内存/并发正确性（参考自己踩了 3 个坑）；若无人用 = 多余代码。→ 属「先确认需求」。
- 主项目适配方式：`POST /v1` 解析 `cmd` → `sessions.*` 内存表（id → proxy/cookies/UA/created，per-session 锁；**未知 session 报错而不是自动新建**）或 `request.get|post` → 内部走与 `/solve` 同一套 handler 管线（**必须复用现有 SSRF 守卫/鉴权/准入/缓存治理**，不是旁路）→ 响应拼 FlareSolverr 信封（成功 `status:"ok"` + solution{url,status,headers,response,cookies,userAgent,screenshot:-}；错误 HTTP 500 + `"Error: "` 前缀 + 逐字超时文案）。`GET /` 返回 `{msg,version,userAgent}`（对 Deno/Prowlarr 的探活 index）。
- 最小实验：**不需要**（纯增量路由、无外部依赖；参考源码就是规格）。但**立项前需用户确认需求**（见第 9 部分 Q1）。
- 许可证/复用：参考 MIT；**只借协议契约与文案表，代码按主项目风格重写**（Python stdlib 风格，零新依赖）。

### 5.2 半可迁移 / 条件触发（2 项）

**M2. gocfsolve 回放的 TLS 指纹选项（httpcloak 级 / TLS-only 头模式）**
- 分类：**半可迁移·条件触发**。
- 原因：参考用 `httpcloak` + `WithTLSOnly()` 让 HTTP 回放的 TLS/H2/头序与浏览器族一致（`httpclient.go:23-52,159-167`）；主项目实测「同 cookie 同 UA 换三种 TLS 指纹均 200」（`docs/Cloudflare过盾方案可行性侦察报告.md:324`）——**回放有 cookie 后 TLS 指纹目前不是瓶颈**。
- 证据：主项目 `requirements.txt:16`（curl_cffi 可选）；`gocfsolve/cfsolve.go:390-405`（net/http 默认）。
- 预期收益（若触发）：回放被指纹卡时的一个可选逃生门。成本：Go 侧引 httpcloak/utls 大依赖（~20 个间接依赖）或客户端侧 curl_cffi。**收益不确定 + 依赖大 → 不立项**，登记触发条件：**出现「同一 cookie+UA 同出口在默认 Transport 下 403、换 TLS 指纹后 200」的实测样本**才立项（M2 的最小实验即该 A/B）。
- 适配方式：届时优先「选项式」注入 `gocfsolve.WithReplayClient()`（已有注入点 `cfsolve.go:310`），不换默认 Transport。
- 许可证：httpcloak Apache-2.0 系（未核）；仅设计参考。

**M3. benchmark 竞品对照材料（验证优先 + sidecar 采样 + 结果溯源）**
- 分类：**半可迁移·材料级**。
- 原因：参考的 benchmark 方法论（内容 marker 校验、失败不计最快、镜像 digest 固定、方法/数据/表现三分离，`benchmarks/README.md`、`run.py:144-165`）比主项目现有 loadtest/AB 更成体系，是「可对外复算的数字」模板。
- 预期收益：若主项目要对外发对比材料（如对标 FlareSolverr/Byparr），可直接套方法学。成本：写脚本+跑真机（真机台账有预算纪律）。**非工程升级 → P3 只记录**。

### 5.3 不建议迁移（逐项）

| 项 | 不迁理由 | 证据 |
|---|---|---|
| mirror（x-hostname 代理回放）+ relay | 定位冲突（规格：不是通用爬虫/不存页面内容/不是匿名代理池）；安全面宽（Authorization/Cookie 透传、上游 Set-Cookie 回传）；主项目回放由调用方 gocfsolve.Do 完成 | `docs/项目规格.md` §1；`mirror.go:174-184`；`server.go:795-810` |
| response_cache（HTML/bytes LRU） | 同上「不存页面内容」是显式非目标 | `docs/项目规格.md` §1 |
| 单进程多浏览器池 + SIGSTOP park | 跨技术栈（Go 桥 vs Python playwright 绑线程）；主项目有多进程池 + 看门狗 + 节点摘除回归等价物；「不推翻重写」 | `docs/项目规格.md` §1；`pool.go:220-299`；`browser.go:320-353` |
| Camoufox Juggler→CDP 自研桥（foxbridge/camoufox.go） | 需 Go + 自研 Firefox 桥——完全重写；主项目 Playwright 路径已真机 24/25 | `camoufox.go:232-320` |
| cmd/testsuite 自研测试 runner | pytest 1466 项 + 覆盖率门槛已远超 | `cmd/testsuite/main.go` |
| FlareSolverr 会话语义的三处缺陷 | 必须避开（反面教训） | `flareresolverr.go:141-143,239-241,319/380-382` |
| SSRF `CF_SSRF_ALLOW_CIDRS` / inet_aton 解析 | 主项目 SSRF 已有三段守卫；其白名单粒度差异是 P3 观察（`--allow-private-hosts` 全开是已文档化取舍） | `security.go:39-55,77-131` |
| 日志黑名单脱敏 / Swagger UI / healthcheck 子命令 / 多架构 GHCR / WORKERS flag | 主项目已有更强等价物或不需要（白名单 eventlog / openapi 双向核 / HEALTHCHECK / 无 GHCR 需求 / 参考自己的 WORKERS 是死配置） | `trace.go:534-606`；`Dockerfile:109`；`docker-compose.yml:8` |
| 缓存每 Set 整表落盘（JSON 写放大） | 反面模式；主项目 SqliteStore WAL 更成熟 | `cache.go:121-163` |

---

## 6. 优先级优化路线图与从 P0 到全部完成的计划

### 6.1 P0（安全 / 稳定性 / 数据正确性 / 核心路径止血）

**无。** 参考对标没有暴露主项目当前功能坏、数据错、安全缺口类问题（第 2.3 节五项均为「生态扩展缺口」或「显式非目标」）。（DIRECT + 判断）

### 6.2 P1（结构性缺口，待用户确认需求）

**P1-1 FlareSolverr 服务端兼容层**

| 项 | 内容 |
|---|---|
| 做什么 | 新增 `POST /v1`（`sessions.create/list/destroy` + `request.get/post`）与 `GET /` FlareSolverr index 响应；成功/错误信封按 FlareSolverr 契约逐字对齐；会话为进程内内存表（无持久化） |
| 为什么 | 主项目对外只有 /solve JSON + YesCaptcha 兼容层；FlareSolverr 协议是采集/下载生态（Prowlarr 等）的事实标准，兼容后现有客户端零改动接入，复用现有后端链/SSRF/缓存/令牌桶/审计的全部治理 |
| 涉及模块 | 新模块 `solver/flaresolverr_compat.py`（若做）+ `solver/service.py`（路由 2 条）+ `docs/openapi.json` + `tests/` + `docs/API.md`（一节）+ 接入文档 |
| 前置依赖 | **用户确认需求（Q1）+ 鉴权策略拍板（Q2，见 9）** |
| 预期收益 | 生态入口；对 existing 治理零重复实现 |
| 风险 | 新公共接口契约维护；会话并发正确性（参考三缺陷即教训）；**Red Team 见 6.6**——`solution.response` 语义需要一次性回放，范围比「纯适配」大一档 |
| 数据迁移 | 无（无 schema/持久化变更） |
| 兼容性 | 纯增量路由；既有 /solve、/createTask 不变；不改配置默认值 |
| 验证方式 | 契约现状测试（每 cmd 的成功/失败/超时文案对齐）+ openapi 双向核对 + 既有 1466 测试回归；可选真实客户端（Prowlarr）接入冒烟（真机） |
| 回滚 | 单 commit 可 revert；路由新增不改旧路径，回滚无数据影响 |
| 风险等级 | **L2**（新增公共接口，多文件） |

### 6.3 P2（条件触发，不立即立项）

| 编号 | 项 | 触发条件 | 未触发时状态 |
|---|---|---|---|
| P2-1 | gocfsolve TLS 指纹回放选项（httpcloak 级/curl_cffi 级） | 出现「同 cookie+UA+出口 默认 Transport 403、换指纹 200」的实测样本 | 不立项（现状证据：三种指纹均 200，非瓶颈） |
| P2-2 | 出口 IP 缓存复查（对标 CF_IP_CHECK_ENABLED） | 出现「出口切换但 egress-id 未变导致回放 403」的运维事故 | 不立项（egress-id 建键 + doctor --verify-egress 已覆盖） |

### 6.4 P3（只记录，不占交付时间）

- benchmark 竞品对照材料（参考 benchmarks/ 方法论：验证优先、容器级、sidecar 采样、数据/表现分离）。用于对外沟通时才做。
- SSRF `allowlist CIDR` 粒度（`CF_SSRF_ALLOW_CIDRS` 对应物）与 inet_aton 形态解析——主项目三段守卫已覆盖主干，属细节。
- HTTP 清缓存端点（参考 /cache/clear）——主项目「只读控制面 + /shutdown 回环」定位下，写操作端点需要设计，先不做。
- Swagger UI 页（/docs /redoc）——主项目有 openapi.json 双向核对，UI 页无必要。
- FlareSolverr 兼容层的 `request.post`/screenshot/`returnRawHtml` 全套参数——是否做取决于 P1-1 范围拍板（见 6.6）。

### 6.5 端到端批次计划（Phase A → 全部完成）

| 阶段/批次 | 优先级 | 目标 | 依赖 | 涉及模块 | 验收标准 | 回滚方式 | 状态（2026-12-28 终版） |
|---|---|---|---|---|---|---|---|
| Phase A | P0 | 分析、对标、差距、路线图 | - | 全仓只读 | 本文件九部分 + 附录 | 不修改源码 | **DONE** |
| B0 | 审批 | 用户回答 Q1/Q2，确认实施范围 | Phase A | - | 用户明确批准 P1-1 范围 | 不进入 B | **DONE**（Q1=立项 B-P1-1；Q2=独立 token 参数） |
| B-P1-1 | P1 | FlareSolverr `POST /v1` 兼容层（`sessions.*` + `request.get`；`GET /` 不动） | B0 | `service.py`、新 `flaresolverr_compat.py`、bootstrap.py、openapi.json、tests、docs | 契约现状测试通过 + openapi 双向核对 + 全量回归绿 +（可选）Prowlarr 真机冒烟 | revert 单 commit（纯增量路由） | **DONE**（37 契约用例 + 全量 1503（1495 passed + 8 skipped）；见「B-P1-1 实施与验证记录」） |
| B-P1-1 复审 | - | 独立 Critic 审查 + 修复复验 | B-P1-1 | - | 无未关闭 P0/P1 | - | **DONE**（4 轮：R1 code/docs FAIL → R2 solver FAIL、tests PASS → R3 FAIL → P1+P2 全修 → R4 PASS；`evidence/code-review-flaresolverr*.md`） |
| B-P1-1 收尾 | P1 | 单 commit 落地 | 复审 | 16 个改动文件 + 复审证据 + 冒烟证据 | `git status` 只剩用户自己的 `solver_*.err` | `git revert` 单 commit | **DONE**（`feat(flaresolverr): POST /v1 server-side compat layer (B-P1-1)`，master，未 push） |
| 冒烟（可选） | P2 | Prowlarr 容器真机冒烟 | 收尾 | - | 真实入口 200 + 信封正确（Prowlarr：Test 通过） | - | **DONE**（Proxy Test 200 → 1337x 索引器 201 → Indexer Test 200 → 搜索 80 条；`evidence/flaresolverr-prowlarr-smoke.md`） |
| B-P2-1 | P2 | TLS 指纹回放（条件触发） | 触发事件出现 | gocfsolve 注入点 | A/B 实测对比 | 选项不吃默认路径 | BLOCKED（触发条件未出现） |
| 最终交付 | - | 全量验收 + 交付摘要 | 各批闭环 | - | 无未解决 BLOCKER/MAJOR | - | **DONE**（commit `5c4431d` + 真机冒烟 + Round 4 PASS；见「收尾记录」） |

**规则**：P0 无项 → 直接进 B0 审批；P1 未获批则保持 Phase A 终止状态；任何批次不混入无关重构；每批独立验证/回滚。

### 6.6 Red Team（A7）：对 P1-1 的事前反证

| 检查问 | 结论 |
|---|---|
| 哪个未经验证的假设被当成了事实？ | ①「主项目用户需要 FlareSolverr 生态」——**未验证**：全仓无 Prowlarr/FlareSolverr-兼容需求记录（`rg` 0 命中）。②「兼容层只是信封适配」——**过度乐观**，见下 |
| 漏掉什么关键失败场景？ | **`solution.response` 语义**：FlareSolverr 客户端（Prowlarr 等）拿的是**页面内容**（`solution.response`=整页 HTML），不是只拿 cookie。若兼容层只回 cookies 不回 HTML → 对客户端的价值大减（客户端拿 cookie 也不知道怎么用——它期望 FlareSolverr 代发）。所以「drop-in」需要：拿 clearance 后**同进程同出口同 UA 用一次 HTTP 回放**取 status/headers/response 塞进 solution（一次性的、不落盘不缓存——不违反「不存页面内容」）。这引入第二段网络 I/O、响应体大小上限、403 重试与「出口一致性」（求解用 proxy 时回放必须同 proxy——而主项目请求级 proxy 仅 cfsolve 后端支持） |
| 哪里可能过度乐观？ | 「纯增量、零风险」——实际是「兼容协议 + 一次回放 + 会话状态」三件套；且 Prowlarr 不发任何自定义头（参考 PROWLARR.md:10,127-129：Prowlarr 与 CF_AUTH_TOKEN 冲突）→ 主项目 Bearer 鉴权下 Prowlarr 根本连不上，**鉴权策略必须拍板**（Q2）：/v1 走 Bearer（Prowlarr 需用支持头注入的客户端/代理）还是给 /v1 一个「可配置免鉴权/独立 token 白名单」 |
| 是否存在更简单路径？ | A. 只做 `sessions.*` + `request.get(returnOnlyCookies=true)` —— 但这对 Prowlarr 这类「要页面」的客户端没用；B. 不做兼容层，让现有采集器继续用 /solve JSON —— **这仍是默认选项**（用户未表达需求）；C. 先写一份「FlareSolverr 客户端怎么接 /solve」的转换文档 —— 零代码 |
| 六个月后失败最可能由什么导致？ | 没人用（需求未验证）→ 死代码 + 契约维护税；或客户端期望的 response/post/screenshot 语义没对齐被弃用 |
| 最小实验 | **先确认需求**：①用户是否要接 FlareSolverr 客户端生态？（Q1）②若有真实客户端（Prowlarr 实例）则直接试用验证，无则不强做 |

**最终建议**：**先做最小实验（需求确认）再决定实施；若用户确认要，则「缩小范围后实施」——范围 = `GET /` + `POST /v1` 的 `sessions.*` 与 `request.get`（含一次性回放填 solution），`request.post`/screenshot/`returnRawHtml` 显式返回不支持（文案明确）；`returnOnlyCookies` 可用。鉴权按 Q2 拍板。**

---

## 7. 全栈实施方案（针对 P1-1 若获批；其余项仅列原则）

### 7.1 接口层（HTTP API）

- 新增路由（`solver/service.py` 的 `do_GET`/`do_POST` 路由表增加分支）：
  - `GET /` —— **注意**：主项目 `GET /` 已是只读状态页（免鉴权，`service.py:2736-2741`）。FlareSolverr 客户端的 index 探测打的是同一路径 → **冲突**。两种解法：再用 `Accept`/UA 文件分流（不可靠）或只实现 `POST /v1` 并在文档声明「本服务 `GET /` 是状态页而非 FlareSolverr index」（FlareSolverr 客户端会 GET `/` 吗？FlareSolverr 的 `/` 返回 `msg/version/userAgent`；Prowlarr 的 FlareSolverr 测试流程打的是 `POST /v1` 的 `sessions.list`）。→ **拍板点**：`GET /` 不动，靠 `/v1` 兼容（推荐）；文档写明。
  - `POST /v1` —— 与 `/createTask` 同级（在 Bearer 检查**之前**或另设鉴权，看 Q2 拍板——注意 `/createTask` 已先于 Bearer-only 检查，见 `service.py:2781-2790` 的注释）。
- 信封：成功 `{"status":"ok","message":..., "session":..., "solution":{...}, "startTimestamp":…, "endTimestamp":…, "version":"…"}`；错误 HTTP 500 + `{"status":"error","message":"Error: ..."}`（逐字对齐表见附录 B-2）。
- 方法语义沿用主项目既有：`OPTIONS`/`HEAD`/405 契约不变。

### 7.2 后端（业务层）

- 新模块 `solver/flaresolverr_compat.py`：纯函数解析 cmd/payload（可离线单测，风格同 `request.py`）；会话表类（`threading.Lock` + `dict[str, Session]`；TTL 读时过期；**未知 session 抛错**（对齐 FlareSolverr「The session doesn't exist」）；每 session 一把锁串行更新 cookies）。
- `request.get` 流程：入参校验（url SSRF 守卫——直接复调现有守卫入口）→ 内部调用现有 /solve 求解路径（`want=clearance`，route 默认）→ 取 clearance（cookies+UA，含 session 粘性）→ 用标准库 `urllib`（同 UA、同 cookies、代理由请求/后端决定）**一次性回放**目标 URL 取 status/headers/response（响应体大小上限，如 5 MiB）→ 组装 solution。
- `request.post`：默认显式不支持（`status:"error"` + 文案）；
- `returnOnlyCookies`：跳过回放，response/headers 置 null；
- `maxTimeout`：映射到内部 timeout；超时文案逐字；
- 代理：payload 里 `proxy` 若给出 → 现状主项目请求级 proxy 仅 cfsolve 支持（`docs/项目规格.md`）→ 兼容层对带 proxy 请求显式报错（文案给 hint），或透传 /solve 由后端决定。**范围拍板时定**。

### 7.3 数据层

- **无 schema 变更**。会话表仅进程内存（重启即空——与 FlareSolverr 一致：session 本来就是内存态）。缓存复用现有 SqliteStore（域+出口+want 键）。

### 7.4 配置管理

- 不新增默认配置；若 Q2 拍板「/v1 独立 token」则新增 1 个启动参数（如 `--flaresolverr-token`），默认关（= 沿用 Bearer）。

### 7.5 日志与监控

- 复用 `eventlog` 环形缓冲；`/metrics` 增加 `flaresolverr_v1_total{cmd}` 计数（可选）；错误路径沿用 stage/hint 语义映射到 FlareSolverr 文案。

### 7.6 测试策略

- 契约现状测试（新 `tests/test_flaresolverr_compat.py`）：
  - 每个 cmd 的成功信封字段集、错误信封（HTTP 500 + `"Error: "` 前缀）逐字断言；
  - 会话生命周期（create→list→使用→destroy；**未知 session 报错**、TTL 过期、并发 update 不丢 cookie——覆盖参考三缺陷的每一个）；
  - SSRF：/v1 里的 url 同样被守卫拦（私网 403 语义）；
  - `request.get` 的回放段：mock 目标站（httptest 等价 → Python unittest 本地 http server）验证「solution.response = 目标页 HTML」「同 UA 同 cookie」；
  - 超时文案逐字。
- openapi.json 增补 `/v1`（若加）并跑 `scripts/validate-openapi.mjs` 双向核对；`docs/facts.json` 数字若变动走 `validate-docs.mjs --write`。

### 7.7 部署与运维

- 无镜像/依赖变化（零新依赖：标准库 + 现有模块）。Docker/compose 不变。回滚 = revert commit。

### 7.8 产品与用户体验

- 新增 `docs/FlareSolverr兼容.md`（或 API.md 一节）：`curl POST /v1` 示例 × 4（request.get 默认 / returnOnlyCookies / session 流 / 错误形态）；「怎么接 Prowlarr」按参考 `docs/PROWLARR.md` 9 步格式改写为「主项目版」；明示不支持的字段与理由（不是能力缺失，是语义范围）。
- 站点 changelog 按惯例一条。

### 7.9 建议的实施批次与依赖顺序

`B0 审批（Q1/Q2）→ B-P1-1 实施 → 契约测试绿 + openapi/facts 门禁 → 独立 Critic 复审 → 修复复验 → 可选 Prowlarr 冒烟 → 收口`。（只做一批，不并行混批。）

---

## 8. 实施授权状态

- **当前未授权修改源代码。** 本 Phase A 全程只读：主项目零源码/配置/依赖改动（`git status` 仅新增本状态文件 + 用户既有 32 个未跟踪 `.err` 日志未动），参考仓库只读克隆于临时目录。
- 建议优先批准的批次：**B-P1-1（FlareSolverr 服务端兼容层）**——**前提是用户先回答 Q1（是否要这个生态入口）**；若 Q1=否，本轮无实施批次，Phase A 到此终止。
- 每个批次的大致影响范围：B-P1-1 = `solver/service.py`（+2 路由分支，先于/旁路 Bearer 检查按 Q2）+ 新 `solver/flaresolverr_compat.py`（~300 行）+ `docs/openapi.json` + `tests/`（~25 条）+ `docs/API.md` 一节 + 1 篇接入文档。风险等级 **L2**。
- 预计验证方式：契约现状测试（文案逐字）+ openapi 双向核对 + 全量 1466 py 回归 + （可选）Prowlarr 真机冒烟。
- 哪些事项需要单独审批：**Q1 需求确认**（决定是否立项）、**Q2 鉴权策略**（Prowlarr 不发自定义头 vs 主项目 Bearer——拍板免鉴权/独立 token/复用 Bearer）、**P1-1 范围**（request.post / screenshot 是否支持）；任何涉及新依赖或改默认配置的事项另行审批（本方案零新依赖）。
- 未批准前不会进入 Phase B。

---

## 9. 需要用户补充的信息

| # | 问题 | 为什么需要 | 不提供会影响什么 | 可临时假设继续？ | 建议默认 |
|---|---|---|---|---|---|
| Q1 | **是否需要 FlareSolverr 客户端生态接入（Prowlarr 等）？** | 决定 P1-1 是否立项——这是「扩生态」不是「修缺陷」，全仓目前 0 需求记录（`rg prowlarr` 0 命中） | 无法决定是否进 Phase B；无影响（本报告已完整交付） | 可以（假设=不做，保持现状） | **不做**（除非你有真实客户端要接） |
| Q2 | 若 Q1=是：`/v1` 鉴权策略——(a) 复用 Bearer（Prowlarr 不发自定义头，接 Prowlarr 需自加头/代理）(b) 新增 `--flaresolverr-token` 独立参数（默认关）(c) 仅回环/内网免鉴权 | Prowlarr 等 FlareSolverr 客户端**不发任何自定义鉴权头**（参考仓库自己 `docs/PROWLARR.md:10,127-129` 明确写了「Prowlarr 与 CF_AUTH_TOKEN 冲突，直连请不设」）；主项目默认 Bearer 会 401 打回 | P1-1 无法写鉴权分支 | 可以（假设=先复用 Bearer + 文档写明怎么配） | **(b) 独立可选 token 参数，默认关（= 沿用 Bearer 行为）** |
| Q3 | 若 Q1=是：P1-1 范围——`request.get` 是否需要「一次性回放填 `solution.response`」（FlareSolverr 客户端实际要的是页面 HTML，不只是 cookie）？ | 决定 P1-1 的工作量与「不存页面内容」边界：含回放 = 兼容完整；只 returnOnlyCookies = 半兼容 | 范围拍错 = 客户端觉得不好用或做了多余工作 | 可以（假设=含一次性回放，不落盘不缓存） | **含一次性回放（不落盘/不缓存/大小上限），request.post 与 screenshot 显式不支持** |
| Q4 | 是否批准进入 Phase B（实施 B-P1-1）？（审批门本身） | 工作流要求明确批准才能进入实施 | 不批准则停在 Phase A | - | 等 Q1 一起答 |

---

## 附录 A. 参考仓库 88 文件分类盘点

- 根 `*.go` 53 个（23 源 10,661 行 + 30 test 11,228 行）；`cmd/` 4 个 Go（main+test ×2）；`examples/` 2 个 Go。
- `benchmarks/` 9 文件（README/RESULTS.md/run.py/tui.py/report.py/verify_test.py/observer.ts/targets.json/results/latest.json）；`docs/` 4（USAGE/CONFIGURATION/PROWLARR + banner png）。
- 工程：Dockerfile、docker-compose×4、.dockerignore、.gitignore、.github/workflows/publish.yml、.githooks/pre-commit、LICENSE、README.md、go.mod、go.sum。
- 排除：`go.sum`（锁文件）、banner png、`results/latest.json` 正文（4.5k 行原始采样，只摘数字）。

## 附录 B. FlareSolverr 契约文案对齐表（P1-1 的验收清单底稿）

| 面 | 参考值（file:line） |
|---|---|
| 成功信封 | `{"status":"ok","message":…,"version":…,"session":…,"solution":{…},"startTimestamp":…,"endTimestamp":…}`（`flareresolverr.go:192-203`） |
| 错误信封 | 恒 HTTP 500；`{"status":"error","message":"Error: "+msg,"startTimestamp":…,"endTimestamp":…,"version":…}`（`:205-213`） |
| 成功 message | `Challenge solved!` / `Challenge not detected!`（`:406-409`） |
| 超时 message | `Error solving the challenge. Timeout after N seconds.`（`:368-370`） |
| solution 字段 | `url/status/headers/response/cookies/userAgent/screenshot`（`:388-401`）；`returnOnlyCookies` → response/headers 置 null（`:402-405`） |
| `GET /` index | `{msg, version, userAgent}`（`flareresolverr.go:223` handleFlareIndex） |
| 命令 | `sessions.create|list|destroy`、`request.get|post`（`api_types.go:15-21`） |
| 校验文案 | 对齐 FlareSolverr 原文（`flareresolverr.go:256,289,292,296,299`） |
| 会话 TTL | `session_ttl_minutes` 读时过期；0=永不过期（`:315-319`） |
| **反面对照（不要抄）** | 未知 session 自动新建（`:141-143`）→ 应报 `The session doesn't exist`；get/updateCookies 分离加锁（`:319` vs `:380-382`）→ per-session 锁；`s.flares == nil` 无锁（`:239-241`）→ 启动即初始化 |

## 附录 C. Evidence Ledger

| Claim | Evidence | Type | Confidence |
|---|---|---|---|
| 参考仓库 main@dcc416b v3.0.9，浅克隆 88 文件 3.0MB | `git log -1`；`git ls-files | wc -l`；`du -sh` | DIRECT | 高 |
| 参考仓库 MIT | `LICENSE` | DIRECT | 高 |
| 参考仓库 Go 1.27.5 + 7 直接依赖（fiber/httpcloak/foxbridge/fhttp/gorilla/brotli/compress） | `go.mod` | DIRECT | 高 |
| 参考规模：源 10,661 行 / test 11,228 行（cmd 另 2 个 test）/ 193+ Test 函数 | `wc -l`；`grep '^func Test' | wc -l` | DIRECT | 高 |
| 主项目对外无 `/v1` FlareSolverr 兼容 | `solver/service.py:2735-2800` 路由表逐条 + `rg "sessions.create"` 仅 `backends.py:250`（客户端） | DIRECT | 高 |
| 主项目无 mirror/x-hostname | `rg "x-hostname|mirror"` → 仅 captchas/perimeterx 无关词 | DIRECT | 高 |
| 主项目 gocfsolve 回放 = net/http 默认 Transport | `gocfsolve/cfsolve.go:390-405`（defaultReplayClient）、`:737` UA 覆盖 | DIRECT | 高 |
| curl_cffi 仅可选实验依赖 | `requirements.txt:16` 注释 | DIRECT | 高 |
| 主项目版本/测试数/覆盖率 | `docs/facts.json`：v6.9.1 / 1466 py / 91% / 59 go / 54 findings | DIRECT | 高 |
| 主项目单进程串行 + 多进程池 | `docs/项目规格.md` §1；`solver/service.py:805,1397` new_context；`gocfsolve/pool.go:172-364` | DIRECT | 高 |
| 主项目 SSRF 三段守卫 | `solver/service.py:1015-1107,1614-1739` | DIRECT | 高 |
| 主项目 Docker HEALTHCHECK + 非 root + SLIM_FONTS | `Dockerfile:1-130` | DIRECT | 高 |
| 参考 FlareSolverr 兼容层 929 行 / 命令 / 信封 / 3 缺陷 | `flareresolverr.go` 各行（附录 B + 3.1A） | DIRECT | 高 |
| 参考 mirror 用 httpcloak TLS-only + preset 绑浏览器族 | `httpclient.go:23-52,159-167`；`mirror.go:370,465-481` | DIRECT | 高 |
| 参考池：SIGSTOP park / 200-job 回收 / context 隔离 | `browser.go:320-353`；`pool.go:270-289`；`page.go:60-88,233-263` | DIRECT | 高 |
| 参考 challenge 判据（hard block vs 可解 + 体积阈值） | `challenge.go:93-150` | DIRECT | 高 |
| 参考 benchmark 数字（首次 4.9-7.9s、repeat 34-39ms、idle 0.01%） | `benchmarks/RESULTS.md`（参考自报，**未在本机复跑**） | DIRECT(自报)/UNVERIFIED(复跑) | 中 |
| 参考 3 缺陷外还有：relay 无取消传播、inflight map 无界、restart 无限重试 | 子 Agent A §7（`bypasser.go:50,196-199`；`pool.go:313-373`；`relay.go:514`） | DIRECT | 中高 |
| 主项目「三种 TLS 指纹回放均 200」 | `docs/Cloudflare过盾方案可行性侦察报告.md:324` | DIRECT（文档自记实测） | 中 |
| 「用户需要 FlareSolverr 兼容」 | 无任何记录（`rg prowlarr` 0 命中） | UNVERIFIED | — |
| 「mirror 定位与主项目冲突」 | `docs/项目规格.md` §1「不是通用爬虫…不存页面内容」「不是匿名代理池」 | DIRECT + 判断 | 高 |
| P1-1 为 L2 风险 | 新增公共接口但纯增量、可 revert | INFERENCE | 中高 |

## 附录 D. Decisions and Assumptions

**已确认事实**：见附录 C 的 DIRECT 行。
**当前假设**：
- 浅克隆足以完成结构分析（88 文件全在盘；无历史不阻断任何结论）。
- 「单进程串行」是主项目已声明的设计输入（规格 §1），不作为缺陷立项。
**架构决策（本次报告给出）**：
- 状态文件落 `计划书/`（沿项目约定与 Turnstile 先例），命名 `FlareSolverr兼容参考的结果计划指南.md`。
- 只借参考仓库的协议契约/设计思想，不复制 Go 代码（MIT 允许但非必要）。
**被否决的方案及原因**：
- ❌ 把 FlareSolverr 兼容层做成 mirror 代理（x-hostname）——定位冲突（不存页面内容/不代理）且安全面宽。
- ❌ 引入 httpcloak/utls 依赖做 TLS 指纹回放——无瓶颈证据（三种指纹均 200），大依赖无收益。
- ❌ 把浏览器层改成池化并发 —— 跨栈重写，违反「不推翻重写」；多进程池已是等价横向方案。
- ❌ 在 /v1 里支持 `request.post`/screenshot 全套 —— 需求未验证前的过度承诺（6.6 Red Team）。

## 附录 E. Risks and Blockers

| # | 等级 | 风险 | 触发条件 | 影响范围 | 缓解 | 需用户确认 |
|---|---|---|---|---|---|---|
| R1 | 中 | P1-1 需求未验证 → 做出来没人用 | Q1 答「不需要」却已开工 | 全部 P1-1 工作 | 先答 Q1；默认不做 | **是（Q1）** |
| R2 | 低 | `GET /` 与主项目状态页冲突 | 客户端把 `GET /` 当 FlareSolverr index | 兼容层 | 只做 `POST /v1` 兼容并在文档写明；不动 GET / | 记录（已给方案） |
| R3 | 中 | Prowlarr 不发自定义头 → Bearer 401 | 真接 Prowlarr | 兼容层可用性 | Q2 拍板鉴权策略 | **是（Q2）** |
| R4 | 低 | 照抄参考会话缺陷（自动新建/丢 cookie/race） | 实现时照抄 | 正确性 | 契约测试逐条覆盖三缺陷（7.6） | 否 |
| R5 | 低 | `solution.response` 一次性回放触碰「不存页面内容」边界 | P1-1 含回放时 | 定位一致性 | 一次性、不落盘、不缓存、大小上限 | 记录（Q3 确认） |
| R6 | 中 | 参考 benchmark 数字被误当本机实测 | 引用数字到对外材料 | 可信度 | 本报告已标注「参考自报、未复跑」 | 否 |
| R7 | BLOCKER | 无 | — | — | 当前无阻塞：Phase A 已完成，等 Q1 回答 | — |

## 附录 F. Implementation Batches

| 批次 | 目标 | 涉及文件 | 依赖 | 风险 | 回滚 | 状态 |
|---|---|---|---|---|---|---|
| B0 | 用户答 Q1/Q2/Q3/Q4 | - | Phase A | - | - | DONE（2026-12-27：Q1=立项 B-P1-1，Q2=独立 token） |
| B-P1-1 | FlareSolverr `/v1` 兼容层（sessions + request.get 含一次性回放；`GET /` 不动按 R2） | `solver/service.py`（+分支）、`solver/flaresolverr_compat.py`（新）、`docs/openapi.json`、`tests/test_flaresolverr_compat.py`（新）、`docs/API.md`、`docs/FlareSolverr兼容.md`（新） | B0 | L2 | revert 单 commit（纯增量路由，无数据迁移） | DONE（2026-12-27，Phase B 实施 + 验证见文末） |
| B-P2-1 | TLS 指纹回放选项 | `gocfsolve`（选项式 WithReplayClient） | 触发事件 | L2 | 选项不入默认路径 | BLOCKED（触发条件未出现） |

## 附录 G. Validation Matrix（Phase A 自身的验证）

| 要求 | 验证方法 | 实际命令/动作 | 结果 | 证据 |
|---|---|---|---|---|
| 九部分全文落盘 | `wc -l` + 标题检索 | `wc -l 计划书/FlareSolverr兼容参考的结果计划指南.md` | 见文末行数（≥600 行）；§1–§9 标题齐全 | 本文件 |
| 参考仓库全量盘点 | `git ls-files` 计数 + 分类 | `git ls-files | wc -l` → 88；`awk` 目录分类；`wc -l` 行数 | 88/88 文件在盘、23 源 + 30(+2) 测试文件已列 | 附录 A / §1.3 |
| 3 个 Explore 子 Agent 深读 | 逐个返回报告 | 3/3 完成（浏览器池核心 / HTTP API 层 / 工程体系；各带 file:line） | 全返回，无缺失 | Review Findings |
| 主项目零改动 | `git status --short` | 只应有本状态文件为新增；用户 32 个 `.err` 未动 | 待收尾校验（见文末） | 收尾 `git status` 输出 |
| 避让同类分析指南 | `find` + `ls` | `计划书/Turnstile交互参考的结果计划指南.md` 未被修改 | 未动 | §State File Naming |
| 关键缺位判断可复现 | `rg` + 路由表行号 | `rg "x-hostname|sessions.create" solver/`；`sed -n '2735,2800p' solver/service.py` | 符合预期 | §1.1 / 附录 C |
| 证据分级 | 附录 C 类型列 | — | DIRECT/INFERENCE/UNVERIFIED 已标 | 附录 C |

## 附录 H. Review Findings

- **子 Agent 覆盖**：A（浏览器池核心：bypasser/pool/browser/camoufox/page/cdp/challenge/turnstile/httpclient/relay）— 完成；B（HTTP API 层：server/flareresolverr/mirror/cache/response_cache/security/api_types/client/config/trace）— 完成；C（工程体系：docs/benchmarks/cmd/testsuite/CI/Docker/测试分布）— 完成。三报告均带 file:line 证据。
- **协调者交叉抽检**：README、go.mod、LICENSE、Dockerfile、 docker-compose.yml、config.go Version、flareresolverr.go 头部注释、challenge.go、RESULTS.md、publish.yml、.githooks/pre-commit、cmd/testsuite 头注释、benchmarks/verify_test.py 头——与子 Agent 报告一致，无冲突。
- **协调者独立取证**：主项目路由表（service.py:2735-2800）、`rg` 缺位（x-hostname/sessions.create/prowlarr）、facts.json、Dockerfile HEALTHCHECK、方案矩阵/侦察报告 TLS 指纹结论、gocfsolve Do 的 Transport、backends.py FlareSolverrBackend。
- **覆盖限制**：① 浅克隆无 git 历史（不能看演进/blame）；② 参考 benchmark 数字未在本机复跑（UNVERIFIED）；③ 「用户需求」UNVERIFIED（Q1）。
- **未关闭问题**：无未关闭的「本报告证据」级问题；待用户拍板的是 Q1–Q4（产品决策，不是证据缺口）。

## 附录 I. Next Gate

- **下一步动作**：用户回答 Q1（要不要 FlareSolverr 生态入口）与 Q2（鉴权）/Q3（范围）/Q4（是否批准 B-P1-1）；若 Q1=否 → Phase A 终止，本文件归档。（已答复：Q1=立项、Q2=独立 token 参数、Q3=含一次性回放、Q4=批准；见「Phase B 记录」）
- **是否需要用户批准**：**是**（B0 审批门）。
- **需要批准的准确范围**：仅 B-P1-1（见附录 F）；无其他批次。
- **若阻塞，缺少什么**：不阻塞——Phase A 交付完整；Phase B 等 Q1 回答。

---

*Phase A 版状态文件 677 行（2026-12-27 `wc -l` 实测）；终版含 Phase B 记录与收尾记录（2026-12-28）。*

---

## Phase B 记录（2026-12-27，B0 审批已通过）

- **Q1 = 立项（完整 request.get）**：批准 B-P1-1 —— `/v1` 的 `sessions.*` + `request.get`（含一次性回放取页面填 `solution.response`，不落盘不缓存）；`GET /` 不动；L2、零新依赖、纯增量可 revert。
- **Q2 = 独立 token 参数**：新增 `--flaresolverr-token` 启动参数（默认空=沿用 Bearer 行为；设置后 `/v1` 额外接受 `x-auth-token: <该值>`，Bearer 主 token 仍可用）。
- **范围拍板（随 Q1 选项自带）**：`request.post` 与 `screenshot` 显式不支持（error 信封 + 文案）；`returnOnlyCookies` 支持；`session_ttl_minutes` / `proxy` / `cookies` 入参做语义映射。
- **B1 影响分析（实施前）**：改动面 = 新增 `solver/flaresolverr_compat.py`；`solver/service.py`（import 2 处 + Handler 类属性 1 + `do_POST` 1 分支 + `_handle_flare_v1` 等方法 + `Solver.__init__` 挂 `flare_sessions`）；`solver/bootstrap.py`（argparse 1 项 + Handler 注入 1 行）；`docs/openapi.json`（+`/v1` path）；`docs/API.md`（+一节）；新 `docs/FlareSolverr兼容.md`；新 `tests/test_flaresolverr_compat.py`；`CHANGELOG.md`；`docs/facts.json`（测试数，由 validate-docs --write 重测）。无 schema 变更、无新依赖、无默认配置改动。
- **B2 兼容性影响**：纯增量——既有 /solve /createTask 等路由与行为逐字不变；`Handler` 新类属性默认空串（= Bearer 行为）。
- **回滚**：单 commit revert 即可（无持久化数据）。
- **验证计划**：新契约测试 + 既有全量 pytest 回归 + `node scripts/validate-openapi.mjs` + `node scripts/validate-docs.mjs` + ruff（改动文件）。

### B-P1-1 实施与验证记录（2026-12-27，DONE）

**交付文件**
- 新增 `solver/flaresolverr_compat.py`：协议常量/信封/`proxy_to_str`/`cookie_header_for`/`solution_cookies`/`FlareSessionStore`（纯 stdlib；一把锁、TTL 读时过期、cookie 合并写）。
- 修改 `solver/service.py`（3860 行）：import（两分支）+ `Solver.flare_sessions` + `Handler.flaresolverr_token` + `do_POST` 的 `/v1` 分支 + `_authorized_flare` / `_handle_flare_v1` / `_flare_sessions` / `_flare_request_get` / `_flare_replay`；`_flare_replay` 复用 `probe._read_bounded`（墙钟 deadline）与 `request.validate_request_proxy`；`_flare_request_get` 含无盾站点探测（见「真机 Prowlarr 冒烟」）。
- 修改 `solver/bootstrap.py`：`--flaresolverr-token`（env `CF_FLARESOLVERR_TOKEN`）+ `Handler.flaresolverr_token` 注入。
- 新增 `tests/test_flaresolverr_compat.py`：37 用例（纯函数 13 + HTTP 契约/治理 24）。
- `docs/openapi.json`：`/v1` 操作 + `components.securitySchemes.flareTokenAuth`（apiKey, `x-auth-token`）+ `/v1` security 二选一。
- `docs/API.md`：新增「FlareSolverr 兼容层：`POST /v1`」一节；SSRF 披露节补 /v1 回放口径。新增 `docs/FlareSolverr兼容.md`。`CHANGELOG.md` Unreleased 条目。
- 数字锚点：`docs/facts.json` python_tests 1466→**1503**、service_py_lines 3454→**3860**、_measured_at 2026-12-28；`README.md` / `docs/00-索引.md` / `test_ledger.md` / `docs/项目规格.md` / `docs/站点-四类验收流水线.md` / `site/data/benchmarks.ts` 同步（1503 / 3860 / 1495 passed + 8 skipped，.venv Python 3.13.12）。
- 复审证据：`evidence/code-review-flaresolverr.md`、`-docs.md`、`-round2-solver.md`、`-round2-tests.md`、`-round3-solver.md`、`-round4-solver.md`；冒烟证据：`evidence/flaresolverr-prowlarr-smoke.md`（结果见下）。

**Validation Matrix（全部实测）**
| 验证 | 命令 | 结果 |
|---|---|---|
| 新增契约测试 | `python -m pytest tests/test_flaresolverr_compat.py -q` | 37 passed（7.29s） |
| 全量回归 | `python -m pytest tests/ -q` | 1495 passed, 8 skipped（233.29s；.venv Python 3.13.12） |
| 回归子集（6 文件） | `python -m pytest tests/test_flaresolverr_compat.py tests/test_service.py tests/test_compat.py tests/test_auth_matrix.py tests/test_bootstrap.py tests/test_observability.py -q` | 282 passed（51.36s） |
| OpenAPI 双向 | `node scripts/validate-openapi.mjs` | ✅ 15 个操作一致（含 `/v1`、`flareTokenAuth`） |
| 文档数字锚点 | `node scripts/validate-docs.mjs` | ✅ 13 处一致（python_tests 1503 / service_py_lines 3860） |
| 文档命令对账 | `node scripts/validate-doc-commands.mjs` | ✅ 21 份文档 / 20 子命令 |
| 站点内容一致性 | `cd site && npm run test:content` | 24 pass / 0 fail |
| ruff | `python -m ruff check solver/flaresolverr_compat.py solver/service.py solver/bootstrap.py tests/test_flaresolverr_compat.py` | All checks passed |
| compileall | `python -m compileall -q solver/flaresolverr_compat.py solver/service.py tests/test_flaresolverr_compat.py` | OK |
| 仓库卫生 | `uv run python scripts/check_repo_hygiene.py` | OK（1216 跟踪文件无运行产物） |

**独立复审（`scripts/review_diff.py` → `claude -p`；全离线读 diff，无工具）**
- **Round 1 — 代码（solver+tests，42,786B，269s）：VERDICT FAIL**。1×P1 + 6×P2，全部处置：
  - P1 回放不吃 proxy → 把 proxy 传入 `_flare_replay`，http:// 代理走 `_ForcedProxy`（覆写 `proxy_open` 跳过 `proxy_bypass()`：Windows 注册表代理例外/env no_proxy 会把显式出口悄悄改回直连）；补代理服务器级测试（求解 router 透传 + 回放经代理 + 目标站不被直连）。
  - P2 跨 host 重定向外带 Cookie → `redirect_request` 按新 host 重算 Cookie；补 `localhost` 跨域测试。
  - P2 会话 cookie 整表覆盖 / 过期条目未清 → `update` 改合并写（(name,domain) 覆盖）、`_purge_locked` 统一读时过期；补 store 合并/过期测试。
  - P2 maxTimeout 双倍预算 → `deadline` 总预算（求解+回放共用），缺省 maxTimeout=60000ms（上游一致）。
  - P2 HTTPError 未 close、proxy 凭据未 percent-encode、缺 proxy/timeout 测试、SSRF 断言过松 → 逐条修；补 `test_request_get_timeout_maps_to_flaresolverr_message` 等。
  - 顺带发现并修正：超时信封 message 应为 `Error: Error solving the challenge. Timeout after N seconds.`（参考仓 `flareresolverr_test.go:313` 逐字佐证；此前丢/错前缀）。
- **Round 1 — 文档（docs+CHANGELOG+README+ledger+benchmarks，27,280B，146s）：VERDICT FAIL**。1×P1 是**范围假象**（文档-only diff 不含 solver/tests，审阅者看不到实现；实现由代码轮单独审）；1×P2 OpenAPI 未声明 `x-auth-token` → 加 `flareTokenAuth` apiKey scheme，`/v1` security 改为 bearerAuth/flareTokenAuth 二选一。
- **Round 2（拆分重跑）**：
  - solver-only（30,584B，654s）：**FAIL**。1×P1（DNS rebinding TOCTOU：守卫解析与连接解析分离；代理时解析在代理侧）+ 7×P2。处置：
    - P1 → 直连回放（无显式 proxy 且系统/环境代理都没配）校验**实际对端 IP** 为公网（同 `solver/client.py:121 validate_connected_peer`；`--allow-private-hosts` 跳过），补 `test_request_get_replay_peer_must_be_public_when_direct`；经代理的解析侧窗口与 `docs/API.md` SSRF 披露节已记录的残留风险同级（已在该节补 /v1 回放口径）。
    - P2 修：socks5/https 代理只用于求解——要回放时**求解前**拒（fail fast，不白解一次）；会话 cookie/UA 无新鲜值时兜底；`_ForcedProxy` 只处理 http:// 代理（删掉会造成 CONNECT 自指的重派发分支）；request `cookies` 控制字符校验（FlareError）；响应体读取复用 `probe._read_bounded`（墙钟 deadline、分块）+ 成功路径 finally close + `http.client.HTTPException`→TRANSPORT；会话表无条数上限不修（操作者自身调用、进程内小对象、重启即清）→ 记入 Limitations。
  - tests-only（26,231B，470s）：**PASS**；7×P2 测试建议，采纳 4 条：错误 Bearer 必须 401、`_post_v1` 用 `ProxyHandler({})` 不走环境代理、timeout 测试断言传入求解的 timeout==5.0、合并测试 docstring 改准；其余（严格模式私网重定向测试、中文文案耦合、Handler 类属性夹具）记录不改（与 Round 1 的「断言精确 SSRF 文案」要求冲突/离线不可达）。
- **Round 3（solver-only，33,166B，592.5s）：VERDICT FAIL**（1×P1 + 5×P2 + 1×范围假象），全部处置：
  - P1 `_check_peer(e)` 对 HTTPError 的取 socket 路径不存在（实测 `e.fp` 是 `http.client.HTTPResponse`，socket 在 `e.fp.fp.raw._sock`，`e.fp.raw` 无属性）→ AttributeError 被吞、fail open，4xx/5xx 响应可泄露内网内容。修：两种形状都解（成功 `fp.raw._sock`；HTTPError `fp.fp.raw._sock`），直连取不到对端地址 → **fail closed**（`无法确认回放对端地址，已拒绝`）；补 `test_request_get_replay_peer_check_covers_http_error`、`test_request_get_http_error_is_valid_solution`。
  - P2-1 无 domain 的 cookie 在跨 host 重定向时仍外带 → `cookie_header_for(..., include_domainless=)`：`_cookie_for` 仅对原始 host 放行；补单测两条断言。
  - P2-2 `solution.url` 重定向后不更新 → `_flare_replay` 返回 `final_url`（`resp.geturl()` / `e.geturl()`，实测均可用）；跨 host 测试断言最终 URL。
  - P2-3 非法 proxy 在 `ensure` 之后才校验（留空会话）、隐式新建会话不继承请求 proxy → 先 `validate_request_proxy` 再 ensure；`ensure(..., proxy=)` 新建时写入；补 `test_request_get_bad_proxy_leaves_no_ghost_session`、`test_request_get_implicit_session_inherits_request_proxy`、`test_session_store_ensure_proxy_only_on_create`。
  - P2-4 `remaining <= 0` 判断在 `returnOnlyCookies` 分支之前 → 挪进回放分支内；**不采纳**给回放另加预算（保持 maxTimeout 总预算语义，与 Round 1 决策一致）。
  - P2-5 会话表无上限 → `MAX_SESSIONS = 512`（create/ensure 超限 `FlareError("Too many sessions (max 512)")`）；默认 TTL 维持 0=不过期；补 `test_session_store_caps_session_count`。
  - P2-6 "no tests" 系范围假象（本轮只喂 solver 目录 diff；35 用例在 `tests/`，tests-only 轮已 PASS）。
  - 复审到第 3 轮上限；Round 4 由用户拍板追加（见下）。
- **Round 4（solver-only，35,481B，1222.4s）：VERDICT PASS**（0×P0/P1 + 6×P2）。P2 处置：
  - 通用 `except Exception` 缺 `flare_v1` 事件 → 补 `_log(event="flare_v1", ok=False, reason=type(e).__name__)`。
  - `returnOnlyCookies` 字符串 `"false"` 为真 → 不改：与上游 FlareSolverr（Python 真值语义）一致，Prowlarr 发真布尔。
  - 5 MiB 截断仍返回 200 → 文档已披露（Limitations），不改。
  - 对端 IP 校验只看最终响应（重定向中间跳不校验；`direct_only` 以 `getproxies()` 非空为准）→ 记录为残留，同 `docs/API.md` SSRF 披露节。
  - 回放的 Set-Cookie 不回填会话 → 记录（会话 cookie 快照来自求解结果）。
  - "no tests" → 范围假象（tests 不在本 diff；37 用例在 `tests/test_flaresolverr_compat.py`）。

**真机 Prowlarr 冒烟（2026-12-28）**——证据 `evidence/flaresolverr-prowlarr-smoke.md`
- 环境：Prowlarr 3.2.1.5871（`linuxserver/prowlarr:latest` 容器）+ 本服务真实进程（camoufox，`--no-auth`，8878），`host.docker.internal` 互通。
- 首轮失败（真实语义缺口）：`POST /api/v1/indexerproxy/test`（Test）→ 500 `Error: 60s 内未取得 cf_clearance`。根因：Prowlarr `FlareSolverr.Test()` 打 `https://prowlarr.servarr.com/v1/ping`（`ProwlarrCloudRequestBuilder` Services=`https://prowlarr.servarr.com/v1/` + `/ping`）——无盾页面；旧 `request.get` 一律求解等 cf_clearance。
- 修复：`_flare_request_get` 增加探测（`_probe_for_route` + `route_decide(det, "auto")`，与 `/solve route=auto` 同一套）：无盾（`ROUTE_SKIP`）→ 不求解、直接回放返回页面；不支持防护（`ROUTE_REJECT`）→ 立即 error 信封。只在「无 proxy 且要回放」时探测（有 proxy 时探测会绕过代理直连目标，破坏同出口承诺；`returnOnlyCookies` 不需要页面）。补 `test_request_get_unprotected_target_returns_page_without_solving`、`test_request_get_unsupported_protection_returns_error_envelope`；fixture 目标站加 `Set-Cookie: __cf_bm` 使其在探测下仍判为有盾（既有 35 用例语义不变）；`docs/API.md`、`docs/FlareSolverr兼容.md`、`docs/openapi.json`、`CHANGELOG.md` 同步。
- 修复后：Proxy Test 200 `{}`（`flare_v1 ok=true ms=2459`）；加 tag + enable 后建 1337x 索引器 201、Indexer Test 200 `{}`（`ms=30497` 真实求解）、`/api/v1/search` 返回 80 条（`ms=1202`）。服务端 5 条 `flare_v1` 事件全 `ok=true`。
- 清理：`docker rm -f prowlarr-smoke`、`POST /shutdown`。
- 备注：Prowlarr 3.x 的 FlareSolverr 代理只有 Host / Request Timeout 两字段（无自定义头）→ 冒烟用 `--no-auth`，鉴权路径由契约测试覆盖；`IndexerHttpClient.GetProxies` 按 `indexer.Tags ∩ proxy.Tags` 选代理（已保存的无 tag 索引器不会用代理；新建校验 `Id==0` 无匹配时回退到 FlareSolverr）。

**Limitations / 已知边界**
- `request.post` 显式不支持（error 信封）；`screenshot` 恒 null；`returnRawHtml`/`waitInSeconds` 等杂项字段接受但忽略。
- 回放是一次性 GET：5 MiB 截断、`_read_bounded` 到 deadline 可返回已读部分；仅 `http://` 代理可回放（socks5/https 代理只在 `returnOnlyCookies:true` 时用于求解）。
- 会话表进程内内存，上限 512 条；`session_ttl_minutes` 0=不过期；cookie/UA 快照为合并存 + 无新鲜值兜底（求解每次仍走 router/cache 链路）。
- DNS rebinding：直连已加对端 IP 校验（4xx/5xx 同样校验，取不到对端 fail closed）；经代理时残留窗口同 `docs/API.md` SSRF 披露节。
- 真机 Prowlarr 冒烟已过（见上「真机 Prowlarr 冒烟」）；其余用例为离线 fixture。
- Round 4 遗留 P2（不阻塞）：对端 IP 校验只看最终响应（重定向中间跳不校验；`direct_only` 以 `getproxies()` 非空为准，代理例外绕过时跳过）；回放的 Set-Cookie 不回填会话；5 MiB 截断仍返回 200（文档已披露）。

**Next Gate**：无待决项 —— 见下节「从当前状态到全部完成：收尾记录（2026-12-28，全部 DONE）」。

### 从当前状态到全部完成：收尾记录（2026-12-28，全部 DONE）

**「全部完成」判定**：无未关闭 P0/P1 + 改动已落地（commit）+ 全部门禁绿。四个收尾动作（用户 2026-12-28 拍板）全部完成：

| # | 动作 | 拍板 | 结果 |
|---|---|---|---|
| 1 | 收尾 commit | 直接 commit 到 master（单 commit，不 push） | DONE：`feat(flaresolverr): POST /v1 server-side compat layer (B-P1-1)`；`git status --short` 只剩用户原有 `solver_*.err` |
| 2 | 真机冒烟 | Prowlarr 容器真机冒烟 | DONE：Proxy Test 200 → 1337x 索引器 201 → Indexer Test 200 → 搜索 80 条（见上「真机 Prowlarr 冒烟」；期间发现并修复无盾站点语义缺口） |
| 3 | 第 4 轮复审 | 再跑一轮 solver-only | DONE：VERDICT PASS（见上 Round 4；6×P2 已处置） |
| 4 | B-P2-1（TLS 指纹回放） | 维持 BLOCKED | 触发条件：出现「同 cookie+UA+出口 默认 Transport 403、换指纹 200」的实测样本；不占交付时间 |

收尾后状态：B-P1-1 完结；无待批准批次；无未关闭 P0/P1。

### 下一步怎么做（2026-12-28 终版）

- **无待办**：B-P1-1 已完结、已 commit（`5c4431d`，master，未 push）；无待批准批次、无未关闭 P0/P1。
- **条件触发项（唯一）**：B-P2-1 —— 出现「同 cookie+UA+出口 默认 Transport 403、换指纹 200」的实测样本时，按 §6.3 立项（gocfsolve TLS 指纹回放选项，L2，选项式不默认生效）。
- **可选取舍**（不与收尾冲突）：① push 到 origin/master；② 本状态文件按前两份参考对标指南先例归档到 `plans/archive/` 并删除原件；③ 向 `计划书/CF-Bypass-Research-项目总状态与待办清单.md`（唯一状态源）与 `workflow_status.md` 补记 B-P1-1 收尾。
- **复验命令**：`pytest tests/test_flaresolverr_compat.py -q`（37 passed）｜ `node scripts/validate-openapi.mjs`（15 操作）｜ `node scripts/validate-docs.mjs`（13 处）。
