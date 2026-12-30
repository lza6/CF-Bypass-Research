# 独立代码复审

- generated_at: 2026-12-30T08:03:40
- duration_sec: 104.9
- diff_bytes: 5188
- untracked_included: (none)
- exit_code: 0

---

P2 | tests/test_flaresolverr_compat.py:1016-1025 | 新加的 returnOnlyCookies 无盾子用例用 `len(seen) in (before, before + 1)` 并附文案「不得回放」，但 `seen` 只记录发往目标站点的请求，探针本身也计入；当探针命中缓存时，"回放了一次但结果被丢弃" 与 "只探测了一次" 都是 `before + 1`，断言无法区分 | 若 `_flare_request_get` 将来回退成"仍然回放取页面但对 returnOnlyCookies 丢弃 response"，信封仍是 200/`response == ""`，该断言依旧通过，回归被漏掉 | 把探针与回放分开计数（探针加标记头/独立计数器或在 `seen` 里记录请求特征），然后硬断言回放计数为 0，而不是允许 +1

P2 | tests/test_flaresolverr_compat.py:672,683,692 | 测试开头已把 `_probe_for_route` monkeypatch 成瞬时返回 None，但紧随其后的断言文案仍写「无 proxy 时先探测，探测耗时已扣」，且下界放宽到 `4.9` / `299.9`；瞬时探针下实际值应≈5.0 / 300.0，0.1s 的容差在测试设定里没有来源 | 若实现错误地扣掉一个固定开销（如 50–90ms）或从错误的变量里扣，本断言仍通过；同时文案误导后续维护者以为这里验证了耗时扣减（真正验证在 slow_probe 段） | 在探针被 mock 为瞬时的前提下收紧为 `>= 4.99` / `>= 299.99`，并把文案改为说明探针已被置为瞬时、耗时扣减由后续 slow_probe 段断言

VERDICT: PASS
