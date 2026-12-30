# v6.10.2 — FlareSolverr /v1 returnOnlyCookies 无盾修复 + /v1 真进程 E2E + 发布后深度复核

发布日期：2026-12-30

## 修复

- FlareSolverr `/v1`：`request.get` + `returnOnlyCookies:true` 现在无 proxy 时也先做无盾探测——此前该组合对无盾站点会进求解、跑满 `maxTimeout` 后回 500 超时信封（`scripts/e2e_flare_v1.py` V09 实抓）；修后无盾站点直接回空页面信封、不求解。带 proxy 的 `returnOnlyCookies` 仍不探测（同出口承诺），属已知限制（known-issues）。
- 站点：`site/content/site.ts` 行尾在 6.10.2 引入时被写成 CRLF（整文件 diff 噪声）→ 还原 LF（`a81b7d8`，r13 P2）；zh 6.10.2 文案补「无 proxy 时」限定。

## 新增

- `scripts/e2e_flare_v1.py`：`/v1` 兼容层真进程 E2E 18 项（真起 `solver/service.py` + 本地无盾目标站；401/错 Bearer、x-auth-token、sessions.create/list/destroy、request.get(returnOnlyCookies)、request.get 回放 + 302 逐跳 Set-Cookie、带 session 复用、request.post 与未知 cmd 信封、畸形 JSON 400、`/shutdown` 退码 0、日志无 Traceback）。补上 e2e_local / realcalls / smoke 都不打 /v1 的盲区。
- 发布后深度复核：`reports/deep-review-2026-12-30.md` + `evidence/ui-visual-audit-2026-12-30.json`（人眼审后端 5 + 站点 6 张；2 条 P3 观察）；GitHub Pages/CDN 头与账号级设置实测。

## 测试

- `tests/test_flaresolverr_compat.py` 断言同步 + 无盾用例折入 `returnOnlyCookies` 子断言；`evidence/e2e-flare-v1-2026-12-30.json` 18/18。
- `docs/API.md`、`docs/FlareSolverr兼容.md` 口径同步（探测只在无 proxy 时做；`returnOnlyCookies` 同样走探测）。

## 复审（v6.10.1..HEAD，12 域 claude -p）

- accept #5 聚合 PASS：service / scripts / tests-b 三域实审 PASS，9 域空 diff SKIP。
- service 域首轮 FAIL 的 P1（“no_challenge 分支可能回放”）复验不成立：回放段仍受 `if not only_cookies:` 门控（in-process 测试 + e2e V09 实证 `response_len=0`）；其 P2（returnOnlyCookies+proxy 无盾站仍进求解）记为已知限制。带裁决上下文重跑 service r2 PASS（0 P0/P1/P2）。
- 站点复审 r13 PASS（2 P2）→ `a81b7d8` 修 → r14 PASS（1 条文案 nitpick 记录不改）。

## 验收

- 四类验收（accept #5）：UI 70/70 / 真实调用 46/46 / E2E 40/40 / 复审 PASS；verify exit 0（pytest 1510、1502+8、solver 91.48%、validate-docs 13、openapi 15、gates 26/26、Go 60、findings 54、e2e 40/40、smoke）。
- 站点：最终树本地门禁全绿 → 导出 `a81b7d8` → gh-pages `85e1f02` → live-e2e 14/39/axe 0、HTTP 24/24 → r14 PASS → site-acceptance 重签（code_sha `a81b7d8`）。
- CI：`ci` 52644428606 @ e628eac / 52648504813 @ 058cd1b / 52650015948 @ a81b7d8 / 52655072031 @ e1b6677（closeout）success；`site-ci` 52657168687（tag `v6.10.2`，`ACCEPTANCE_REQUIRE_MASTER=1`）success。Release：https://github.com/lza6/CF-Bypass-Research/releases/tag/v6.10.2

## 回滚

- 功能回退：`git revert 8f7bb3f`（/v1 修复 + e2e 脚本）或整体回退到 v6.10.1；站点回滚到 gh-pages `50ef8c5`（导出 964911a）或对旧 SHA 重跑 `scripts/deploy-gh-pages.ps1`。
- 无数据迁移、无数据库/配置格式变更。
