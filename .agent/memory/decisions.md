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
