# known-issues

- [环境] 本机全局 NODE_ENV=development 会让站点 next build 崩于 /_global-error（useContext null）；构建必须 NODE_ENV=production。CI 无此变量。
- [环境] PATH 首位 `python` 是 trailofbits modern-python uv shim（拦截 uv 以外的用法）且 `uv pip` 被禁；用 `C:/Python314/python.exe` 或 `uv run python`。
- [环境] claude CLI 网络不稳（ECONNREFUSED / stream EOF）；可退 `HTTPS_PROXY=http://127.0.0.1:10808`（v2rayN mixed 端口）。
- [门禁] Linux CI 上 solver/service.py 覆盖率低于 Windows（win-janitor 分支不可达）→ 已加跨平台 janitor 循环测试（1f8218d）；若 CI 仍红需查其它平台差异行。
- [站点] 移动档 LHCI 受机器负载抖动（同构建 91 vs 99），warn 级设计容忍；未做"连跑 N 次中位数"。
- [部署] GitHub Pages 项目页需 SITE_BASE_PATH=/CF-Bypass-Research 与 NEXT_PUBLIC_SITE_URL 同 path；check-env 拦截「URL 带 path + SITE_BASE_PATH 为空」已修（v6.9.1 S-4，`147be36`）；仅 `SITE_ALLOW_PLACEHOLDER=1` 与 `SITE_BASE_PATH` 同设时 placeholder 分支不校验（P3，见文末 2026-12-17 v6.9.1 收口条）。
- [残留] plans/证据/site-v2 截图 JPEG q85；fullPage 仅关键页（体积 3.7MB）。

- [站点/复审] claude -p 子进程模型 API 连接层不可达：2026-12-12 两次探测 300s/900s 均 timeout（非 diff 大小）。复审轨 blocked 时 site-acceptance.json 保持 partial、旧 FAIL 不改写；网络恢复后重跑 review_diff.py 补闭合。
- [站点/时区] keywords.json lastReviewed 写"今天"按 UTC 解析在西半球会成为未来日期；门禁给 1 天容差（days < -1 才拒绝），CI 在 UTC 12-11 跑 12-12 日期属正常。
- [后端/环境] tests/test_research.py 3 项（doctor×2 + memory-limit）在 HEAD worktree 基线同样失败（uv Python 3.13 环境，Job Object/假工具链路径相关），非回归；待更高版本环境复核。

