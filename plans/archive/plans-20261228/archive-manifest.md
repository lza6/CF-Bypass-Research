# 归档清单 archive-manifest（2026-12-28）

> 批次：`计划书/FlareSolverr兼容参考的结果计划指南.md` 归档删除（用户 2026-12-28 拍板，B-P1-1 收尾完成后）。本目录存副本，原件已删除；`git log -- 计划书/FlareSolverr兼容参考的结果计划指南.md` 仍可取回任意历史版本。
> 删除前条件（`.agent/skills/plan-doc-audit.md` §5）：全部工作包已闭环/关闭 ✅、无未决策项 ✅、已归档并校验 sha256 ✅、引用已解耦 ✅。

## 1. 归档与删除

| 原路径 | 归档路径 | 文档类型 | 任务台账结论 | 已闭环 | 已过时/不适用 | 未决策项 | 审计依据 | 删除时间 | 回滚方式 |
|---|---|---|---|---|---|---|---|---|---|
| `计划书/FlareSolverr兼容参考的结果计划指南.md` | `plans/archive/plans-20261228/FlareSolverr兼容参考的结果计划指南.md` | Phase A 参考对标与差距审计 + Phase B 实施记录（B-P1-1 / B-P2-1） | Phase A 全 DONE；B0 获批（Q1=立项、Q2=独立 token 参数）；B-P1-1 DONE（commit `5c4431d`，37 契约用例 + 全量 1503）；复审 4 轮 R4 PASS；Prowlarr 真机冒烟 DONE；B-P2-1 维持 BLOCKED（条件触发） | 是 | B-P2-1 条件触发未出现（非遗留） | 无 | 文档终版状态注记 + §6.5 表 + 「从当前状态到全部完成：收尾记录（2026-12-28，全部 DONE）」 | 2026-12-28 | `git checkout <删除前提交> -- 计划书/FlareSolverr兼容参考的结果计划指南.md` 或复制归档副本 |

## 2. 校验

```
899ae9552bc5bf9922dcae375e01003726e136cfeb3e964e0e293a26a9f278a2  FlareSolverr兼容参考的结果计划指南.md
899ae9552bc5bf9922dcae375e01003726e136cfeb3e964e0e293a26a9f278a2  plans/archive/plans-20261228/FlareSolverr兼容参考的结果计划指南.md
```

删除前比对：归档副本与原件 sha256 全等（mtime 保留）后才执行删除。

## 3. 引用解耦（删除前置条件）

| 文件 | 改写处数 | 说明 |
|---|---|---|
| `计划书/CF-Bypass-Research-项目总状态与待办清单.md` | 1 | 新增 §11 批次登记（B-P1-1 收尾 + 本归档） |
| `plans/README.md` | 1 | 目录约定表新增归档行 |
| `workflow_status.md` | 1 | 追加 B-P1-1 收尾与状态文件归档批次表 |
| `CHANGELOG.md` | 1 | `[Unreleased]` 文档段追加归档句 |
| `.agent/memory/{audit-history,change-index,decisions}.md` | 3 | 追加记录 |

## 4. 回滚

- 恢复原件：`git checkout <删除前提交> -- 计划书/FlareSolverr兼容参考的结果计划指南.md`，或 `cp -p plans/archive/plans-20261228/FlareSolverr兼容参考的结果计划指南.md 计划书/`。
- 引用回滚：`git revert <本批提交>`。
