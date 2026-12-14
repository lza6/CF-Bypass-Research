# change-index

批次 → 文件索引（自 2026-12-11 v6.7.0 收口）：

- 站点前端批次（743a288/bd9bc73/335df68）：site/app/globals.css、site/app/(zh|en)/layout.tsx、site/components/{ui,SiteHeader}.tsx、site/components/pages/{Home,Benchmarks,Docs}.tsx、site/tests/e2e/{site,viewport}.spec.ts、site/scripts/{ui-shots,check-bundle,check-acceptance,check-env,check-out}.mjs、site/package.json、.github/workflows/site-ci.yml。
- 验收门槛（9e54ec6）：evidence/site-{acceptance,ui-acceptance,frontend-2026-12-11}.json、evidence/code-review-site-*.md、plans/证据/site-v2/（30 张 JPEG）。
- v6.7.0 收口（79031b5）：用户 6.7.0 工作树（solver/tests/docs/README/CHANGELOG 等 100 文件）；.agent/skills 八件套；scripts/{deploy-gh-pages,rotate_logs}.ps1；38 文件 EOL 归一化。
- 复审二轮修复（1f8218d）：scripts/review_diff.py（--base/字节截断/未提交警告）、scripts/{rotate_logs,deploy-gh-pages}.ps1、tests/test_service.py（janitor 跨平台测试）。
- 站点 6.7.0 文案：site/content/site.ts（CTA「查看 API 文档」）、site/data/benchmarks.ts（tests.python 1312）。

- 站点四类验收收口（12-12）：fae91d9（CodeBlock 三态/site.ts 承载段/controls.spec/门禁双向/deploy -dirty 检测）/ 7bd2303（test_ledger §1.5、README、总状态清单 §0.1、美学 §4.5）/ d76119a（后端万盾嫁接 real_page/verify_url/SSRF 守卫 + test_compat fake 修复）/ 133d22a（pydoll CDP 坐标研究注释）/ 7cf3353（docs/站点-四类验收流水线.md）/ 4f520c2（docs 数字同步 1331/3330）/ dac232e（golden retryable）；gh-pages 1237e37。
- v6.7.2 复审闭环（95ca6ad）：solver/{challenges,cfsolve_backend,multicaptcha}.py + captchas/turnstile/solve.py（错误码白名单/结构化 stderr/verify solved 语义/timeout_s）；tests/{test_challenges,test_cfsolve_errors,test_multicaptcha}.py；site/{components/MetricCountUp.tsx,scripts/ui-shots.mjs,content/site.ts,data/benchmarks.ts}；计数 1357/59 全文档同步；evidence/code-review*.md、acceptance.json、site-v2 28 张截图；tag v6.7.2；删除已合并分支 feat/solver-v2。

- 子路径批次（b217aaa/d56782c/bffdf5b）：site/lib/paths.ts（新）、site/next.config.ts、components/{ui,SiteHeader,SiteFooter,Reveal,MetricCountUp}.tsx、components/pages/{Home,Docs,Security,Benchmarks}.tsx、app/(zh|en)/layout.tsx、app/global-not-found.tsx、app/globals.css、scripts/{check-basepath（新）,serve-static,live-e2e,button-matrix（新）}.mjs、tests/e2e/robustness.spec.ts（新）、scripts/deploy-gh-pages.ps1（BOM）、.github/workflows/site-ci.yml、site/package.json、site/README.md、CHANGELOG、workflow_status、test_ledger、证据 evidence/{site-subpath,live-e2e}-2026-12-13.json、plans/证据/ui-v1/basepath-check.json、reports/site-subpath-closeout-2026-12-13.md。

- v6.8.2 收口（12-14）：solver/{multicaptcha,compat,service}.py（validate_sub_urls 双入口、compat 顶层守卫、pre_actions/post_fetch 形状 400、real_page/verify 优先级）；tests/{test_multicaptcha,test_compat}.py；run.py（复审域 12 拆分 + 失败不中断 + --timeout）与 tests/test_runpy.py；site/{lib/paths.ts,components/{SiteHeader,Reveal}.tsx,scripts/{check-basepath,serve-static,live-e2e,button-matrix,verify-site}.mjs}；scripts/{deploy-gh-pages.ps1,turnstile_graft_e2e.py}；docs/{API.md,facts.json,openapi.json}、Dockerfile、docker-compose.yml；evidence/*2026-12-14*；reports/{acceptance-2026-12-14.md,release-6.8.2.md,change-report-2026-12-14.html}。