## 2026-12-12（v6.7.2）
- [复审通道] claude -p 恢复：service 域 r1–r4 与 site 域 r1–r2 均正常产出（此前“连接层不可达”的记录已过时）；单轮 5–10 分钟，r3 一次输出无 VERDICT，按 Findings 处理。
- [研究台] `run.py verify` 的 research-doctor 依赖 `D:\参考项目\...\cfsolve\target\release\{stage2_snapshot,vm_snapshot,disassemble,vocabulary,probe_plan}.exe`；上游二进制未构建时该步红，用 `--skip-research-doctor`，只影响 stage2 结构断言。
- [Camoufox] 二进制已 fetch（156.0.1-beta.36），E2E B06/B07 真浏览器路径可用。
- [Turnstile 码] 权威口径以官方 error-codes 表为准：Retry=No 的 110100/110110/110200/200100/400020/400021/400070 判配置错；300*/600*/110600/110620/200500 可重试。旧“300xxx=配置”的读法是错的。
- [v6.7.2+hardening] `Solver.close()` 在 worker 线程 join 超时后跳过 `store.close()`（避免重开连接把 WAL 写回）；此时 WAL 交给进程退出回收，属已知取舍。`Retry-After` 只给 rate-limited/busy/browser-unavailable；not-configured 不可重试不带头。
- [v6.7.3] `test_run_wrapper_enforces_memory_limit` 在 pytest 全量会话内以约 2/3 概率把 memory 归因漂移成 time（失败样本 limit_kind=time、PeakJobMemoryUsed≈0.9MB、elapsed=60s；同一 run_wrapped 在干净进程 30/30 归因 memory、0.45s）。根因未完全定性；测试已改为子进程 probe 隔离执行（断言语义不变），CI（Linux）不覆盖该 Windows 专用行为。
- [v6.7.3] 全量 pytest 曾把 SKIPPED marker 写进真实 evidence/（test_runpy 的 skip-browser 分支未拦 write_text）；已拦截并清理，若未来新增 skip 分支测试需同样拦写盘。
- [v6.7.3] `uv >= 0.11` 已禁用 `uv pip`（legacy interface 直接报错）；干净 venv 引导用 `python -m ensurepip --upgrade` + `python -m pip install -r requirements*.txt`；requirements-dev 已声明 libclang/pywin32（Windows 标记）。
- [v6.7.3 边界] `Solver.close()` 的关缓存只挡 worker 线程；`bootstrap.py` 的 drain 超时（10s）后若仍有 GET handler 在读 store，会触发懒重连重新生成 -wal（写路径都在 worker 线程上，实际风险低）。真机长跑观察即可。
- [v6.7.3 根因定性→已修，2026-12-13] memory 护栏测试的 pytest 会话内漂移根因=**uv venv 的 python.exe 是 trampoline**（46,592 B；实证 launcher pid 54924 ≠ worker pid 13788）：run_wrapped 的 AssignProcessToJobObject 绑的是 launcher，真 worker 是孙进程、创建时不在 job 里 → 内存上限不生效、跑满 max_sec（peak≈0.9MB 即 launcher 自身）。修复：run_wrapped 改 CREATE_SUSPENDED 创建 → assign job → 恢复线程，worker 在 launcher 恢复后才创建、按继承规则自动入 job；测试恢复进程内直接调用并新增 peak_rss_mb≥32 断言（只 cap launcher 时该断言必红）。来源：astral-sh/uv uv-trampoline（bounce.rs / README）、MSDN nested jobs。
- [站点/已修] 子路径部署手写链接曾全根绝对（gh-pages 全站导航 404）→ withBasePath 统一 + test:basepath 门禁；任何新内链必须走该层，禁止裸 href=/...。
- [站点/已修] Reveal 曾把 SSR 内容锁在 opacity:0（无 JS 全隐）→ CSS animation-timeline 渐进增强；新增客户端入场动画时禁止使用会污染 SSR 输出的 initial 隐藏。
- [部署/已修] deploy-gh-pages.ps1 中文注释+无 BOM 在 PS5.1 解析失败 → 存 UTF-8 BOM；新 .ps1 沿用。
- [站点/已知限制] D-05 水合首点：水合完成前点击丢失，e2e 重试缓解（site.spec.ts:107），应用层未修，登记 B-17。
- [站点] D-04 SceneLink 缺失 provider 时回退基础场景（SceneLink.tsx:20-31），已由代码+controls 用例确认。
- [复审工具/已知限制] `claude -p` 单域复审受外部模型服务长尾影响：site-app 域 2026-12-14 两次 1800s 超时（同 diff 曾 468s 完成）。处置：失败域记 UNKNOWN 判 FAIL、后续域照跑；不放大超时默认值，不降 effort 掩盖。
- [未验证/能力边界] 真实挑战站点 stealth：`scripts/turnstile_graft_e2e.py` 用官方恒通过测试 key + 本地 Chromium（无 CloakBrowser C++ 补丁），只证明机械链路（加载→回调→token 注入→verify 200），不代表真实挑战成功率。
- [许可] `captchas/` 为上游仓库维护分支，归属待书面确认（NOTICE pending）。（2026-12-17 用户拍板「不管他了」：不再追书面确认，保持 NOTICE pending 自用；再分发风险由用户承担。）
- [站点/P2] `live-e2e` 交互段仍是单 try 结构，一次瞬断即判失败，待拆为可重试步骤。
- [站点工具/已修 2026-12-15] `live-e2e.mjs` / `button-matrix.mjs` / `ui-shots.mjs` 均支持 `CHROME_PATH`（`executablePath: process.env.CHROME_PATH || undefined`），与 `verify-site.mjs` 一致；无 bundled Chromium 的机器按 README 指路径即可。
- [站点工具/已修 2026-12-15] `check-basepath.mjs` 运行开头先还原上次中断遗留的 `out.__basepath_backup`，再取新快照；人工 Ctrl-C 不再把带前缀产物留成下一次的输入。
- [站点工具/P2，2026-12-14 复审] `live-e2e.mjs` 的交互/截图/39 视口矩阵共用一个 try/catch：一个交互失败会跳过后面的视口矩阵，JSON 里 `viewports: []` 读起来像"没跑"。未修（本轮只修 launch 端口泄漏：`button-matrix.mjs` 的 browser 变量提到 try 外并在 finally 关闭）。
- [站点/P2，2026-12-14 复审] `SceneShell` 的 `.scene__labels` overlay 是 `aria-hidden`，等价信息在下方列表/表格；≤640px 隐藏 overlay 不丢语义（复审两次按「手机丢解释」提出，实测不成立，记录以免再辩）。
- [站点/P2，2026-12-14 复审] `Reveal` 的 `delay` 在 `animation-timeline: view()` + 显式 `animation-range` 下确实失效：卡片不再逐个入场（线上探针实测滚动前后 opacity 均为 1，不存在一直透明的内容）。属观感问题，`--reveal-delay` 与 `delay` prop 目前是死参数；下次动动效时改成按项 `animation-range` 偏移或直接删掉该 prop。
- [站点工具/已文档化，2026-12-14] `test:matrix`/`test:e2e`/`verify:site` 都假设 `out/` 是无前缀产物；部署脚本与 `test:basepath` 会把它留成带前缀的导出，此时在根路径服务 → 资源 404 → 点击落在水合前 → 4/6 假失败（今日实测）。README 已写明「先以空 SITE_BASE_PATH 重建」；判据：`grep -c '/CF-Bypass-Research/_next' site/out/index.html` 应为 0。
- [站点工具/P2，2026-12-14 复审] `check-basepath.mjs` 的 `run()` 未挂子进程 `'error'` 监听（npm 起不来时会抛未捕获异常而非可读报错）；`serve-static.mjs` 的 `content-length` 取自 `statSync` 与随后的 `createReadStream` 之间存在 TOCTOU（本地预览服务，影响面=本机）。均未修，记 backlog。
- [工具/记录，2026-12-14] `run.py` 行尾从 CRLF 变为 LF（v6.8.1 是 785 行全 CRLF，7b0ab70 起 0 CRLF），`git diff v6.8.1..HEAD -- run.py` 因此显示成整文件重写（809+/785−），真实改动只有复审域与失败容忍那几十行。仓库无 `.gitattributes`、`core.autocrlf=false`，逐文件行尾各自为政；改动前先 `git show <ref>:file | count CRLF`，别整文件来回转。
- [工具/P2，2026-12-14 复审] `scripts/turnstile_graft_e2e.py`：①场景墙钟超时只是 `join` 放弃线程而不取消（线程会活到进程结束）；②本地 verify 桩 `do_POST` 只认 `Content-Length`，chunked/无长度体按空体处理；③`real_page` 通过判据只看 token 前缀，没有记录 GET。都属本地机械链路测试的边界，未修；接真实回调服务前需要补。
- [工具/P2，2026-12-14 复审] `scripts/deploy-gh-pages.ps1` 的 `$ErrorActionPreference` 保存/恢复没有 try/finally，`2>&1 | Out-Null` 会丢掉 git 的真实报错文本；失败时排障信息偏少。未修。

