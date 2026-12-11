# change-index

批次 → 文件索引（自 2026-12-11 v6.7.0 收口）：

- 站点前端批次（743a288/bd9bc73/335df68）：site/app/globals.css、site/app/(zh|en)/layout.tsx、site/components/{ui,SiteHeader}.tsx、site/components/pages/{Home,Benchmarks,Docs}.tsx、site/tests/e2e/{site,viewport}.spec.ts、site/scripts/{ui-shots,check-bundle,check-acceptance,check-env,check-out}.mjs、site/package.json、.github/workflows/site-ci.yml。
- 验收门槛（9e54ec6）：evidence/site-{acceptance,ui-acceptance,frontend-2026-12-11}.json、evidence/code-review-site-*.md、plans/证据/site-v2/（30 张 JPEG）。
- v6.7.0 收口（79031b5）：用户 6.7.0 工作树（solver/tests/docs/README/CHANGELOG 等 100 文件）；.agent/skills 八件套；scripts/{deploy-gh-pages,rotate_logs}.ps1；38 文件 EOL 归一化。
- 复审二轮修复（1f8218d）：scripts/review_diff.py（--base/字节截断/未提交警告）、scripts/{rotate_logs,deploy-gh-pages}.ps1、tests/test_service.py（janitor 跨平台测试）。
- 站点 6.7.0 文案：site/content/site.ts（CTA「查看 API 文档」）、site/data/benchmarks.ts（tests.python 1312）。
