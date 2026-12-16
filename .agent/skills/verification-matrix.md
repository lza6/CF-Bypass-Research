# verification-matrix

适用：判断"什么算验证过"。证据分四级：已验证（实际运行观察）/ 静态确认（读代码）/ 合理推断 / 待验证（缺环境）。

本项目现成的验证入口（按成本从低到高）：
| 层级 | 命令 | 覆盖 |
|---|---|---|
| 静态 | `python -m ruff check ...`、`node scripts/validate-openapi.mjs`、`validate-docs`、`validate-findings` | 格式/契约/数字一致 |
| 单元 | `pytest tests/ -q --cov` + `check-coverage.mjs` | 逻辑与逐模块覆盖率 |
| 门禁自测 | `node scripts/gates.selftest.mjs` | 门禁自身会被漂移触红 |
| 真进程 E2E | `scripts/e2e_local.py`（40 断言） | HTTP 业务链 |
| 真调用 | `scripts/verify_real_calls.py`（46） | 端点×鉴权矩阵 |
| UI 截图 | `scripts/verify_ui_e2e.py`（70） | 两运维页全状态 |
| 站点 | `site` 的 `site-ci` 全链 + `check-acceptance.mjs` | 38/39 Playwright + LHCI + axe |
| 复审 | `run.py review` / `review_diff.py --base`（claude -p） | 领域独立审查 |

规则：声称"通过"必须附命令+退出码+输出摘要（`evidence/`）；外部受限项写明做到哪步、缺什么条件、如何降级避免误导；禁止把 Mock 描述为集成通过。


站点补充（2026-12-12）：按钮级矩阵 `site/tests/e2e/controls.spec.ts`（场景↔表格 aria-current 联动/上下文内链真实落地/复制失败三态/词表内容互证/skip-link+主题）；全量 e2e 46/46；`keywords.json` 的 placement 只是声明，验收必须 curl 线上逐词 grep ≥1。

站点线上验收（2026-12-13）：`cd site && npm run test:live` 对部署产物跑真实浏览器验收（14 路由 axe 含 wcag21a、13 宽视口矩阵、6 导航真实点击、favicon 前缀/200、步进器点击/键盘、主题持久化、reduced-motion；证据 `evidence/live-e2e-<date>.json`，截图 `plans/证据/live-e2e-<date>/`，全部仓库相对路径）。`npm run test:load` 配 `npm run serve:out` 做本地压测（下限口径；python `http.server` 默认 backlog 5 在 32 并发下 ECONNREFUSED，会假红）。截图主题必须用独立 context + `addInitScript` 钉住 `localStorage.cf-theme` 并在拍前断言 `dataset.theme`——`emulateMedia` 会被已知主题覆盖。

子路径部署（2026-12-13 线上 P0 教训）：GitHub Pages 项目页部署在 `/CF-Bypass-Research`，Next `basePath` 只重写框架资源与 metadata，**不重写手写 `<a href>`**；CI 用域根构建、部署用子路径时，"页面 200"不等于"站内可导航"。门禁 `npm run test:basepath`（子路径重建 + 逐条跟随内链，已接入 site-ci）+ `test:live` 的导航点击断言。修复模式=`lib/paths.ts::withBasePath` 统一前缀（header/footer/正文/语言切换/ButtonLink/favicon），`check-env` 强制 `SITE_BASE_PATH` 与站点 URL 路径一致。另：含中文注释的 `.ps1` 必须存 UTF-8 BOM，否则 Windows PowerShell 5.1 解析失败（pwsh 7 不受影响）。按钮级矩阵：`npm run test:matrix`（每控件点击→状态→截图+JSON）。

## 验收汇总的新鲜度与绑定（2026-12-15）