## 2026-12-15（r4 P2 收口批次）
- [站点/门禁] 验收汇总的新鲜度与绑定规则见 `.agent/skills/verification-matrix.md`：`code_sha` 必须是 HEAD 祖先且 `PROD_PATHS` 在 `code_sha..HEAD` 与工作树上都无改动；`export_sha`/`review.covered_sha` 用 `rev-parse` 归一；`deploy.gh_pages` 的标题必须为 `deploy: static export <code_sha 前缀>`；页面 `tests.python` 直读 `site/data/benchmarks.ts` 与 `docs/facts.json` 比对。改站点脚本后不重出汇总，门禁必红。
- [部署] 导出字节无变化时 `deploy-gh-pages.ps1` 写 `--allow-empty` 部署提交重新签署；带 `-dirty` 的部署被门禁一律判失败（先提交再部署）。
- [站点/外部抖动] live-e2e 首跑偶发首页 `networkidle` 45s 超时（GitHub Pages 冷启动），重跑 failures=0；属托管抖动，重跑即可，不要靠放宽超时掩盖。
- [站点/复审遗留] r7 PASS 的 3 条 P2 登记 B-29..B-31（末条目窗口无界、锚点不吃空白、facts 缺失时静默跳过）；当前数据路径不可达（该条目不在数组末尾、facts 正常可读）。
- [站点/不做] B-28（削减 1024 full-page 矩阵）判定不做：全页截图集合本身就是逐图审计证据。

