# 归档清单 archive-manifest（2026-12-17）

> 批次：计划文档归档删除（用户拍板，2026-12-17，两轮）。第一轮根目录 `参考的结果计划指南.md`；第二轮根目录 `验证码求解参考的结果计划指南.md`（用户拍板「不管他了，删掉吧」，B-P2-3 许可确认不再追）。本目录存副本，原件已删除；`git log -- <原路径>` 仍可取回任意历史版本。
> 删除前条件（`.agent/skills/plan-doc-audit.md` §5）：全部工作包已闭环/关闭 ✅、无未决策项 ✅、已归档并校验 sha256 ✅、引用已解耦 ✅。

## 1. 归档与删除

| 原路径 | 归档路径 | 文档类型 | 任务台账结论 | 已闭环 | 已过时/不适用 | 未决策项 | 审计依据 | 删除时间 | 回滚方式 |
|---|---|---|---|---|---|---|---|---|---|
| `参考的结果计划指南.md`（仓库根） | `plans/archive/plans-20261217/参考的结果计划指南.md` | Phase A 参考对标分析与路线图（WP-01..WP-09 / M0–M5） | 9/9 工作包已处置：WP-01/05/06/08/09 DONE（v6.7.1/v6.7.3）；WP-04/07 DONE（v6.9.0）；WP-03 DONE（真机 A/B 完成，修 cookie 晚到缺陷，screen 偏移补丁不采纳）；WP-02 CLOSED（最小实验未通过，按闸门不写代码）；M0–M5 全 DONE；§9 用户补充信息全部已解决（Q-1..Q-5） | 是 | WP-02 属实验未通过关闭（非遗留） | 无 | 文档状态注记 + §6.8、§6.9、§8；`计划书/计划文档审计-20261217.md` | 2026-12-17 | `git checkout <sha> -- 参考的结果计划指南.md` 或复制归档副本 |
| `验证码求解参考的结果计划指南.md`（仓库根） | `plans/archive/plans-20261217/验证码求解参考的结果计划指南.md` | Phase A 上游↔副本差分审计与路线图（B-P1-1 / B-P2-1 / B-P2-2 / B-P2-3） | B-P1-1 real_page 接线、B-P2-1 post_fetch 逐条 SSRF 守卫、B-P2-2 verify_url 暴露 DONE（v6.7.1）；Phase B 复审 C1 修复；真机机械链路 PASS（`evidence/graft-turnstile-e2e-2026-12-14.json`）；B-P2-3 许可归属书面确认 PENDING → 用户 2026-12-17 拍板「不管他了」不再追（关闭）；真机 stealth 属外部二进制边界 | 是（3/3 代码项） | B-P2-3 用户拍板放弃；真机 stealth 外部 | 无（用户已拍板） | 文档状态注记 + Next Gate 注记；现役代码核验 `tests/test_multicaptcha.py` 127 passed | 2026-12-17 | `git checkout <sha> -- 验证码求解参考的结果计划指南.md` 或复制归档副本 |

## 2. 校验

```
0da6e66895cbf43172a51237da582d86e52b72530c280f94ba597373c4cc3107  参考的结果计划指南.md
0da6e66895cbf43172a51237da582d86e52b72530c280f94ba597373c4cc3107  plans/archive/plans-20261217/参考的结果计划指南.md
bdf255fb1fe877e8387a5a95ba8c613b5fd77de94dd94922f73993b01be60cbb  验证码求解参考的结果计划指南.md
bdf255fb1fe877e8387a5a95ba8c613b5fd77de94dd94922f73993b01be60cbb  plans/archive/plans-20261217/验证码求解参考的结果计划指南.md
```

删除前比对：归档副本与原件 sha256 全等（mtime 2026-12-17 14:19:15 +0800 保留）后才执行删除。

## 3. 引用解耦（删除前置条件）

| 文件 | 改写处数 | 说明 |
|---|---|---|
| `计划书/CF-Bypass-Research-项目总状态与待办清单.md` | 3 | §8 标题与两处「详见」改指归档路径；新增 §10.2 归档记录 |
| `计划书/计划文档审计-20261217.md` | 1 | 末尾追加解析注记，不改写其判定 |
| `plans/README.md` | 1 | 目录约定表新增归档行 |
| `workflow_status.md` | 1 | 追加本批记录（历史扫描记录保留原样，属追加式账页） |
| `CHANGELOG.md` | 1 | `[Unreleased]` 文档段 |
| `.agent/memory/{audit-history,change-index,decisions}.md` | 3 | 追加记录 |

第二轮（`验证码求解参考的结果计划指南.md`）：

| 文件 | 改写处数 | 说明 |
|---|---|---|
| `计划书/CF-Bypass-Research-项目总状态与待办清单.md` | 2 | 新增 §10.3 归档记录；§3 遗留语义以 §10.3 为准 |
| `计划书/计划文档审计-20261217.md` | 1 | 解析注记追加本轮 |
| `plans/README.md` | 1 | 目录约定表新增归档行 |
| `workflow_status.md` | 1 | 追加本批记录 |
| `CHANGELOG.md` | 1 | `[Unreleased]` 文档段 |
| `.agent/memory/{audit-history,change-index,decisions,known-issues}.md` | 4 | 追加记录；known-issues 许可条目标注用户拍板关闭 |

历史审计报告（`计划文档审计-20261211`..`20261216`）、`evidence/`、`plans/archive/` 旧归档中的提及属历史留痕，不改写。

## 4. 回滚

- 恢复原件：`git checkout <删除前提交> -- 参考的结果计划指南.md`，或 `cp -p plans/archive/plans-20261217/参考的结果计划指南.md ./`。
- 引用回滚：`git revert <本批提交>`。
