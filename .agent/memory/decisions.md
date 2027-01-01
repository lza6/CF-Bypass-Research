# decisions

- 2026-12-11 发行策略（用户拍板）：站点修复并入 6.7.0 批次统一发版；不单独打 v6.6.1；CHANGELOG 于收口时一并写。
- 2026-12-11 6.7.0 收口（用户拍板）：由本代理接手提交与收口（含 5 红灯时代遗留）；工作树批次整体入库，`.claude/` 本地配置不提交。
- 2026-12-11 部署（用户拍板）：先 GitHub Pages 项目页占位（https://lza6.github.io/CF-Bypass-Research），CF Pages 待凭证；为此 check-env 允许 URL 带 path 并强制与 SITE_BASE_PATH 一致。
- 2026-12-11 复审通道：以 `claude -p`（review_diff.py）为准；提交后用 `--base` 审发版 diff（工作树干净=空短路）。网络不稳时退 `HTTPS_PROXY=http://127.0.0.1:10808`。
- 2026-12-11 覆盖率门禁不可降：Linux 上 service.py 差 0.2pt 的处置是**加跨平台 janitor 测试**而非调低 85；policy 允许降门槛但红线禁止放宽断言，优先补测。
- 2026-12-11 复审判级规则：P1 全部实锤修复后重审；scripts 域经历 3 轮（网络失败与真实 FAIL 混合，报告以最终一次为准）。
- 2026-11-30 文档治理（承袭）：`计划书/CF-Bypass-Research-项目总状态与待办清单.md` 是唯一状态源；`workflow_status.md` 为批次账页；三份旧文档已归档 plans/archive/。

- 2026-12-12 站点收口拍板（用户四项）：P-1 复审重试 claude -p 原通道（实测 timeout 阻塞，不降级不伪造）；P-2 关键词补内容承载（how 第 6 节 + docs cf_clearance + FAQ 8 条）；P-3 视差与数字滚动保留并回写美学计划 §4.5 修订；P-4 后端万盾嫁接批次由本会话验证并提交收口。
- 2026-12-12 版本线（C3 偏离登记）：12-11 拍板"站点并入 6.7.0"，v6.7.0 先发后站点批次改打非语义 tag site-2026-12-12 并在 release notes 与总状态清单 §0.1 写明，不伪造语义版本。
- 2026-12-13 v6.7.3 门禁可靠性三决策：①memory 护栏测试改子进程 probe 隔离（根因未定，语义零放宽，直调 30/30 为等价证据）；②test_multicaptcha 两个契约测试的 cloakbrowser stub 由 test_captchas_offline 本地 fixture 上移 tests/conftest.py 共享（消灭跨文件顺序依赖）；③测试不得写真实 evidence/（write_text 拦截；marker 只由正式 accept --skip-* 产生）。
- 2026-12-13 run_wrapped 进程拓扑修复：不用"枚举后代 assign"（仍有竞态），改 CREATE_SUSPENDED→assign→ResumeThread（race-free；trampoline 在 job 内时其 spawn 的 worker 自动继承）。代价=~50 行 ctypes 辅助；收益=研究台 `research run` 的内存护栏对真实 worker 生效（此前只 cap 住 46KB launcher）。
- 2026-12-14 SSRF 守卫归位：子 URL 校验下沉 `multicaptcha.validate_sub_urls(body, check_target)`，供显式 `want` 与 `route=auto` 两条入口共调；兼容入口在 `_run_mc` 补顶层 host 校验。理由：三处各判一份必然漂移（本轮就是这么漏的）。
- 2026-12-14 复审轨道容错：单域 `claude -p` 非 0 退出不再中断后续域（收集 `failed` 后继续）；缺报告的域记 UNKNOWN 判 FAIL；跑前删除上一轮同名报告（否则旧 PASS 冒充本轮结论）；`--timeout` 透传（默认仍 1800s）。起因：site-app 域连续两次撞 1800s 超时，而同一 diff 曾 468s 完成 —— 属模型服务长尾，不靠放大超时解决。

- 2026-12-16 D-07：`计划书/` 六份原件保留（归档副本 plans/archive/plans-20261216/ 就绪），未满足删除门不删。
- 2026-12-16 复审门禁规则：只接受行首 `VERDICT: PASS|FAIL`；域切片事实用 --context 随 diff 传给复审进程，不在复审器里放宽判定。
- 2026-12-16 测试数变更必须连带三处同步（docs/facts.json、site/data/benchmarks.ts、site/content/site.ts changelog）+ 重新部署 gh-pages + 重新生成 site-acceptance.json，因为 check-acceptance 绑定 code_sha/export_sha/页面计数。
- 2026-12-16 site-acceptance 绑定：code_sha/export_sha 016b6de、deploy gh-pages f633f37、review covered_sha 016b6de（r6/r7 PASS）。

