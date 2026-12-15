<!-- graft:start -->
## Graft — repo context graph

This repo is indexed in `graft/`: small linked markdown nodes that explain each
system and carry exact file:line spans, kept in sync with the code through git.

For ANY task here — understanding how something works, finding where code lives,
or scoping a change — get context from the graph before grepping or opening
source files. Re-ask freely (it's cheap) and reuse literal identifiers you
already have (symbol, error string, file name) as the query. New to this repo?
Run `graft map` first — a token-budgeted orientation (dir clusters, hubs,
hotspots), no LLM, no key.

- Run `graft ask "<your question>" --source` → ranked nodes with the relevant
  code spans inlined (each hit's ≤8-line crux by default; `--full` for whole
  definitions when the crux isn't enough). Match the tool to the task shape:
  for understanding or editing, the top node IS the answer — cite its
  `covers:` file:line spans and edit straight from `--source`. For
  exhaustive tasks ("every occurrence / every caller of this pattern"), ranked
  results are top-N, not complete — run `graft grep "<literal>"` instead
  (exhaustive over indexed files, grouped by enclosing symbol), falling back
  to raw `grep -rn` only for unindexed files.
- `graft skeleton <file>` → every definition's signature + span, ~10× cheaper
  than reading the file; use it to skim an API surface.
- `graft callers <symbol>` gives precomputed, exact edges — who calls this.
  Add `--direction out` for what it calls, or `--depth N` to walk
  transitively for the full blast radius. For structural questions, skip
  ranking and use this directly.
- Or browse: `graft/INDEX.md` lists every node; follow the links.
- Monorepos and folders of multiple repos rank fairly across sub-projects —
  hits carry `[scope/]` labels naming which one they're from. Narrow with
  `graft ask "<task>" --in <scope>/` once you know where you're working.

If a returned span is truncated ("+N more lines"), open the file at that exact
range before finalizing. Only open source files when a node genuinely lacks a
needed detail, and then at the exact file:line the node points to — never
re-read whole files.

After big code changes, refresh the graph with `graft build` (deterministic,
no API key, $0).
<!-- graft:end -->


## 四类验收流水线（2026-11-12 定稿）

- 一键：`python run.py accept`（verify → UI 截图 → 真实调用 → 真实 E2E → 独立代码复审 → 汇总）。
- 单轨：`run.py ui` / `run.py realcalls` / `run.py e2e` / `run.py review`。
- 汇总证据：`evidence/acceptance.json`（passed/partial/failed）；缺任一轨即非 passed。
- 复审通道：`claude -p` 独立进程按领域拆分（scripts/review_diff.py）；子 Agent 通道不作验收依据。
  单域失败/超时不再中断整轮：缺报告的域记 UNKNOWN 判 FAIL，汇总列出失败域；跑前会删同名旧报告（旧 PASS 不冒充本轮）。
- 通用 SOP：`~/.claude/skills/four-track-acceptance/SKILL.md`。

## 工程规则（每轮开工先读）

1. **先读记忆与技能**：`.agent/memory/{audit-history,verified-scope,known-issues,decisions,tested-scope}.md`、`.agent/skills/*`、`policy.md`、`test_ledger.md`、`计划书/CF-Bypass-Research-项目总状态与待办清单.md`。读完先判过时：过时的更正，未过时的跳过重复劳动，把力气放在未审计、未验证、高风险处。
2. **先读代码再改代码**：断言"应该能运行"不算验证；能跑就跑。改动前追调用方与被调用方，改完同步测试、文档、配置、部署说明。
3. **先思考再动手**：目标、范围、关键假设、验证方式写清楚再改；多个合理方案时选一个并记下取舍，别停在原地等。
4. **验收与证据**：任何"通过/完成/可用"必须附本次实际执行的命令、退出码与输出摘要，落 `evidence/<task>.json`。禁止伪造退出码、把静态阅读当运行验证、把 mock 当真实集成。
5. **禁止假闭环**：占位实现、假数据、TODO、注释掉的功能都不算完成；文档写"已完成"不作证据。
6. **回滚与留痕**：不可逆操作先备份、先列清单、留回滚命令；删计划文档须走 `.agent/skills/plan-doc-audit.md` 的四条门槛（全闭环/无未决策/已归档/无引用）。
7. **代码审查零容忍**：独立通道是 `claude -p`（`scripts/review_diff.py --base`），子 Agent 不作验收依据；P0/P1 必须修完，P2 可登记但要有编号与修法；修复-复验最多 3 轮，超限记录未解决问题。
8. **禁止重复造轮子、禁止大幅重构**：优先复用项目已有实现；小改逻辑 bug，不重写模块。
