# 独立代码复审汇总

| 领域 | 结论 | 详细报告 |
|---|---|---|
| service | FAIL | `evidence/code-review-service.md` |
| ui | SKIP | `evidence/code-review-ui.md` |
| core-detect | SKIP | `evidence/code-review-core-detect.md` |
| core-mcp | SKIP | `evidence/code-review-core-mcp.md` |
| core-runtime | SKIP | `evidence/code-review-core-runtime.md` |
| runtime-go | FAIL | `evidence/code-review-runtime-go.md` |
| site-app | SKIP | `evidence/code-review-site-app.md` |
| site-tooling | SKIP | `evidence/code-review-site-tooling.md` |
| scripts | FAIL | `evidence/code-review-scripts.md` |
| tests-core | PASS | `evidence/code-review-tests-core.md` |
| tests-a | SKIP | `evidence/code-review-tests-a.md` |
| tests-b | PASS | `evidence/code-review-tests-b.md` |

VERDICT: FAIL

（5 个领域有实 diff 参审，7 个领域空 diff 记 SKIP）

失败领域（复审进程非 0 退出，报告缺失或残缺）：service, runtime-go, scripts
