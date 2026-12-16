# add-new-feature

适用：跨模块功能（新后端、新采集器、新 CLI 子命令）。

前置读取：`docs/项目规格.md` §边界（什么不承诺）、`policy.md`、相关模块的现有测试、`计划书/CF-Bypass-Research-项目总状态与待办清单.md`（状态源）。

步骤：
1. 在总状态清单登记任务卡（ID/范围/验收），避免双源状态——`workflow_status.md` 只做批次账页。
2. TDD：先写会失败的测试（`tests/`），再最小实现；禁止放宽现有断言。
3. 逐模块覆盖率门禁：新模块必须登记进 `docs/coverage-policy.json`（未登记=直接红）。
4. 同步文档：README、docs/00-索引、相关专题 md；站点涉及面时同步 site/content。
5. 验收：`run.py verify`；UI 面 `run.py ui`（70 项）；业务链 `run.py e2e`（40 断言）；真调用 `run.py realcalls`（46 项）。
6. 提交与发布按 `release-checklist.md`。

验收标准：新功能的用户路径有真浏览器/真进程断言，不是单元测试自嗨。
回滚：feature flag 或 revert commit；数据面变更必须先备份。
常见坑：新环境变量必须同时进启动提示、docs、SKILL、站点 docs 页四处（G-06 教训）。

## 证据要求

- `evidence/<task>.json`（或 `plans/证据/` 下同名文件）记录：改动文件清单、每条验收命令+退出码、覆盖数字、截图/矩阵路径。
- 新增环境变量写进 `docs/` 与站点 docs 页后，用 `node scripts/validate-docs.mjs` 的 exit 0 作为证据。
- 未实际跑过的层级标"待验证"，不得写成通过。
