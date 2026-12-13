# 独立代码复审

- generated_at: 2026-12-13T15:39:00
- duration_sec: 133.8
- diff_bytes: 5988
- untracked_included: (none)
- exit_code: 0

---

P0: none

P1: none

P2 | solver/service.py:1478 | 单次点击失败路径的耗时上界是 `len(TURNSTILE_WIDGET_SELECTORS) × 500ms`；两次点击即约 `2N×500ms`，且点击块之后才执行 `time.sleep(POLL_INTERVAL)` 与 deadline 检查，会越过 `_collect_token` 的 deadline 预算 | 调用方给的是接近硬超时的预算（如 8s）且选择器有 3~4 个时，实际返回可晚 3~4s，上层 page 可能已被关闭，最终错误被记为"页面读取异常"而非"超时" | 每个选择器用 `min(500, max(0, (deadline - time.monotonic())*1000))`，并在点击块后立刻 `if time.monotonic() >= deadline: break`

P2 | solver/service.py:1508 | `last_attempt` 初始化为 `0.0`，首轮 `since_click = time.monotonic()`（即机器/容器 uptime），而不是"很久以前" | 在刚启动的容器里 uptime 可能只有几秒，若 `turnstile_should_click` 内有 15~30s 点击冷却，首次点击会被无谓推迟到冷却满足之后 | 初始化为 `-math.inf`（或首轮显式传 `since_click=math.inf`）

P2 | solver/service.py:1467 | 新增的交互点击分支（`_click_turnstile` 的选择器回退、0 尺寸跳过、`attempts` 上限、config 错误早退）在 diff 中没有任何测试覆盖 | 后续改动把 `attempts` 上限或错误早退改坏时，只有真实站点的交互式 widget 才能暴露，回归不会被 CI 捕获 | 加单测：mock `bounding_box` 分别抛异常/返回 0 宽 0 高/正常，断言两次失败后不再调用；mock `page.evaluate` 返回含 config 类 `error` 的 state，断言抛出 `retryable=False` 的 SolveError 且未发生点击

P2 | solver/service.py:1531 | `widget_error = str(state["error"])` 后立即 `raise`，该分支绕过了循环尾部统一的 `if widget_error:` 收尾逻辑（错误截断/错误码解析/stage 归因），形成了两套 Turnstile 错误出口 | 若尾部收尾逻辑后续补充了错误码白名单或文案映射，config 类错误会静默使用另一套 `hint` 文案，运维看到的提示与其它 Turnstile 失败不一致 | 把 config 判定只作为"提前 break 并标记 `non_retryable`"，统一在尾部收尾块里抛出 SolveError

VERDICT: PASS
