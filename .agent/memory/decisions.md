# decisions

- 2026-12-11 发行策略（用户拍板）：站点修复并入 6.7.0 批次统一发版；不单独打 v6.6.1；CHANGELOG 于收口时一并写。
- 2026-12-11 6.7.0 收口（用户拍板）：由本代理接手提交与收口（含 5 红灯时代遗留）；工作树批次整体入库，`.claude/` 本地配置不提交。
- 2026-12-11 部署（用户拍板）：先 GitHub Pages 项目页占位（https://lza6.github.io/CF-Bypass-Research），CF Pages 待凭证；为此 check-env 允许 URL 带 path 并强制与 SITE_BASE_PATH 一致。
- 2026-12-11 复审通道：以 `claude -p`（review_diff.py）为准；提交后用 `--base` 审发版 diff（工作树干净=空短路）。网络不稳时退 `HTTPS_PROXY=http://127.0.0.1:10808`。
- 2026-12-11 覆盖率门禁不可降：Linux 上 service.py 差 0.2pt 的处置是**加跨平台 janitor 测试**而非调低 85；policy 允许降门槛但红线禁止放宽断言，优先补测。
- 2026-12-11 复审判级规则：P1 全部实锤修复后重审；scripts 域经历 3 轮（网络失败与真实 FAIL 混合，报告以最终一次为准）。
- 2026-11-30 文档治理（承袭）：`计划书/CF-Bypass-Research-项目总状态与待办清单.md` 是唯一状态源；`workflow_status.md` 为批次账页；三份旧文档已归档 plans/archive/。
