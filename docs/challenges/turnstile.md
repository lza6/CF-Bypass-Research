# 挑战类型：`Turnstile`（以及一个常见混淆）

> 一句话：**Turnstile 不是 `cf_clearance`。** 本仓库实现 Turnstile token 求解
> （`want=turnstile`），2026-12-13 起覆盖交互式 widget（需要点复选框的情形），
> 验证口径是官方测试 sitekey 的真浏览器 E2E，**尚未**做真实站点验证；
> 它产出的是一次性 token，**不能**当 clearance 缓存复用。

## 最短可行解法

```bash
curl -s -X POST http://127.0.0.1:8878/solve -H "Authorization: Bearer $TOKEN"   -H 'Content-Type: application/json'   -d '{"url":"https://target/","want":"turnstile","sitekey":"0xAAAA...","action":"login"}'
# → {"ok":true,"solved":true,"want":"turnstile","token":"...","token_field":"cf-turnstile-response",
#    "cacheable":false,"expires_in":300,...}
```

把 `token` 塞进目标页面的 `cf-turnstile-response` 字段（或目标站自己的回调）提交。

**实现要点（前两条是早期真机踩出来的，3/4 是 2026-12-13 官方测试 key 实测）**
1. **必须在目标 origin 下渲染 widget**：token 绑 origin，换个域拿到的交上去会被拒。
   做法是 `route.fulfill` 拦截目标文档 URL、直接返回本地存根页。
2. **必须显式 `turnstile.render()`**：用 `api.js?render=explicit` 时**不会**自动渲染
   `.cf-turnstile` 元素；只放个 div 会白等到超时（第一版就是这么错的，真机 60s 拿不到 token）。
   现在用 `render=explicit` + 主动 render + 轮询读取。
3. **交互式 widget 必须点一下。** widget 通过 `postMessage`（`source=cloudflare-challenge`，
   `event=interactiveBegin`）表示"要人点"；存根页把它落成 `<html data-cf-interactive="1">`，
   `_collect_token` 在 token 未出时点击 checkbox（最多 2 次、间隔 4.5s，点不出来退回纯等待）。
   只轮询不点会一直空转到 deadline —— 这就是 2026-12-13 修掉的缺口。
4. **不要用 `window.*` 传信号。** camoufox 下 Playwright `evaluate` 跑在隔离世界：
   页面脚本写的 `window.__cf_token/__cf_err` 读不到（token 实际一直走 DOM 隐藏 input 回退）。
   两个世界共享的只有 DOM，所以交互标记与 token 都从 DOM 读。

## 实测证据

| 项目 | 事实 |
|---|---|
| 本仓库实现 | `want=turnstile`（存根页渲染 widget + 轮询 token；2026-12-13 起交互式 widget 自动点击） |
| 交互式验证（2026-12-13） | 官方测试 key `3x00000000000000000000FF`：旧实现 8–40s 无 token；新实现 4/4 成功（5.25/5.38/10.27/10.47s）。恒通过 key `1x00000000000000000000AA`：11.65s，无回归。零真实站流量 |
| 抽样 | 53 站中触发挑战的 6 站 `cType` 全部 `managed`，未见 Turnstile 类型的独立挑战 |
| 数据点 | 公开报告与参考项目普遍把两者分开处理：`cf-turnstile-token` 这类工具产出的是 `cf-turnstile-response`，不是 `cf_clearance`（`D:\参考项目\cf-turnstile-token\README.md`） |

## 踩的坑

1. **最大的坑是把两者当成同一个东西。** `cf_clearance` 是**站点级 cookie**（绑域+IP+UA，可缓存复用约 30 分钟）；`cf-turnstile-response` 是**一次性 widget token**（绑 action/cdata/页面会话）。拿后者当年底前者的"替代品"会直接走偏。
2. **别把"某工具 1 秒出 token"当成能力可迁移。** 那类工具多是把请求转发到付费 API（其 README 自己写明 `--proxy` 是为了"让求解与你的爬取 IP 一致"），本地没有任何可复用的求解实现。
3. **`sitekey` 与页面绑定。** 同一个站不同页面/不同 action 的 sitekey 可能不同，硬编码一个必然失败。
4. **静默空转比报错更贵。** 交互式 widget 没人点就永远不出 token，表现为"求解满预算后 unsolved"，
   日志里看不出原因；排查时先看 widget 是否在要人（`data-cf-interactive`），再看点击坐标是否命中。
5. **点击不是越多越好。** 两次仍不出 token 就停手等 —— 重复点击没有额外收益，还会放大"被判定为机器"的风险。

## 不可行的分支

- ❌ 用 `cf_clearance` 的求解流程去拿 Turnstile token（产物不同）。
- ❌ 把 Turnstile token 塞进 `Cookie` 头当 clearance 用。
- ❌ 在没有真实需求时先实现 Turnstile 支持——本仓库范围明确是"页面级 clearance + 回放"。

## 附：回放层的判断顺序（与 Turnstile 无关，但常被一起问）

当回放返回 403 时，按成本从低到高排查：

1. **cookie 是否过期**（看 `expires`，别拍 30 分钟）；
2. **UA 是否与求解时一致**（不一致必然失效）；
3. **出口 IP 是否变了**（求解与回放必须同出口）；
4. 以上都对，再用同 cookie + 同 UA 换三种 TLS 指纹交叉验证（本仓库实测 steamdb 三指纹均 200，说明该站不严查 JA3；**这是 n=1 的证据，不可外推**）；
5. 只有在"某一种指纹能过、其余不过"时，才说明是 TLS/HTTP2 指纹问题——此时兜底方案要同时覆盖 TLS 与 HTTP/2 两条轴，裸 uTLS 只覆盖前者。
