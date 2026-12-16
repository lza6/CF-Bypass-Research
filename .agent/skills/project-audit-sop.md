# project-audit-sop

适用：全项目终局审计（用户下达"把项目当即将交付产品审计"时）。

1. 读记忆与规则：`~/.claude/skills/`（four-track-acceptance、release-closeout-acceptance）、AGENTS.md、policy.md、test_ledger.md、计划书总状态清单、workflow_status.md。判过时。
2. 事实基线：结构/栈/构建/测试/部署命令实跑；`git status` 盘点工作树与新产物。
3. 需求矩阵：把用户语料逐句拆成需求点，映射到文件/门禁/证据；三态：闭环/部分/未闭环。
4. 盲点扫描 10 层（交互/API/业务/数据/衔接/配置/工程/测试/安全/并发），不适用写明原因。
5. 先攻击承重假设（"验收过了"依赖哪条假设），再列缺陷 P0-P3，每条带证据与触发路径。
6. 修复：小改、追上下游、同步测试与文档；每项后立刻跑相邻门禁。
7. 四轨验收收口：verify / UI 截图 / realcalls / e2e / 独立复审 → acceptance.json。
8. 文档同步 + 技能/记忆沉淀 + 结构化报告（12 节）；未闭环项如实列出。
纪律：报告里每个"已完成"必须能指向命令输出或证据文件；发现"已声明完成但证据缺失"优先揭穿并修复。

## 前置读取

`AGENTS.md`、`policy.md`、`test_ledger.md`、`计划书/CF-Bypass-Research-项目总状态与待办清单.md`、`workflow_status.md`、`.agent/skills/` 全部技能、`docs/facts.json`（数字事实源）。

## 验收标准

- 需求矩阵逐条三态（闭环/部分/未闭环），每个"闭环"指向命令输出或证据文件。
- 盲点扫描十层每层写出结论或不适用原因；P0–P3 发现带证据与触发路径。
- 修复后相邻门禁通过；未实际运行的验证在报告中标"待验证"。

## 证据要求

- `evidence/final-audit-<date>.json`：基线（HEAD、门禁命令+退出码）、findings 清单（来源/严重级/处置）、修复文件、验证记录、回滚点、未闭环项。
- HTML 报告中的测验附自测分数与答案，分数 ≥80%。

## 回滚

- 审计批次单独 commit，可整体 `git revert`；站点文件改动触发重新部署与 `site-acceptance` 重绑，不在本轮顺手改 `PROD_PATHS` 内文件。
- 审计发现的严重问题修复前先 `git stash`/备份工作树，保留原现场。

## 常见坑

- 只读审计子代理可能把历史文件误报为问题（如 `plans/证据` 大样本已审计豁免），每条发现先对照当前工作树复验。
- 本机 PATH 里 shim 拦截 `python` 会让启动脚本静默无输出，用 `.venv/Scripts/python.exe` 或 `uv run` 复测。
- 外部联网搜索可能不可用，需在报告如实记录通道状态，不把未检索写成已查证。
