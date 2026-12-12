# incident-rollback

适用：验证变红、发布失败、部署异常。

立即动作（0-10 分钟）：
1. 停止继续变更；保存现场：失败命令完整输出、`git status`、日志尾。
2. 判定影响面：污染的是代码、证据、还是部署产物。
3. 回滚手段按对象：
   - 代码：`git revert <sha>`（禁止 reset --hard / force push）；工作树未提交改动先 `git stash push -m <说明>` 保留。
   - 站点部署：gh-pages 分支 revert 上一次 `deploy:` commit 并推送（Pages 自动重建）；或重跑 `scripts/deploy-gh-pages.ps1` 于旧 SHA。
   - 证据/数据：`evidence/` 与 `plans/证据/` 是生成物，重跑对应命令即可再生；不手工编辑。
4. 复验：回滚后重跑挂掉的门禁命令 + 相邻门禁（如 revert service.py 则 verify + e2e）。
5. 留痕：`evidence/` 或 workflow_status 记录 触发→处置→复验 三段。

禁止：删除测试让它绿、放宽断言、在未备份时删数据文件、跳过 CI。
已知坑：本机全局 NODE_ENV=development 会让站点 build 崩（_global-error useContext）——构建用 NODE_ENV=production；uv shim 拦截 python，用 `C:/Python314/python.exe` 或 `uv run`。


补充：gh-pages 部署 commit 的 SHA 若带 `-dirty` 表示内容含未提交改动，回滚时不能用它对账 HEAD；先用 `git diff <deploy-sha> -- site/` 确认差异再决定 revert 目标。
