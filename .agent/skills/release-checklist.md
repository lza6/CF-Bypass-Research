# release-checklist

适用：任何版本发布（服务端或站点）。

前置：`policy.md`、`test_ledger.md`、`计划书/CF-Bypass-Research-项目总状态与待办清单.md`。

检查单（顺序固定）：
1. 五处版本号同步：`docs/facts.json` / `docs/openapi.json` / `Dockerfile` / `docker-compose.yml` / `CHANGELOG.md`（+ 站点 `site/content/site.ts` 的 changelog/benchmarks）。
2. `node scripts/validate-docs.mjs --coverage-json=coverage.json` exit 0（数字=实测；改 service.py 记得 `--write` + 规格 L7 行数）。
3. `run.py verify`（15 步，含 ruff/go/e2e/卫生）全绿。
4. `run.py accept --skip-research-doctor`（六轨；review 轨单跑见下）。
5. 复审轨：`run.py review --review-base <base>`（12 个领域逐域 `claude -p`，默认单域上限 1800s，`--timeout` 可调）。单域失败/超时**不再中断整轮**：其余领域照跑，汇总把缺报告的域记 UNKNOWN 判 FAIL 并列出失败域；跑前会删掉同名旧报告（旧 PASS 不会冒充本轮）。某域超时先原样重跑该域，不手工聚合、不改判决。
6. `acceptance_report.py` → `evidence/acceptance.json` overall=passed（review SKIP 时只能是 partial）。
7. 站点批次另跑 `site-ci` 全链（含 `check-acceptance.mjs`、bundle 预算、LHCI 双档）。**命令必须带构建 env**：`NEXT_PUBLIC_SITE_URL=https://ci.cf-solver.dev npm run verify:out`、`NEXT_PUBLIC_SITE_URL=… SITE_BASE_URL=http://127.0.0.1:3100 npm run verify:site`；缺 env 时 verify:out 会打 13 条 "does not use the configured origin" 假红（2026-12-13 实证）。起服务：`python -m http.server 3100 --directory out`。
8. commit（无 .claude 本地配置、无 *.log、无 cache/vendor）→ push master → CI 双绿。
9. `git tag vX.Y.Z` → `gh release create`（附验证摘要与回滚说明）。
10. 部署：站点= `scripts/deploy-gh-pages.ps1`（含 .nojekyll）；服务端无生产环境，按 total 状态清单既定边界不部署。

17. 子路径部署：站点若部署在项目页（`/CF-Bypass-Research`），发布前必跑 `npm run test:basepath`（子路径重建 + 逐条跟随内链 + 404 页链接）与 `npm run test:live`（部署后真实点击导航/favicon）；CI 用域根构建，**部署形态必须单独验收**（2026-12-13 线上全站导航 404 事故的根因就是只直访 URL）。
18. 含中文注释的 `.ps1` 必须 UTF-8 BOM（否则 Windows PowerShell 5.1 解析失败；pwsh 7 不受影响）。判断：`powershell -NoProfile -File <script>` 能通过参数阶段。
19. 部署与验收的绑定（2026-12-15）：`check-acceptance.mjs` 要求 `deploy.gh_pages` 的提交标题为 `deploy: static export <code_sha 前缀>`。改了站点脚本但导出字节没变时，`deploy-gh-pages.ps1` 会写 `--allow-empty` 部署提交重新签署；不跑这一步，汇总会因"部署 SHA 不对应 code_sha"判失败。带 `-dirty` 的部署一律判失败——先提交再部署。

退出条件：CI 双绿 + acceptance.json passed + tag 存在 + 部署冒烟通过（或明确标注阻塞）。


