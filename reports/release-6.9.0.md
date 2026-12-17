# v6.9.0 — 参考对标剩余工作包收口（WP-02/03/04/07）

发布日期：2026-12-17

## 新增

- `scripts/stealth_check.py`（WP-04）：移植 `tiagozip/cap` `detectAutomation` 的 8 项 gating 检查（`probe_incomplete`、`geometry_quantized`、`webdriver_true`、`webdriver_stripped`、`gecko_contradiction`、`window_exceeds_screen`、`viewport_override`、`headless_token`）+ `native_tamper` 风险标记；17 组字体栈按 span `getBoundingClientRect().width` 测量，指数两位小数。真实 Camoufox 探针支持 `--stealth`、`--headless`、`--os`、`--json-out`。
- MCP `cf://health` resource（WP-07）：`resources/list` 暴露，`resources/read` 复用 `cf_health` 同一路径，服务不可达时返回结构化 error；`docs/MCP.md` 补 resources 表。

## 修复

- `solver/pydoll_backend.py`（WP-03）：`expect_cloudflare_turnstile()` 点击后立即返回，而 `cf_clearance` 约 3s 后才落地，旧代码读一次 cookie 就报 UNSOLVED。改为有界轮询（`COOKIE_GRACE=10.0s`、`COOKIE_POLL_INTERVAL=0.5s`），宽限受调用方 `timeout` 封顶、Turnstile 上下文异常时跳过等待。模块 docstring 改 raw，消除 `SyntaxWarning`。

## 研究结论（无代码变更）

- WP-03 屏幕偏移 A/B（2×2）：CDP `Page.addScriptToEvaluateOnNewDocument` 经 `Tab.execute_command` 可注入且能进跨源 iframe；`scrapingcourse.com/cloudflare-challenge` 上修复 cookie 宽限后 A/B 两臂均通过（18.37s / 31.4s），未观察到屏幕偏移补丁收益，不采纳。真机台账 64→69/100。
- WP-02 detect 信号：25 个真实站点各 1 次 GET，三条候选信号（Shape `?seed=`、Akamai 像素脚本）零阳性；随机路径正则在页面 body 误报 8–245 次/页。按"不通过就不写代码"闸门，`detect.py` 不变。

## 验收

- 独立复审 `evidence/code-review-6.9.0.md`：`VERDICT: PASS`，P0/P1 无，P2×4 已全部修复并补测试（cookie 宽限封顶/异常跳过、`webdriver_stripped` 将 `None` 判为剥离、几何量化与长度用例、计划书快照注记）。
- `python run.py verify --skip-research-doctor`：pytest 1453 passed / 9 skipped（1462 项，169.39s）；solver 覆盖率 91.07%，69 模块门禁全过；validate-docs 13 处一致；openapi 14 操作；gates 自测 26/26；compileall；ruff（E,F）通过；go vet/test 通过；findings 54 条；e2e 40/40；smoke；仓库卫生；service-report golden 13 端点；doctor-gate 仅环境 WARN。
- stealth 真机（Camoufox headed）：基线 `geometry_quantized` 不通过（13/17 整像素、3 distinct）；`--stealth` 额外命中 `native_tamper`（getImageData / getParameter / RTCPeerConnection）——证据 `evidence/stealth-check-20261217.json`、`evidence/stealth-check-stealth-20261217.json`。
- WP-03 真机证据 `evidence/wp-03-pydoll-ab-20261217.json`；WP-02 证据 `evidence/wp-02-detect-signals-20261217.json`。
- 站点内容同步与部署：`site/content/site.ts`（changelog 头版本与标题、`updatedAt`）与 `site/data/benchmarks.ts`（`tests.python` 1462）同步到 6.9.0；导出 `6e84d3b` 部署到 gh-pages `7529875`（Pages build success）。本地门禁 lint/typecheck、build/CSP 17 HTML/18 hash、bundle 144,209/155,000 B、content 23/23、tokens/contrast/SEO、verify:site axe 0、Playwright 55/55、matrix 6/0、basepath 14 页 27 链 0 失败；线上 live-e2e 14 路由/39 视口/axe 0/failures=0、HTTP 矩阵 24/24；站点复审 r8 PASS（0 P0/P1，2 P2 登记）；`evidence/site-acceptance.json` 重签并经 `ACCEPTANCE_REQUIRE_MASTER=1 check-acceptance` 校验。
- CI：`ci` 49955587424 @ `74dc0c9` 六个 job 全绿（13m15s）；`site-ci` 49957546512（workflow_dispatch，master）成功。

## 回滚

- 功能回退：`git revert 74dc0c9` 或 `git revert af9ca29 13fd627 bc455b3`，整体回退到 v6.8.2。
- 站点：gh-pages 回退到 `f633f37`（导出 `016b6de`），或对 `016b6de` 重跑 `scripts/deploy-gh-pages.ps1`。
- 无数据迁移、无数据库/配置格式变更；`detect.py` 未改动。
