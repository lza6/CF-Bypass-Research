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

## 前置读取

`policy.md`、`release-checklist.md`、`plans/README.md`（证据目录规则）、当前 `git log --oneline -5` 与 `git status`。

## 验收标准

- 回滚后挂掉的门禁命令与相邻门禁均重新通过，且有命令+退出码记录。
- 触发→处置→复验三段写入 `evidence/` 或 `workflow_status.md`；未闭环项如实列出。
- 现场（失败输出、日志尾、`git status`）在处置前已保存。

## 证据要求

- 失败命令完整 stderr、回滚 commit SHA、复验命令输出；站点回滚记录 gh-pages 的 `deploy:` commit SHA。
- 证据不含 token/cookie 明文（只写长度或 REDACTED），不手工编辑生成物，重跑命令再生。

## 常见坑

- 工作树未提交改动直接 `git checkout`/`reset` 会丢现场——先 `git stash push -m <说明>` 或 commit 到临时分支。
- gh-pages 回滚后 Pages 重建有 1–2 分钟传播窗口，别在窗口内判死。
- `.ps1` 无 UTF-8 BOM 在 Windows PowerShell 5.1 下直接解析失败，回滚脚本同样要检查。
- 整体回滚一个版本区间用 `git revert --no-commit vOLD..vNEW && git diff --cached --quiet vOLD && git commit`：先 `--no-commit` 合进暂存区并校验暂存树等于旧 tag，再一次性提交（v6.9.1→v6.9.0 已实测无冲突；区间里即使夹着杂散 revert 与恢复提交也成立）。别直接 `git revert vOLD..vNEW` 后期待"一个提交"。
- 来源不明的提交（如 D-02 杂散 revert `c06bbf0`/`9340f6f`/`d73c6e0`）出现在发布命令之后：先停推，`git log --reflog --format='%h %cI %s'` 对齐时间线，再以 revert-of-revert 恢复（`74dc0c9`），不要 `reset --hard`；恢复后核对树与上一个良好提交逐文件一致。
