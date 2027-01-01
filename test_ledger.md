# 测试台账（test ledger）

> 一个验收项对应哪些用例、跑在哪个文件、当前是否真跑过。没跑过的不许写"通过"。
> 数字口径：**2027-01-01 · v6.11.0 · 本机 Python 3.13.12（.venv） / Go 1.26.1 / Windows 10（CI 矩阵 Python 3.11/3.12、Go 1.22）**

## 1. 总览

| 层 | 数量 | 命令 | 最近结果 |
|---|---|---|---|
| Python 用例 | **1510** | `python -m pytest tests/ -q` | 1502 passed + 8 skipped（2027-01-01 复跑 verify @ 8d04279；.venv Python 3.13.12） |
| Python 覆盖率 | **91%**（`solver/` 整体，`docs/facts.json` 口径；`captchas/` 整体按 `_scope_exempts` 剔出真机实验脚本，逐模块门禁见 `docs/coverage-policy.json`） | `... --cov=solver --cov=captchas --cov-report=json:coverage.json` + `node scripts/check-coverage.mjs` | 70 个模块门槛全通过，solver/ 91.50%（2027-01-01 复跑） |
| Go 用例 | **60 个 Test** | `cd gocfsolve && go test -count=1 -race ./...` | 全部 PASS（2026-12-29 复跑，含 fingerprint 选项用例） |
| Go 静态检查 | — | `cd gocfsolve && go vet ./...` | 无输出 |
| 结论库校验 | **54 条** | `node scripts/validate-findings.mjs` | exit 0 |
| E2E 冒烟 | 3 个断言 | `.\run.ps1 smoke` | ✅ |
| **E2E 真进程** | **40 项断言** | `.\run.ps1 e2e`（= `python scripts/e2e_local.py`） | **40/40**（21.5s，2026-12-16 复跑），落盘 `evidence/e2e-local.json` |
| **热更新/滚动重启演练** | **17 项断言** | `python scripts/hot_update_drill.py` | **17/17**（52.7s，2026-11-11 复跑），落盘 `evidence/hot-update-20261111.json` |
| 容器 E2E | 3 worker + 6 端点 + 滚动 | `docker compose up -d` | 见 `evidence/v47-container.md` |
| 离线压测 | 4 模式 | `python scripts/loadtest.py` | hot **4929 QPS** / p99 3.43ms / cold 8/8 零拒绝 / share 每轮 1 solve（2026-11-11 复跑）；**flare 3119.5 QPS / p99 4.99ms / 0 错误**（2026-12-29，`evidence/loadtest-6.10.0-flare.json`，`--mode flare --workers 8 --duration 10 --json`，验收线 ≥50 QPS） |

## 1.5 公开站（site/）台账（2026-12-16）

> 站点是独立子工程，门禁与用例在 `site/` 内；本表登记"验收项 → 用例 → 文件 → 最近结果"。
> 最近一次全链实测：2027-01-01 v6.11.0 发布轮（本机 Windows；占位导出 `NODE_ENV=production SITE_ALLOW_PLACEHOLDER=1` + 部署导出 `scripts/deploy-gh-pages.ps1`；导出 `59a6482` → 部署 `c47cdd8`，复审 r10 PASS）。上一轮：处刑复审收口（导出 `54f5e70` → 部署 `13e6ad5`，r9 PASS）。