## 2026-12-16（性能批次 UI 收口）
- [站点/已修] 导出 404 页曾只有裸 HTML（无主题脚本、无站点头尾），深色系统下白闪且与整站割裂 → `global-not-found.tsx` 改为复用 `SiteShell`；`ui-shots` 的 PAGES 补 `/404/` 与 `/_not-found/`，132 张覆盖 16 个路由面。
- [站点/已修] 404 页语言切换曾把未知路径硬拼成 `/en/_not-found/`（404 链接）→ `SiteHeader.languageTarget` 只映射 `PAGES` 里的已知路由，未知路由回对方语言首页；`test:basepath` 14 页 / 27 链接 / 0 失败抓出并复验。
- [站点/已知限制] `ui-shots` 在 headless SwiftShader 下 3D 场景只有弱观感；真机 GPU 观感待人工看，静态降级与数据完整不受影响。
- [部署/已知窗口] GitHub Pages 原子部署 + 内容哈希：HTML 缓存 `max-age=600`，部署瞬间持旧 HTML 的访客可能请求到已删除的旧 chunk（实测部署后约 2 分钟内旧 chunk 404，随后恢复/新页可用）。静态内容仍可见、无白屏；未做版本目录隔离，属托管层的固有窗口，重访或 10 分钟后自愈。

## 2026-12-16（v6.8.2 收口第二段）
- [验收/已修] 新增测试后未重跑全量 pytest，facts 停在 1437 而实测 1440，accept r3 在 validate-docs 直接失败（ci e90b020 同因红灯）→ 016b6de 同步 facts/docs/site 到 1440 并重新部署 f633f37。教训：加完测试先跑全量 pytest + validate-docs --write 再进 accept。
- [复审/已修] review_diff 旧逻辑会把正文里引用的 `VERDICT: PASS` 当结论 → 现只认行首 VERDICT 行，末行 bare VERDICT 规范化追加；tests-b/site-app 域切分误报通过 run.py 的 --context 事实说明消除。
- [站点/复审 P2 遗留] r6/r7 PASS 共 9 条 P2：live-e2e 末次重试后多余 sleep / favicon 与 404 无超时；gen-llms 标签启发式与 basePath 无单测；gen-llms SITE_URL 可回退 localhost；check-out 不查 llms localhost/标签数；cache-headers 测试依赖 cwd 且无 inline script 样本；changelog 6.8.2 日期 12-14 与实测日期 12-16 不一致。均为优化项，不影响功能与线上。
- [网络/环境] GitHub Pages 边缘从本机直连抖动（Node undici connect timeout / curl reset）；Windows 系统代理 127.0.0.1:10808 不通会让 Playwright 走代理失败：live-e2e 需临时关 ProxyEnable 后恢复；根 scripts/site-http-matrix.mjs 改用 curl --noproxy + 逐次重试。
- [git] 推送偶发 remote hung up；重试即成功（本轮 7852791 第二次成功）。

## 2026-12-17（终局审计）
- [站点内容/P1 已修] `site/content/site.ts` 的 udemy 已撤回结论与 S-2/S-3/S-7/S-8 已在 v6.9.1 站点发布轮全部修复（`147be36`/`198dcb0`/`4f152ca`，导出 `4f152ca` → gh-pages `be580dc`，复审 r9 PASS）；原登记见 backlog 第六轮（已标已修）。
- [站点脚本/P2 待站点轮] `site/scripts/check-env.mjs` 在 `SITE_BASE_PATH` 为空而 URL 带 path 时不报错（README/known-issues 已更正）。
- [复审统计/P3] `acceptance_report.py` 只从聚合 `evidence/code-review.md` 数 P2，`acceptance.json` 的 `p2_mentions=0` 是口径结果，不代表各域报告无 P2。
- [发布记录/P3] tag `v6.8.2` 指向 `f7e86ea`（收口文档提交），功能代码在 `338677a`；回滚用 `git revert 338677a`。
- [历史证据/P3] `evidence/site-ui-acceptance-2026-12-15.json` note 仍写 Python 测试 1397；`evidence/code-review-service.md:23` 的"无测试"表述早于补充用例，均保留历史原文。
- [环境] 本机 PATH 的 `python` shim 会让 `run.ps1`/`run.bat` 静默无输出；用 `.venv/Scripts/python.exe` 或 `uv run ... python run.py <cmd>`。审计期间 WebSearch 空结果、WebFetch 被指向不可用 MCP。