11. 部署 SHA 纪律：`deploy-gh-pages.ps1` 对脏 site/ 工作树自动把 SHA 标 `-dirty`——对账/回滚时认这个标记，不要把带 -dirty 的部署 commit 当成对应 HEAD。
12. 复审网络阻塞：`claude -p` timeout 是**外部依赖不可达**而非代码问题；保持 acceptance=partial、旧 FAIL 不改写、重试原通道，禁止降级冒充 PASS（2026-12-12 实证 300s/900s 两次 timeout）。
13. 版本线：CHANGELOG 版本号必须等于 docs/facts.json version（validate-docs 硬门禁）；并行批次在途时你的条目只能归 [Unreleased]。
14. 复审报告逐条对照**当前工作树**复验：`review_diff.py` 偶发基于过期 diff（v6.7.2 r4 引用了已修复的行），每条 P1/P2 先判 HOLDS / STALE / PARTIAL；涉及外部错误码、API 语义的结论以官方文档**现抓**为准（v6.7.2 实证：Turnstile 码表把 300xxx=Retry Yes、110200=Retry No，凭记忆的判断是反的）。
15. 测试数变动会连锁 README / docs/00-索引 / test_ledger / site/data/benchmarks / site changelog / CHANGELOG：`validate-docs --write` 后一次性全改，再重建站点并重拍 `plans/证据/site-v2`（人工看一页确认数字），否则截图与线上数字过期。
16. 部署后线上三查：live-e2e 14 路由 / 39 视口 failures=0（`evidence/live-e2e-<date>.json`）、`/changelog/` 含新版本号、`/benchmarks/` 含新计数（HTTP 矩阵 24/24；用 ctx_execute fetch，不引原文进上下文）。
20. 依赖审计口径：项目默认 registry 是 npmmirror，`npm audit` 会报 `NOT_IMPLEMENTED /-/npm/v1/security/*`。要结论就显式走官方源：`cd site && npm audit --registry=https://registry.npmjs.org --omit=dev`（2026-12-15 实测 0 漏洞）。

## 证据要求

- `evidence/release-<version>.json`：每个检查项的实跑命令、退出码、结果摘要、限制；`evidence/acceptance.json`（overall=passed）与 CI 运行号+结论。
- tag 与 Release 链接、gh-pages `deploy:` commit SHA、回滚目标 SHA。
- 所有数字与 `docs/facts.json` 同源，`validate-docs` 输出作为证据。

## 回滚

- 发布后异常：`git revert <sha>`（不 force push）；站点回滚 `git revert` gh-pages 的上一次 `deploy:` commit 并推送，或对旧 SHA 重跑 `deploy-gh-pages.ps1`。
- tag/Release 不静默覆盖：新问题发补丁版本或删 Release 后重新打 tag，并在 `evidence/` 记处置。
- 服务端无生产环境（见总状态清单边界），无生产回滚面。

## 常见坑

- `claude -p` 复审通道可能因网络/网关超时（外部依赖），此时保持 acceptance=partial 并重试，不降级冒充 PASS。
- 改了非 `site/**` 的提交不触发 site-ci；需要站点绿时 `gh workflow run site-ci.yml --ref master`。
- 测试数变动会连锁 README/docs/站点 benchmarks/CHANGELOG，漏一处 `validate-docs` 就红。
- 推 master 偶发 remote hung up，重试即可；不要 force push。
- 发布正文与 tag 快照不得含占位符（v6.10.1 踩过：Release 正文印出 `INSERT_CI_LINES`、tag 处 `evidence/release-*.json` 留 4 处 `PENDING`）：`grep -nE 'INSERT_|PENDING|TBD' reports/release-*.md evidence/release-*.json` 为空才 `gh release create`；`gh release edit --notes-file` 可在不改 tag 的前提下重发正文；tag 本身不可改写（禁止强推），所以**等完 closeout 提交的 ci 结果再打 tag**，把真实 run 号先写进 evidence 再 tag。

- tag push 不评估 `site-ci.yml` 的 `paths` 过滤：任何 tag 都会触发 site-ci 且 `ACCEPTANCE_REQUIRE_MASTER=1`。所以打 tag 的提交必须与版本、`docs/facts.json`、站点 changelog/benchmarks 同树，且 `site-acceptance.json` 的 `code_sha` 已在 origin/master 上，否则 tag 上的 site-ci 必红（v6.9.0 实测；v6.9.1 tag site-ci success）。
- `ci.yml` 的 action 已钉 40 位 commit SHA（与 site-ci.yml 一致）：升级 action 用 `git ls-remote https://github.com/<owner>/<repo> refs/tags/vN` 取新 SHA 手改，别退回 `@vN`。
- CI 推送并发组 `cancel-in-progress: true`：连续推两次 master，前一次 ci 会被取消，以最后一次推送的 run 为准。
