# known-issues

- [环境] 本机全局 NODE_ENV=development 会让站点 next build 崩于 /_global-error（useContext null）；构建必须 NODE_ENV=production。CI 无此变量。
- [环境] PATH 首位 `python` 是 trailofbits modern-python uv shim（拦截 uv 以外的用法）且 `uv pip` 被禁；用 `C:/Python314/python.exe` 或 `uv run python`。
- [环境] claude CLI 网络不稳（ECONNREFUSED / stream EOF）；可退 `HTTPS_PROXY=http://127.0.0.1:10808`（v2rayN mixed 端口）。
- [门禁] Linux CI 上 solver/service.py 覆盖率低于 Windows（win-janitor 分支不可达）→ 已加跨平台 janitor 循环测试（1f8218d）；若 CI 仍红需查其它平台差异行。
- [站点] 移动档 LHCI 受机器负载抖动（同构建 91 vs 99），warn 级设计容忍；未做"连跑 N 次中位数"。
- [部署] GitHub Pages 项目页需 SITE_BASE_PATH=/CF-Bypass-Research 与 NEXT_PUBLIC_SITE_URL 同 path；check-env 已强制一致性。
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
