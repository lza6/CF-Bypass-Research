# 独立代码复审 · service 域（v6.7.2..HEAD 10 提交 + v6.7.3 发版准备 diff）

> 审查方式：独立只读审查代理（general-purpose subagent，不继承实现方结论），两轮：
> r1 审 v6.7.2..HEAD 服务代码 + 工作树发版准备 diff（含测试修复），r2 复验修复后 diff。
> 审查基线：工作树 `4de2467` + 未提交发版准备改动；日期 2026-12-13。

## 结论

- **服务侧 10 个提交实现逻辑成立，无阻塞级代码缺陷。** 最终 **VERDICT: PASS**（r2 Approve）。
- 唯一的拦截点全部是发版收口项（openapi 头声明 / 状态源悬空引用 / 未跟踪证据文件），r2 已逐项复验关闭。

## 有罪推定核查结论（r1）

1. **三表一致**：`RETRY_AFTER_SECONDS`（`solver/service.py:288-303`）↔ `STATUS_BY_CODE`（`solver/errors.py:50-63`）↔ `RETRYABLE_BY_CODE`（`solver/errors.py:74-88`）。rate-limited 429/True/30、busy 429/True/2、browser-unavailable 503/True/30、not-configured 503/False/无头。`payload()` 输出 `code.value` 字符串，`retry_after_header` 的 `str().lower()` 取值链成立。
2. **`_send` 注入无 AttributeError 可达路径**：`solver/service.py:2500` 先归一 `headers = dict(headers or {})`；24 个 `_send` 调用点 payload 全为 dict；唯一显式 headers 调用是 405 的 `Allow`（`solver/service.py:2652`），不存在覆盖调用方 `Retry-After` 的路径。
3. **`Solver.close()` 三态覆盖**：线程从未启动（ident None）→ 直接关 store；已死 → 关 store；join 超时且存活 → 记警告跳过（`solver/service.py:2283-2308`）。`SqliteStore.close()` 幂等（`solver/cache.py:690-706`）。
4. **测试修复在根因层**：memory 护栏测试改子进程 probe 后断言仍是 `terminated_by_limit is True` 且 `limit_kind == "memory"`（未放宽）；probe 内 `timeout=120 > max_sec=60`，job 未生效时以 `time` 红、不会假绿。`fake_cloakbrowser` fixture 上移 `tests/conftest.py`，两个契约测试在任意子集顺序下独立成立。`test_runpy` 拦 `write_text` 后不再产生真实 evidence 污染。
5. **语言危险信号**：无裸 except（两处 `except Exception: pass` 为关闭路径且带注释）、无可变默认参数、无 3.13 专属语法（dict union `|` 为 3.9+）、3.11 兼容。
6. **实测**（代理实跑）：`.venv`(3.13.12) `pytest tests/ -q` → 1349 passed / 8 skipped in 142s；系统(3.14.3) → 1348 passed / 9 skipped（差 1 为 `tests/test_strategies.py:53` 引擎可用性参数化 skip，非台账错误）。定向：test_multicaptcha 86 passed、test_research `-k memory_limit or time_limit` 2 passed、test_runpy `-k accept_skip` 2 passed、test_service `-k inflight_limit_rejects_fast` 1 passed、test_acceptance_v41 `-k inflight_gate` 1 passed（真实 HTTP 429 + `Retry-After: 2`）。

## 修复闭环（r1 → r2）

| 项 | 修复 | r2 复验 |
|---|---|---|
| openapi 7 处 429/503 缺 `Retry-After` 声明 | 全部补齐（type string，描述含 30/2/30 与 not-configured 不带头） | `validate-openapi.mjs` ✅ 14 操作一致 |
| 状态源引用悬空的 workflow_status 节 | 已写入「批次：v6.7.3 收口（2026-12-13）」 | `rg "2026-12-13"` 非空，引用成立 |
| 未跟踪证据 / 0 字节测试产物 | loadtest 证据提交时入库；`co_test_phone.txt` 删除并入 `.gitignore` | 复验确认 |
| ci.yml Windows job 不覆盖 test_research | 新增步骤 `研究台预算护栏回归` | 行号复验存在 |
| `test_service` 的 503+busy 不真实组合 | 改为 429+busy=2、503+browser-unavailable=30 | 定向 1 passed |
| `facts._measured_at` 滞后 | 改 2026-12-13 并以 `--coverage-json` 实测重写 | validate-docs 13 处一致 |

## 边界（代理自述无法验证、不改变结论）

未执行 git add/commit（只读）、未跑 CI 与 Docker 构建、未跑线上部署（不在审查范围）。
