# 独立代码复审

- generated_at: 2026-12-29T20:31:24
- duration_sec: 429.9
- diff_bytes: 23426
- untracked_included: (none)
- exit_code: 0

---

P0: none
P1: none
P2 | tests/test_flaresolverr_compat.py:148 | `store.ensure("s0")` 把 s0 置为在途且从未 `release`，因此溢出时 s0 保留是「在途不淘汰」保证的，不是断言所说的「刚 ensure 过 → 不再最久未用」；即使 `ensure` 完全不刷新 LRU，本测试也照样通过 | 若实现只按创建顺序淘汰（ensure 不 touch last_used），长期活跃的旧会话会在空闲间隙被错误淘汰，本测试无法发现 | `store.ensure("s0"); store.release("s0")` 后再 `create("one-more")`，或在后续 `ensure("s0")` 检查后成对 release，再断言 s1 被淘汰、s0 保留。
P2 | tests/test_flaresolverr_compat.py:125 | 注释宣称「多 release 无害」，但 `discard_if_empty("racer")` 已把会话删除，这次多余 `release` 之后没有任何断言验证它真的无害 | 若 `release` 按名字维护独立计数器且不 clamp（如 `active[name] -= 1`），会话被删后残留 -1，同名重建并 `ensure` 后在途计数为 0，`discard_if_empty`/淘汰会在请求仍在跑时删掉会话；本测试完全覆盖不到 | 在多余 `release` 后重新 `create("racer")` 并 `ensure("racer")`，再 `release` 一次并断言 `discard_if_empty("racer") is False`（证明多余 release 未污染计数）。
P2 | tests/test_flaresolverr_compat.py:675 | `fake_monotonic` 按「第 2 次调用即 +10000」推进时钟，测试隐式依赖 `_flare_replay` 在首跳前恰好只调用一次 `_mono`（算 deadline） | 若实现做正常重构（如首跳前也用 `deadline - _mono()` 计算剩余 socket 超时），首跳会在发请求前就 TIMEOUT，`len(seen)` 仍为 `hop_before`，测试以错误原因失败，与逐跳复检语义无关 | 不要在调用序号上做假设：改为在 `/redirect-to` 实际被请求后推进时钟（例如由 target 处理器或基于 `len(seen)` 触发），或断言首跳已发生后再切到过期时间。
P2 | tests/test_flaresolverr_compat.py:588 | 注释写「数字 1 等其它真值也不算」，但测试断言 `returnOnlyCookies: 1` 为真并跳过回放，注释与断言直接矛盾；同时字符串 `"1"` 按当前规则会为假而数字 `1` 为真，API 契约按 JSON 类型分裂 | 调用方传 `"1"` 会走完整探测+回放（意外打到目标站、超时风险），而传 `1` 不会；维护者按注释修改实现会立刻破坏现有断言 | 明确并统一契约：要么只接受 bool/`"true"`/`"false"`、其它形状返回 400 并测试，要么修正注释并补充 `"1"`/`0` 的用例把旧真值行为钉死。
VERDICT: PASS