| 验收项 | 用例/命令 | 文件 | 最近结果 |
|---|---|---|---|
| 静态检查 | `npm run lint && npm run typecheck` | 全站 | 通过（2027-01-01 本地复跑；v6.11.0：eslint 0 错 3 warn、tsc 0） |
| 构建 | `NODE_ENV=production NEXT_PUBLIC_SITE_URL=... npm run build` | 全站 | 通过，12 可索引 + 2 noindex + 404，OG 冻结 |
| CSP | `npm run csp && npm run verify:csp` | 17 HTML | 通过，18 hash |
| 内容一致性 | `npm run test:content` | 24 断言 | 24/24（facts 1510 对齐） |
| 设计 token | `npm run test:tokens` | 42 文件 | 0 硬编码色 |
| 对比度 | `npm run test:contrast` | 双主题 | 文本 ≥4.5、focus ≥3 |
| SEO 关键词表 | `npm run test:seo` | `seo/keywords.json` | 25 行（lastReviewed 2027-01-01）、未来日期双向拒绝；渲染页内容锚点门禁 18 anchored / 7 gap（floor 12） |
| 产物/SEO 校验 | `npm run verify:out` | out/ | canonical/hreflang/sitemap/robots/JSON-LD/OG 全过 |
| bundle 预算 | `node scripts/check-bundle.mjs` | out/_next/static | 逐路由 max 144,242/155,000 B；three 243,420/266,240；lazy 39,520/48,000；css 8,082/12,000；fonts 71,580/90,000（2027-01-01 最终树） |
| 路由级集成 | `npm run verify:site` | 14 路由 | axe 0；forced-colors/contrast-more 14 路由；reduced-motion/无 WebGL 均 static（2027-01-01） |
| 场景控件 | `scene controls select a node…` 等 4 用例 | `site/tests/e2e/site.spec.ts` | 通过 |
| 视口矩阵 | 13 用例（11 视口 × 容器/header/触摸 + safe-area） | `site/tests/e2e/viewport.spec.ts` | 通过 |
| 全路由窄屏/字号 | 320 全 14 路由 + 200% 根字号（/、/docs/） | `site/tests/e2e/robustness.spec.ts` | 通过 |
| 按钮级矩阵 | 5 用例：场景↔表格联动、内链落地、复制失败、关键词承载、skip-link+主题 | `site/tests/e2e/controls.spec.ts` | 5/5 通过 |
| 全量 E2E | `npx playwright test` | 六份 spec（site / viewport / controls / robustness / bench-tabs / related） | **69/69 通过**（2027-01-01 本地复跑；v6.11.0） |
| 按钮矩阵 | `npm run test:matrix` | `site/scripts/button-matrix.mjs` | 6 控件 0 失败（`evidence/button-matrix-2027-01-01.json`） |
| 子路径部署 | `npm run test:basepath` | `site/scripts/check-basepath.mjs` | 14 路由 30 内链 0 失败（2027-01-01；Docs CTA `/docs/#api` 计入内链） |
| 线上交互验收 | `npm run test:live` | `site/scripts/live-e2e.mjs` | 14 路由 axe 0、39 视口、导航/语言/404/主题/步进器/复制/FAQ/页脚/CTA/场景/移动菜单全部真实点击，含线上 BenchTabs 切换 + related 3 链，failures=0（`evidence/live-e2e-2027-01-01.json`，部署 `c47cdd8` / 导出 `59a6482`） |
| 线上 HTTP 矩阵 | `node scripts/site-http-matrix.mjs` | 14 路由 + 资产 + sitemap/robots/404 | 24/24：HTML 200/`max-age=600`/CSP/header；JS+CSS gzip；font woff2；404 状态 404 且带整站外壳；语言链接不再造 `/en/_not-found/`（`evidence/site-http-2027-01-01.json`） |
| 本地静态压测 | `npm run test:load` | `site/scripts/load-test.mjs` | 6000 请求 / 32 并发 / 0 错误（2026-12-31，`evidence/site-loadtest-2026-12-31.json`；rps 随机器负载波动 1,024–2,274） |
| Lighthouse 桌面 | `npm run lighthouse` | 首页 + /en/ | 93 / 100 / 100 / 100 与 98 / 100 / 100 / 100（LCP 1.5·1.2 s、TBT 310·140 ms、CLS 0；2027-01-01，机器负载下；perf ≥0.9 断言过） |
| Lighthouse 移动 | `npm run lighthouse:mobile` | 首页 + /en/ | 93 / 100 / 100 / 100 与 98 / 100 / 100 / 100（LCP 1.5·1.2 s、TBT 310·140 ms、CLS 0；2027-01-01，warn 轨；机器负载下） |
| UI 截图 | `node scripts/ui-shots.mjs http://127.0.0.1:3100 ../plans/证据/site-v2-2026-12-31` | `plans/证据/site-v2-2026-12-31/` | 16 路由面 × 4 视口 × 双主题 + 4 交互态 = 132 张，failures=0（2027-01-01 重拍） |
| 独立代码复审 | `review_diff.py --base 2683b3f --paths site`（claude -p） | `evidence/code-review-site-2026-12-31-r9.md`、`evidence/code-review-site-2027-01-01-r10.md` | r1→r9 覆盖 Vibe P1–P6 + 处刑复审收口（r3/r5/r6/r7/r8 FAIL 全修，r9 PASS · 6 P2 登记）；r10 PASS（bb77aac..59a6482 版本锚点，2 P2 登记） |
| 四轨汇总 | `node scripts/check-acceptance.mjs` | `evidence/site-acceptance.json` | 新鲜度校验（code_sha/export/deploy/facts/审查覆盖） |
## 2. 验收项 → 用例映射| 验收项 | 用例 | 文件 | 状态 |
|---|---|---|---|
| **F1 失效自愈**（403 → 重解 → 成功） | `TestDoWith403TriggersRevalidate` | `gocfsolve/revalidate_test.go` | pass |
| F1 只重解一次（防风暴） | `TestDoWith403RevalidatesOnlyOnce` | 同上 | pass |
| F1 缓存失效 | `TestDoWith403InvalidatesLocalCache` | 同上 | pass |
| F1 挑战页正文识别 | `TestDoWithChallengePageBodyHeuristic` | 同上 | pass |
| F1 **正文不被截断**（探测后还原） | `TestDoWithNormalBodyIsNotTruncated` | 同上 | pass |
| F1 并发只重解一次 | `TestDoWith403ConcurrentSingleRevalidate` | 同上 | pass |
| F1 开关可关闭 | `TestRevalidateDisabledKeepsPassthrough` | 同上 | pass |
| F1 不可重放 body 不重试 | `TestRevalidateSkipsNonReplayableRequestBody` | 同上 | pass |
| **F2 单飞去重**（50 并发同冷域） | `TestGetSingleFlightColdDomain` | 同上 | pass |
| F2 不同域不互相阻塞 | `TestGetSingleFlightDifferentHostsDoNotBlock` | 同上 | pass |
| F2 失败共享不悬挂 | `TestGetSingleFlightSharesError` | 同上 | pass |
| F2 leader 取消不死锁 | `TestGetSingleFlightLeaderCancelDoesNotDeadlock` | 同上 | pass |
| **TTL 契约**（`expires_at=0` 不入缓存） | `TestZeroTTLResponseIsNotCached` | 同上 | pass |
| TTL 真实值（cfsolve） | `test_cfsolve_clearance_has_real_ttl` | `tests/test_strategies.py` | pass |
| TTL 真实值（pydoll） | `test_pydoll_clearance_has_real_ttl` | `tests/test_strategies.py` | pass |
| 池：终止性错误不摘节点 | `TestPoolTerminalErrorIsNotNodeFault` | `gocfsolve/pool_v4_test.go` | pass |
| 池：过载不记故障 | `TestPoolSaturationDoesNotMarkNodeDown` | 同上 | pass |
| 池：探活发现 ready=false | `TestPoolHealthProbeMarksNotReadyNode` | 同上 | pass |
| 池：403 不牵连节点 | `TestPoolDo403DropsStaleCredentialWithoutBlamingNode` | 同上 | pass |
| **G2 缓存契约双跑**（file/sqlite） | `test_store_*[file|sqlite]` ×12 | `tests/test_cache_sqlite.py` | pass |
| G2 跨进程可见 | `test_sqlite_cross_process_visibility` | 同上 | pass |
| G2 多进程首启共用一份盐 | `test_concurrent_first_boot_shares_one_salt` | 同上 | pass |
| G2 写锁冲突可重试 | `test_sqlite_write_survives_concurrent_lock` | 同上 | pass |
| G2 盐不被 purge 删 | `test_sqlite_purge_keeps_salt_file` | 同上 | pass |
| G2 半成品盐自愈 | `test_partial_salt_file_is_repaired` | 同上 | pass |
| 落盘无明文凭证 | `test_store_encrypts_at_rest` / `test_sqlite_host_stats_are_counts_only` | 同上 | pass |
| 坏行当 miss | `test_sqlite_corrupted_blob_is_miss_and_removed` | 同上 | pass |
| 降级链 | `test_build_store_defaults_to_sqlite_when_dir_given` / `..._file_backend_is_still_available_as_escape_hatch` / `..._unknown_backend_is_not_silently_treated_as_auto` / `test_build_store_memory_backend_explicit` | `tests/test_cache.py` | pass |
| **F5/F6 治理**（SSRF/守卫不随后端变化、`/detect` 闸门） | `test_guard_hop_rejects_non_http_scheme_and_private_host`、`test_probe_blocks_redirect_to_guarded_host`、`test_detect_endpoint_returns_429_when_gate_is_full`、`test_detect_endpoint_closes_connection_on_chunked_body` | `tests/test_detect.py` | pass |
| **F5 治理不随后端变化** | `test_internal_url_rejected_before_any_backend_runs`（4 种后端组合）、`test_entry_guard_blocks_internal_url_before_any_backend` | `test_acceptance_v41.py` / `test_governance.py` | pass |
| **F9 纯协议受治理** | `test_router_backend_result_is_cached`、`..._counts_appear_in_health_and_metrics`、`..._respects_inflight_gate`、`test_router_caches_third_party_backend_result` 等 | 同上 | pass |
| **T-34 探测缓存** | `test_detect_cache_hit_skips_outbound_probe`、`..._respects_ttl`、`..._disabled_by_zero_ttl`、`..._is_bounded` | `test_governance.py` | pass |
| **F4 路由决策**（决策表 13 条） | `test_auto_*` / `test_forced_*` / `test_unknown_mode_*` / `test_direct_mode_*` | `tests/test_route.py` | pass |
| F4 路由 HTTP 行为 | `test_http_auto_skips_browser_for_unprotected_site`（solves 保持 0）、`test_http_auto_rejects_unsupported_provider_without_waiting`、`test_http_without_route_keeps_v3_behaviour`、`test_http_rejects_unknown_route_value` | 同上 | pass |
| T-33 失败原因分类 | `test_classify_failure`（7 参数）、`test_should_escalate`（5 参数） | `tests/test_route.py` | pass |
| **F8 预算守恒** | `test_router_shares_deadline_between_backends`、`test_router_stops_when_budget_is_exhausted`、`test_router_reports_timeout_when_budget_too_small_to_try_any_backend` | `tests/test_backends.py` | pass |
| **v4.7 缓存并发（P0 串域 / WAL 重试）** | `test_concurrent_reads_and_writes_never_corrupt_rows`、`test_read_paths_actually_take_the_connection_lock`（确定性机制门）、`test_wal_switch_retries_when_database_is_locked`、`test_wal_permanent_error_does_not_retry_from_the_moon`、`test_wal_degradation_is_loud_but_usable`、`test_wal_silent_downgrade_is_still_loud_and_safe` | `tests/test_cache_sqlite.py` | pass（改前必红，见 `evidence/v47-cache-concurrency.md`） |
| **v4.7 早退路径审计完整性**（畸形/空/超大 body 必须留审计行） | `test_malformed_json_is_rejected_and_still_audited`、`test_empty_body_is_rejected_and_still_audited`、`test_oversized_body_is_rejected_and_still_audited` | `tests/test_governance.py` | pass（改前必红，见 `evidence/v47-early-exit-audit.md`） |
| **v4.7 真进程交付链路**（16 + 13 = 29 断言） | `A01..A16` + `B01..B13` | `scripts/e2e_local.py` | pass 40/40（v6.3 增 11 条：审计端点/Audit UI/代理出口） |
| **v4.7 排空 / 滚动 / blue-green** | `A01..A06` + `B01..B07` + `C01..C04` | `scripts/hot_update_drill.py` | pass 17/17 |
| **v6.3 出口 IP 实测校验**（`cf_clearance` 绑出口） | `test_parse_echo_ip_*`、`test_verify_egress_*`（10 条，`tests/test_proxypool.py`）+ `test_unknown_egress_entry_*`、`test_egress_registration_survives_*`、`test_without_verify_flag_*`、`test_mismatch_is_fail_*`（4 条，`tests/test_doctor_proxypool.py`） | 同上 | pass |
| **v6.3 审计日志尾部读取** | `test_read_jsonl_tail_*`、`test_audit_endpoint_*`（9 条） | `tests/test_observability.py` | pass（夹取断言改前必红，已变异验证） |
| **v6.3 流量录制脱敏 + 预算 + 实测 UA** | `test_sanitize_*`、`test_set_cookie_*`、`test_summarize_*`、`test_budget_*`、`test_*_reentrancy`、`test_redact_*`、`test_nav_error_*`、`test_manifest_user_agent_*`（30 条） | `tests/test_record_traffic.py` | pass（预算 3 条、`nav_error` 1 条改前必红，已变异验证） |