- 2026-12-17：站点 `site/**` 生产路径内容缺陷（S-1..S-8）不在审计提交中顺手修——任何一处都会使 `site-acceptance.json`（016b6de/f633f37）失效，必须伴随导出、部署、独立复审的完整站点发布轮；本轮只修不在 PROD_PATHS 的 `site/README.md` 并逐条登记 backlog。
- 2026-12-17：审计 Workflow 网关失败维度（docs/api/skills）不重开大轮；api 契约以 validate-openapi + tests 域实跑为准，docs/skills 由主控直接核验修复。
- 2026-12-17 第二轮：计划文档删除门仍未满足（12 未完成/34 部分完成/11 阻塞；4 条删除门 3 否 1 是），维持 D-07，不做任何删除。
- 2026-12-17 第二轮：站点内容 S-1..S-8 仍留待独立站点发布轮（PROD_PATHS 绑定）；服务错误体 AP-7/8 留待 service 批次；本轮仅修 CI/workflow、OpenAPI/API 文档契约与审计文档。
- 2026-12-17 第二轮：兼容层认证按实际行为表述为 bearerAuth-only（body.clientKey 在 description 说明），不保留 OpenAPI 匿名可选语义。
- 2026-12-17 挂机批：`ci.yml` 的 action 全部钉 40 位 commit SHA（`git ls-remote refs/tags/vN` 解析，checkout/setup-node/upload-artifact 与 site-ci 同 SHA）；代价是升级 action 需手动改 SHA，收益是不受 tag 移动影响。
- 2026-12-17 挂机批：`site-ci.yml` 的 tag 触发保持不变——GitHub 对 tag push 不评估 `paths` 过滤，任意 tag 都会触发 site-ci 且 `ACCEPTANCE_REQUIRE_MASTER=1`；这是刻意的发版门（tag 树必须与版本/facts/changelog 同树），不按调研建议加 `branches: [master]`。
- 2026-12-17 挂机批：整体回滚到 v6.9.0 的命令已实测——临时 worktree 跑 `git revert --no-commit v6.9.0..v6.9.1` 无冲突，`git diff --cached --quiet v6.9.0` 退出 0（暂存树与 v6.9.0 一致）。
- 2026-12-17 挂机批：OWASP 调研的 tag 签名 / artifact attestation / CODEOWNERS / site-evidence sha 登记 backlog 第七轮，不在本批执行（均需新钥匙或改工作流，收益与维护成本不成比例）。
- 2026-12-17 挂机批收口：保持测试收集数 1466——`-32603` 协议循环断言并入 `test_main_processes_stdio_lines` 而非新增函数；新增测试函数会迫使 facts.json、site/data/benchmarks.ts、site-acceptance 整轮重做。
- 2026-12-17 用户拍板：删除根目录 `参考的结果计划指南.md`——全部 WP 已处置（WP-02 实验未通过关闭、WP-03 补丁不采纳均属已处置结论），无未决策项；按 plan-doc-audit 归档（`plans/archive/plans-20261217/`）+ 解耦引用后删除。
- 2026-12-17 用户拍板：删除根目录 `验证码求解参考的结果计划指南.md`，B-P2-3（`captchas/` 许可归属书面确认）不再追、真机 stealth 留外部边界；归档 `plans/archive/plans-20261217/` 后删除。
- 2026-12-28 用户拍板：B-P1-1 收尾后归档删除 `计划书/FlareSolverr兼容参考的结果计划指南.md`（全部批次 DONE，B-P2-1 条件触发 BLOCKED 属已处置）；按 plan-doc-audit 归档（`plans/archive/plans-20261228/`）+ 解耦引用后删除；追加一个 docs(plans) commit 到 master，不 push。
- 2026-12-29 v6.10.0 收口：复审对"预算用尽"的两轮相反建议取 FlareSolverr 语义——`maxTimeout` 为整次 request.get 总预算（探测+求解+回放共用），用尽回超时错误信封（不伪装 200 空页），带 session 时凭证已落会话不丢；`--flaresolverr-token` 与 Bearer 主 token 并存（`_authorized_flare` 不匹配回落 `_authorized()`）；cookie 作用域按 RFC 6265（secure 仅 https、path 段前缀、host-only 精确匹配、Domain 必须 domain-match 响应 host、3xx/最终响应 Set-Cookie 回填会话）。
- 2026-12-30 v6.10.1：会话失败回滚按「谁建谁删」改为 _implicit 标记 + discard_if_empty 五重守卫（隐式、仍空、无 proxy、无在途、本实例 token）——显式 sessions.create / 带 proxy 出口粘性 / 并发 join / 已存凭证都不删；回滚不再看 sess_was_new（并发 join 的失败方也能清掉隐式空会话）。bp21 直连模式子进程 env 剥离 HTTP(S)_PROXY/ALL_PROXY/BP21_PROXY（Go Transport 默认 ProxyFromEnvironment）。真机 A/B 失败 5/5 触停后不再花预算（12 批余 4 未用）。
- 2026-12-30 v6.10.2：/v1 无盾探测条件取「无 proxy 即探测」（`request.get` 无论 returnOnlyCookies 与否；有 proxy 时不探测——探测会绕过代理直连目标破坏同出口承诺，returnOnlyCookies+proxy 无盾站仍进求解作为已知限制）。站点复审 r13 的 2 条 P2 先修（a81b7d8：site.ts LF 还原 + zh 补「无 proxy 时」）再重新部署/复审 r14/重签，不在旧绑定上带病签收。
- 2026-12-30 终局审计：`计划书/v6.10.0发布摘要与发布计划.md`（T-04..T-13 10/10 已闭环，§11 无未决）满足四条删除门 → 归档 `plans/archive/plans-20261230/`（sha256 全等）+ 解耦 4 处引用后删除；六份 2026-12-16 原件维持 D-07 保留（删除门①②仍不满足）。归档前在 §14 末尾补时点注记，指明 §9/§12/§13 的 2026-12-29 状态句为时点快照。
- 2027-01-01 v6.11.0：版本号取 minor（6.10.2 → 6.11.0）——整站视觉改版 + 新依赖 motion@15.1.0 属能力变化；Vibe P1–P6 与处刑复审收口（r5–r9）并入同一版本；版本锚点 7 处（facts / openapi / Dockerfile / compose / 项目规格 / CHANGELOG / site.ts）。r9 的 6 条 P2 与 r10 的 2 条 P2 登记不改；sev 分档：P1 必改、P2 记录。
