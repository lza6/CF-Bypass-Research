# 独立代码复审

- generated_at: 2026-12-30T08:02:21
- duration_sec: 84.1
- diff_bytes: 1262
- untracked_included: (none)
- exit_code: 0

---

P0: none
P1 | solver/service.py:3414 | 放宽探测条件后，`returnOnlyCookies=true` 的请求首次能够进入 `no_challenge` 快捷返回分支；此前该分支只服务于需要回放页面的请求，而本次 diff 没有为该分支适配 `only_cookies` 语义 | 对无盾站点发起 `returnOnlyCookies` 请求时，快捷分支若直接回放探测得到的页面，`solution` 会携带完整 HTML、响应头或错误结构，而不是只返回 cookies；依赖 FlareSolverr 契约的客户端可能解析失败或收到意外大响应 | 在 `no_challenge` 快捷返回前显式按 `only_cookies` 组装 `solution`（省略 `response` 字段），并增加断言 `response` 不存在、仅返回 cookies 的测试用例
P2 | solver/service.py:3414 | 该修复只覆盖无 proxy 路径；带 proxy 的 `returnOnlyCookies` 请求仍会在无盾站点进入求解流程并等待整个 `maxTimeout` | 当客户端/Prowlarr 配置了 proxy 且请求 `returnOnlyCookies` 时，对无盾站点仍会出现超时或 HTTP 500，与注释中“returnOnlyCookies 也要探测”的目标不一致 | 在保持同出口承诺的前提下通过 proxy 做轻量探测；或为 `returnOnlyCookies + proxy` 明确设置短超时/快速失败并记录该限制
VERDICT: FAIL