## 3. 还没被用例覆盖的验收项（诚实列出）

| 验收项 | 状态 | 说明 |
|---|---|---|
| F3 CI 真跑绿一次 | ✅ 已闭环 | run `41348212433`（Go / py3.11 / py3.12 / findings 四绿） |
| E4 4 worker 内存 ≤3.5GB | ✅ 已闭环 | 实测合计 **3.34 GB**（855MB/worker，含浏览器进程树） |
| E5 worker 崩溃隔离时延 | ✅ 已闭环 | 摘除 **2s** / 回归 **28s**，其余节点全程 0 失败 |
| A3 稳态命中率 ≥95% | ⚠️ 部分 | 需真实站点 + 保活长跑（受真机预算约束）；离线侧只证明"缓存命中不重复求解" |
| G1 真实 CF 站路由收益 | ⚠️ 部分 | 真机已验证 3 站：udemy 6.9s / canva 4.7s / g2 reject 1.3s；**同站双臂 A/B 未做**（预算） |
| `solver/engines.py` 覆盖率 **100%** | ✅ 已闭环（覆盖率） | 覆盖的是引擎装配与"缺依赖即 NOT_CONFIGURED"的全部分支（替身工厂）；cloakbrowser 二进制专有、本机未装，**真机能过盾仍属待授权项** |
| 真实生产部署 | ❌ 不适用 | 本仓库无生产环境/云凭证。"部署"= 本机多进程 / compose 滚动，已用 `hot_update_drill.py` 量化 |