`site-acceptance.json` 只"存在"不算证据，`check-acceptance.mjs` 会逐条否掉这些假绿：
- **代码锚定**：`code_sha` 必须是 HEAD 的祖先；`code_sha..HEAD` 与工作树在 `PROD_PATHS`（app/components/content/data/lib/public/scripts/tests/配置/字体/锁文件）上必须无改动——改了站点脚本就要重新出汇总，旧汇总自动失效。
- **SHA 归一**：`export_sha`、`review.covered_sha` 用 `git rev-parse` 解析后与 `code_sha` 比较，短 SHA 与全 SHA 等价，不靠字符串全等（否则 7 位 vs 40 位会误判）。
- **部署绑定**：`deploy.gh_pages` 解析成提交后，标题必须匹配 `^deploy: static export <sha>(-dirty)?$` 且 `<sha>` 与 `code_sha` 同源；`-dirty` 直接判失败（部署字节来自 HEAD 之外）。
- **同字节重新签署**：`deploy-gh-pages.ps1` 在导出无变化时写 `--allow-empty` 部署提交，让"同一份字节对应新的 code_sha"有落点；已签署同一 SHA 时幂等跳过。没有这条，改完站点脚本会陷入"内容没变→没有新部署提交→绑定永远对不上"。
- **页面数字**：门禁直读 `site/data/benchmarks.ts` 的 `tests.python` 与 `docs/facts.json` 比对，且按 `id:` 锚点 + 条目边界 `},`+`{` 取窗口——多行、单行、单行数组三种排版都取到本条目的 value，`value` 写在 `id` 之前判为"找不到"而不是借用相邻条目。
- **时钟**：`generated_at` 允许比 `code_sha` 提交时间早 15 分钟（生成机与 git 时钟差），超过即失败；未来时间直接失败。

反向自测（改门禁后必跑）：把汇总里的 `deploy.gh_pages` 换成上一次部署、把 `facts.python_tests` 改错、把 `deploy.gh_pages` 换成不存在的 SHA、把 `export_sha` 换成 40 位全 SHA——前三条必须红，第四条必须绿。

## 证据必须入库 + 部署传播窗口（2026-12-16）

- **未跟踪的截图不算证据**：`site-acceptance.json` 的 `screenshots` 目录与 gate 指针只按工作树检查存在性，本地全绿；CI 只拿到已提交文件，未 `git add` 的 132 张截图/按钮矩阵 JSON 会让 site-ci 在 pointers 步骤直接红。交付前跑 `git status --porcelain <证据目录>` 必须为空，或 `git ls-files <dir> | wc -l` 与本地文件数一致。
- **部署后资源有传播窗口**：GitHub Pages 原子替换 + 内容哈希，部署后约 1–2 分钟新旧 HTML/资源不同步，旧 HTML 可能引到已删除的旧 chunk（404）。线上验收脚本对 4xx 资源做短重试（4×20 s）再判定；`max-age=600` 的旧 HTML 访客最多 10 分钟内无 hydration，静态内容仍可见，属托管固有窗口。
- **site-ci 路径过滤**：只改 `plans/`、`evidence/` 的提交不会触发 site-ci（触发条件是 `site/**`、`docs/facts.json`、workflow 自身）。证据补交后要用 `gh workflow run site-ci.yml --ref master` 在最新 master 上补一次绿，再打 tag。

## 前置读取

`policy.md`、`test_ledger.md`、`docs/facts.json`、`docs/coverage-policy.json`、`evidence/acceptance.json` 与 `evidence/site-acceptance.json`（最近一次绑定结果）。

## 验收标准

- 声称"通过"的层级必须有实跑命令+退出码+输出摘要；未跑的层级标"待验证"并说明缺少的环境。
- 站点相关验证以 `check-acceptance.mjs` exit 0 为准（含 PROD_PATHS 无改动、部署 SHA 绑定、数字同源）；截图/矩阵 JSON 已入库。
- 复审域报告首行 `VERDICT: PASS` 才算覆盖；SKIP/UNKNOWN 记 FAIL。

## 证据要求

- 结果落 `evidence/`（如 `acceptance.json`、`site-acceptance.json`、`live-e2e-<date>.json`、`code-review-*.md`），报告引用路径而非口头结论。
- 时间戳/命令/SHA 齐全；Mock 只能证明隔离逻辑，不写成集成通过。

## 回滚

- 验证脚本/门禁变更可整体 revert；改了站点 `PROD_PATHS` 内文件后旧 `site-acceptance.json` 自动失效，回滚代码或重做部署+复审二选一。
- 证据文件是生成物，重跑对应命令再生，不手工编辑。

## 常见坑

- 缺构建 env（`NEXT_PUBLIC_SITE_URL`/`SITE_BASE_URL`）会造成假红；`emulateMedia` 会被已知主题覆盖，截图主题用独立 context + `addInitScript`。
- `python -m http.server` backlog 5 在高并发下假红，用 `npm run serve:out`。
- 未跟踪的截图不算证据（CI 只拿到已提交文件）；site-ci 路径过滤会漏掉只改 evidence/plans 的提交。