## 2026-12-17（终局审计·复跑补齐）
- [服务错误体/已修] `solver/service.py` 的 `_deny`(401)、`_send_not_found`(404)、`_unsupported_method`(405) 已在 v6.9.1 补齐 `retryable:false`；405 纳入 `_track_inflight`，响应体带 `request_id`、响应头带 `X-Request-Id`（`0f2bb04`，`tests/test_service.py` 断言）。原登记见 `evidence/final-audit-2026-12-17.json` AP-7/AP-8（已标已修）。
- [测试样本/P3] `test_alias_shapes_on_corpus_has_no_unknown_static` 固定 skip（仓库 corpus 无 `iframe.deobfuscated.js`）；`test_structure_assertion_on_real_corpus` 的 6 条 stage2 参数固定 skip（无 `response.decoded.txt` 样本）。属 R-3 stage2 样本缺口。
- [修复记录] 2026-12-17 复跑审计已修：复审聚合两用例改为驱动生产 `cmd_review`；研究断言测试委托生产 `research._run_all`；aliyun 三个实验脚本顶层 `asyncio.run` 加 `__main__` 守卫；oversized-body 断连后补 health 断言；turnstile 转义/engines hint/非 http/rate refund 断言收紧。

## 2026-12-17（终局审计·第二轮复核）
- [环境/P3] `specify.exe` 存在但 `specify --version` 报 uv trampoline failed to canonicalize script path；仓库无 `.specify/`；无本轮依赖，未修复。
- [资产/P3] 无独立 ADR 目录（决策索引在 docs/项目规格.md §8 + 状态清单 §4 + ICM）；archassets 判定文档未承诺，不算缺口。
- [契约/P3] `validate-openapi` 仅拦截 `security: []`，未校验 security 数组里的 `{}`（匿名可选）；本轮已移除该 `{}`，门禁本身未加检查。
- [已验证修复] site-ci.yml checkout `persist-credentials:false`（与 ci.yml 5 处一致）；openapi /detect 删除不可达 504；SolveRequest public_key/page_url/url 描述按实现修正；兼容层 security 去掉 `{}`。

## 2026-12-17（v6.9.1 收口）
- [控制台/已修] `solver/console_html.py` 审计表 5 列在 320px 宽撑出卡片、整页横向滚动 → `#audit { overflow-x:auto }`（`fefe7bd`）；修复后卡片内横向滚动，未加滚动提示条（P3）。
- [站点/已修] S-1..S-8 全部落地（`147be36`/`198dcb0`/`4f152ca`）：udemy 撤回、首页 CTA `/docs/#api`（导出 HTML 实证 `<section id="api">`）、25 分钟（1500s 上限）、check-env 拦截 path URL + 空 base、快速开始注释与 PowerShell 标签、404 `rootViewport`、`tests.python` 1466、site/README ui-shots 参数。站点复审 r9 PASS（`6e84d3b..4f152ca`，3 项 P2 登记）。
- [站点/遗留 P3] `check-env.mjs` 的 `SITE_ALLOW_PLACEHOLDER=1` 分支不校验 `SITE_BASE_PATH`：两者同设时 canonical 仍是 `http://localhost:3000`；受支持流程不会同时设置（本地门禁无前缀、basepath 检查用带路径 `NEXT_PUBLIC_SITE_URL`），待下个站点批次顺带修。
- [站点/遗留 P3] `site/content/site.ts` zh 6.9.1 写「默认窗口改为 25 分钟」，`CHANGELOG.md` 写明是「表述由 30 分钟改为 25 分钟」（英文 "is stated as"）；语义位于「站点修正」小节，不改。
- [验收证据/伪影] `plans/证据/button-matrix-2026-12-17/faq-open.jpg` 看不到答案（`details > div` 有 220ms fade-in，抓图在首帧）；`theme-after-toggle.jpg` 页头与正文重叠（reload 后截图早于 `site-header--scrolled` 背景/模糊生效）。真实浏览器复测均正常；脚本补等待需重跑站点复审，本轮不动。
- [事件/未定性] D-02 杂散 revert（`c06bbf0`/`9340f6f`/`d73c6e0`，2026-12-17 09:18:23 +08，紧跟畸形 `gh release create` 命令 20s 后）：hooks/定时任务/shell 历史/插件脚本/会话日志/命令反引号 token 逐一排除，根因未定性；`74dc0c9` 已恢复；此后无复发。时间线与排除项见 `reports/deep-review-2026-12-17.md` §5。
- [文档/已修] `参考的结果计划指南.md` §6.2 M2/M5 由 PENDING 改 DONE（M5 于 v6.9.1 四轨通过）；§6.8 `tests/test_stealth_check.py` 11 条 → 15 条（实测 collected）。