## 4. 纪律

1. 上表"pass"只代表**本轮实际跑过并通过**，改代码后必须重跑对应层。
2. 新增验收项必须同时新增用例，否则在 `计划书/CF-Bypass-Research-项目总状态与待办清单.md` 里标 `TODO` 而不是"完成"。
3. 不许为了让门禁变绿而放宽断言；发现断言与实现矛盾时，**先判断谁错**（本轮 `TestPoolDo403*` 就是一次真实的口径冲突，最终以"403 不 blame 节点 + 清该域凭证"定稿）。
4. **in-process 用例证明不了"真进程交付链路"**：起进程、读 `.env`、401 体、`/metrics` 的 content-type、
   `202` 之后进程是否真退出、退出码、审计文件里有没有混入凭证 —— 这些只有 `scripts/e2e_local.py` 覆盖。

## 四类验收 → 可复跑脚本（v6.2）

| 验收类型 | 脚本 | 实测 | 证据落点 |
|---|---|---|---|
| UI 截图验收 | `python run.py ui`（`scripts/verify_ui_e2e.py`） | **70/70**，9 种状态（ready / wedged / degraded / stale / no-token / invalid-token / audit / unreachable / proxy）+ 每按钮真实点击 + 键盘 Tab + axe 深浅主题 + 320/360 窄屏 | `plans/证据/ui-*.png` |
| 真实调用验收 | `python run.py realcalls`（`scripts/verify_real_calls.py`） | **46/46**（+HEAD / OPTIONS / 405 / keep-alive / chunked） | `evidence/realcalls.json` |
| 真实 E2E 验收 | `python run.py e2e`（`scripts/e2e_local.py`） | **40/40** | `evidence/e2e-local.json` |
| /v1 真进程 E2E | `python scripts/e2e_flare_v1.py --json-out evidence/e2e-flare-v1-2026-12-30.json` | **18/18**（2026-12-30；真进程 + 本地无盾目标站；补 e2e_local / realcalls / smoke 均不打 /v1 的盲区） | `evidence/e2e-flare-v1-2026-12-30.json` |
| 万盾真机 E2E | `python scripts/turnstile_graft_e2e.py --json-out evidence/graft-turnstile-e2e-2026-12-14.json` | real_page 6.6s / verify 5.4s（本地端点实收注入 token）双 PASS | `evidence/graft-turnstile-e2e-2026-12-14.json` |
| 服务契约 golden | `python run.py report`（`scripts/service_report.py`） | 13 端点形状一致 | `docs/golden/service-report.golden.json` |
| 出口 IP 实测 | `python run.py egress`（`scripts/doctor.py --verify-egress`） | 见 CHANGELOG v6.3.0 | 控制台输出 |
| 流量录制（真浏览器） | `python scripts/record_traffic.py --real` | 本机 chromium × 本地站，预算 1/2/3/5/6 各档严格 | `<out>/manifest.json` |
| 真实代码复审 | `claude -p` 独立进程 | 4 条真缺陷（1×P1 / 2×P2 / 1×P3）全部修复 | `plans/证据/independent-review-v6.3-r1.md` |
| stealth 自检（WP-04） | `python scripts/stealth_check.py [--stealth]` + `tests/test_stealth_check.py` | 15 单测通过；真机基线 `geometry_quantized` 不通过、`--stealth` 命中 `native_tamper`（2026-12-17） | `evidence/stealth-check-*.json` |
| MCP `cf://health`（WP-07） | `python -m pytest tests/test_mcp_server.py -q` | 46 passed（2026-12-17） | 测试输出 |
| pydoll cookie 宽限（WP-03） | `python -m pytest tests/test_strategies.py -q` | 35 passed / 2 skipped；真机 18.37s 通过（2026-12-17） | `evidence/wp-03-pydoll-ab-20261217.json` |

> 这四类在 v5.0.1 是**人工跑一次**写进当时状态台账的（该台账已并入 git 历史）—— 证明过当时那一刻，但不可复跑。
> v6.2 起全部脚本化，`run.py` 一个命令就能重来。