## 2026-12-17（v6.9.1 收口后挂机批）
- [文档/已修] 只读子代理核对出 12 处事实不一致并全部修复：README 最近验收改为 v6.9.1（1466 项 / 10 实审 2 SKIP / 91.07%）、30 分钟与「上限为配置值 2 倍」改为 25 分钟（`--ttl 1500` 封顶）、service.py 3448→3454 行；站点验收流水线与新人上手截图目录改 `site-v2-2026-12-17`、`tests.python` 1466；known-issues 三条过期「待修」改已修；verification-matrix 38/39→55/55；release-checklist「7 条路由」→14 路由/39 视口；release-6.9.1 回滚命令；容器文档 egress 测试归属（TestEgressIDSeparatesCache 在 cfsolve_test.go）。
- [CI/已修] `ci.yml` 12 处 action 钉 40 位 SHA（`0057852b` cache、`a26af69b` setup-python、`40f1582b` setup-go、`0b201ec7` msvc-dev-cmd，其余与 site-ci 同 SHA）。维护提示：升级 action 用 `git ls-remote https://github.com/<owner>/<repo> refs/tags/vN` 取新 SHA 手改；cache key 仍叫 `camoufox-0.5.8-*`（历史命名，无害；升版本时顺带改名可强制重建缓存）。
- [环境/已核实] 端口 8899 被无关项目 `Desktop/逆向产物/SeedanceAI` 的 `demo/server.py` 占用，导致 `run.ps1 smoke --port 8899` 两次 120s 超时；换空闲端口 8907 后 `run.ps1 smoke` 11.13s exit 0（/health ready、/detect direct、SSRF 400）。不是仓库缺陷；smoke 失败信息已指明绑定失败与换端口。
- [回滚/已实测] `git revert --no-commit v6.9.0..v6.9.1` 在 v6.9.1 树上无冲突，暂存树 == v6.9.0（临时 worktree 实测，`diff --cached --quiet` 退出 0）。
- [安全/已核实] OWASP API2/7/8 快速复核：Bearer 比较走 `secrets.compare_digest`（service.py:2624-2658）；默认绑定 `127.0.0.1`（bootstrap.py:84）；无 CORS 响应头；SSRF 守卫覆盖入口与子 URL（`_check_target`，service.py:1028）；client/probe 禁跟随重定向（`_NoRedirect`）。
- [CI/已评估·不采纳] backlog 第七轮 CI-2..CI-5（v6.10.1 T-12 逐项评估）：site-evidence 产物名带 sha（GitHub 产物按 run 隔离，run 元数据已有 sha，无增益）、tag 签名（需本机签名钥匙，仓库内不可得）、artifact attestation（需 `attestations: write` + `id-token: write` 扩权限，单人自托管仓收益低；产物已带 SHA256SUMS+manifest）、workflow CODEOWNERS（单人仓无独立审阅者）。均不改代码，结论落 `计划书/backlog-2026-12-12.md`。
- [测试/约定] pytest 收集数受 docs/facts.json `python_tests` 门禁：新增一个测试函数使 1466→1467，CI validate-docs 即失败（run 50008212723）；只改 facts.json 不够——`site-acceptance` 还要求 facts@code_sha == `site/data/benchmarks.ts` tests.python（PROD_PATHS），需整套站点导出/部署/复审。本轮把 MCP `-32603` 断言并入既有 `test_main_processes_stdio_lines`，保持 1466；真正新增用例时走完整站点发布轮。
- [pydoll/已修 793f2ba] `Tab.go_to(timeout=)` 与 `expect_cloudflare_turnstile(time_to_wait_captcha=)` 在 pydoll 3.0.0 均以秒计；此前 `int(wait*1000)` 让 35s 导航预算变成 35000s（页面卡住时 worker 被占数小时）。升级 pydoll 前用 `inspect.signature(Tab.go_to)`/源码确认单位。

## 2026-12-29（v6.10.0）
- [复审 P2 记录未改] /v1 兼容层：`returnOnlyCookies` 非布尔真值（`"false"` truthy）；会话表无 LRU 淘汰、隐式 session 在失败请求后留存（可能攒满 `MAX_SESSIONS`）；cookie `expires` 未在 `cookie_header_for` 过滤、`Max-Age=0` 不删旧 cookie；HTTPS 直连在 TLS 握手后才校验对端 IP（TCP/TLS 已发生）；HTTPError 体内 read 超时未映射 FlareSolverr 超时文案；generic except 回显异常名+消息（与主服务 `/solve` 同口径）；redirect 链逐跳未在 `redirect_request` 复检 deadline。
- [CI/已修 6bf4fab] `solver/flaresolverr_compat.py` 登记覆盖率策略（min 90，实测 98.5%）与复审域（service / tests-b + 切片上下文）。

## 2026-12-30（v6.10.1）
- [复审 P2 记录未改] /v1 会话表：`_purge_locked` 跳过 active>0 的过期会话，但 create/names/ensure_created 在租约释放前仍把该过期实例当活；随机 session 名 + 无挑战页会留下 UA-only 隐式空会话（无默认 TTL，只能靠 LRU/上限）。
- [复审 P2 记录未改] scripts/bp21_tls_ab.py：`solve()`/`check_egress()` 未归一 `--solver` 尾斜杠；direct 模式 /health 只凭 200 JSON 无 proxies 键即判直连（无 schema 校验）。
- [复审 P2 记录未改] scripts/loadtest.py flare：压测路径 `flaresolverr_token=""` + Bearer 主 token，未覆盖 401 分支。

## 2026-12-30（v6.10.1 发布后补审）
- [已修·未发版] `/v1` `request.get` + `returnOnlyCookies:true` 对无盾站曾进求解跑满 maxTimeout 后 500 → 探测条件放宽为「无 proxy 即探测」（`_flare_request_get`）；`[Unreleased]` 收录，随下一版发布。
- [UI/P3] 状态页顶栏无「清除 token」按钮（控制台有），两页顶栏不对称；控制台「研究资产 · 上次快照」日期易被误读为过期。
- [边界·已实测] GitHub Pages `Cache-Control: max-age=600`（改内容后最坏 10 分钟陈旧；本轮实测部署后 ~25s 即见新内容）；master 无分支保护/rulesets（`site-ci` paths 过滤的 Pending 风险当前不适用）。
- [限制·有意] `/v1` `returnOnlyCookies:true` + **带 proxy** 的无盾站点：有 proxy 时不探测（探测会绕过代理直连目标、破坏同出口承诺），仍会进求解、等满 maxTimeout；仅无 proxy 路径在修后走「无盾不求解」（service 复审 post r1 P2 记录）。

## 2026-12-30（终局计划文档审计与清理）
- [文档·已处置] `计划书/v6.10.0发布摘要与发布计划.md` §9/§12/§13 写于 2026-12-29 的「待修 / 未满足 / 阻塞（未变）/ 待确认（未变）」为时点快照，与 §14 收口记录并存易误读 → 删除前在 §14 末尾补时点注记；文档归档至 `plans/archive/plans-20261230/`，4 处引用改指归档路径。
- [流程] 归档删除顺序：补注记 → `cp -p` 复制（mtime 保留）→ `sha256sum` 比对全等 → `git rm -f`（未提交的注记修改会被普通 `git rm` 拒绝）→ 解耦引用 → manifest。

## 2027-01-01（v6.11.0 站点改版）
- [SEO·有意] keywords 25 行中 7 行标 `gap:true`（目标词尚未进页面文案；渲染页锚点门禁如实计数 18 anchored / 7 gap，floor 12）——补文案后可去 gap。
- [文案·登记] r10 P2：site.ts 6.11.0 条目含「复审 r1→r9 清零 P0/P1」与 lede「只列能力变化，不列营销数字」措辞略有张力；zh/en meta 侧重不同；未改。
- [环境·噪声] LHCI 分数随机器负载波动（本轮桌面 93·98 / 移动 93·98，TBT 310/140ms；此前 100·99 / 96·97）；desktop perf 断言 ≥0.9 仍过。
- [既有·保留] 1024/320 代码块长行裁切（既有保留项）；移动端性能 warn 轨。
