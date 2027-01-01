# FlareSolverr 兼容层（`POST /v1`）接入指引

> 适用：客户端代码已经按 **FlareSolverr** 协议写好（Prowlarr、各类 scrape 工具），
> 希望零改动把 URL 指到本服务。接口契约全文见 `docs/API.md` 的「FlareSolverr 兼容层」一节。

## 它做了什么

- `POST /v1` 接受 FlareSolverr 的 `cmd` 命令：`sessions.create / sessions.list /
  sessions.destroy / request.get / request.post`。
- `request.get` 的流程：复用既有求解链路拿 `cf_clearance` → **一次性回放**（同 UA、同
  cookie）取目标页 → 按 FlareSolverr 的信封回 `solution{url,status,headers,response,cookies,userAgent,screenshot}`；
  跟随重定向后 `solution.url` 是最终 URL。
- `request.post` 同 `request.get`，但回放是 POST：`postData`（必需，urlencoded 字符串）
  按 `application/x-www-form-urlencoded` 原样作请求体发出，`solution.response` 是 POST
  落地页（对齐上游 FlareSolverr 的浏览器表单提交语义）；`returnOnlyCookies:true` 时 POST
  仍会真的发出（只省 `response`/`headers`，POST 响应的 Set-Cookie 照常进 `solution.cookies`）。
  重定向按浏览器语义：301/302/303 改 GET 丢 body，307/308 保方法保 body 重发。Prowlarr
  的 POST 型索引器走这条路（它取 `solution.cookies` + `userAgent` 自行重放原请求）。
- 目标无防护特征（探测结论，与 `/solve` 的 `route=auto` 同一套决策）时不求解，直接一次性回放
  返回页面 —— FlareSolverr 对无挑战页面就是这个语义（Prowlarr 的 FlareSolverr Test 会把
  `https://prowlarr.servarr.com/ping` 作为 `request.get` 的 url 发来，走这条路）；`returnOnlyCookies:true`
  同样先探测（无盾 → 不求解、直接回空页面信封）；有 `proxy` 时不探测（探测会绕过代理直连目标）；
  判定为不支持的防护（如 Kasada）时立即 error 信封，不白等一个超时。
- 不落盘、不缓存页面；SSRF 守卫、按域令牌桶、审计与 `/solve` 完全同一套。

## 快速开始

```bash
TOKEN=$(grep CF_SOLVE_TOKEN .env | cut -d= -f2)

# 1) 直接解一个 URL（默认会回填 solution.response 页面内容）
curl -s -X POST http://127.0.0.1:8878/v1 \
  -H 'Content-Type: application/json' -H "Authorization: Bearer $TOKEN" \
  -d '{"cmd":"request.get","url":"https://protected-site.example/","maxTimeout":60000}'

# 2) 只要 cookie（跳过回放，更快）
curl -s -X POST http://127.0.0.1:8878/v1 \
  -H 'Content-Type: application/json' -H "Authorization: Bearer $TOKEN" \
  -d '{"cmd":"request.get","url":"https://protected-site.example/","returnOnlyCookies":true}'

# 3) 会话流（cookie 粘性）
curl -s -X POST .../v1 -d '{"cmd":"sessions.create","session":"my-session"}'
curl -s -X POST .../v1 -d '{"cmd":"request.get","url":"https://...","session":"my-session"}'
curl -s -X POST .../v1 -d '{"cmd":"sessions.destroy","session":"my-session"}'

# 4) POST 型索引器（回放按 urlencoded 原样发 postData）
curl -s -X POST http://127.0.0.1:8878/v1 \
  -H 'Content-Type: application/json' -H "Authorization: Bearer $TOKEN" \
  -d '{"cmd":"request.post","url":"https://protected-site.example/search","postData":"q=test&page=1","maxTimeout":60000}'
```

## 鉴权：给 FlareSolverr 客户端的专用门

FlareSolverr 客户端（Prowlarr 等）**不会发送自定义 `Authorization: Bearer` 头**。
两种接法：

1. **推荐**：启动时加 `--flaresolverr-token <值>`（或环境变量 `CF_FLARESOLVERR_TOKEN`）。
   此后 `POST /v1` 额外接受 `x-auth-token: <该值>` 头；Bearer 主 token 照常可用。
2. 不改启动参数：客户端需能自定义请求头（送 `Authorization: Bearer <token>`），或在
   本机/内网用 `--no-auth` 联调模式（仅限可信网络）。

未授权的 `/v1` 请求返回主服务统一的 401 JSON（`error_code=unauthorized`）。

## Prowlarr 接入步骤

1. 本服务以 API 模式启动（`python solver/service.py --port 8878 --flaresolverr-token <值>`）。
2. Prowlarr → Settings → Indexers → 添加支持 FlareSolverr 的索引器（如 1337x）。
3. 在索引器的 FlareSolverr 设置里填：Host = 本机地址（如 `http://127.0.0.1:8878`）。
4. 若 Prowlarr 版本支持自定义头，加 `x-auth-token: <值>`；不支持则保持服务端
   `--flaresolverr-token` 为空（沿用 Bearer）并让 Prowlarr 走带 Bearer 的反向代理；
   纯内网联调可直接 `--no-auth`。
5. 保存后点 Test：Prowlarr 会打 `POST /v1`（`request.get` 或 `sessions.list`）。
6. 首次冷求解 15–25 秒属正常（浏览器后端）；命中缓存后秒级。
7. 若索引器报超时，把 FlareSolverr 超时调大（≥ 60000ms）；`maxTimeout` 缺省 60000、换算为秒并夹到 [5, 300]，
   是整次请求（`request.get` / `request.post`）的总预算（探测 + 求解 + 回放共用，探测耗时会从求解预算里扣）。预算用尽一律
   超时错误信封；带 `session` 时已解出的凭证已落会话，可直接复用。
8. 同一个 Prowlarr 常用于多个索引器 → 可开 `session` 复用（`sessions.create` 后请求带同名 session）。
9. 排障：本服务 `/logs?lines=50`（Bearer）看最近事件，`event=flare_v1` 为兼容层请求。

## 不支持与边界（显式报错，不静默）

| 项 | 行为 |
|---|---|
| `request.post` 缺 `postData` | HTTP 500 error 信封：`Error: postData is not specified`（`postData` 非字符串同样拒绝） |
| `screenshot` | 恒 `null`（不支持） |
| `returnRawHtml` / `waitInSeconds` / `disableMedia` 等 FlareSolverr 杂项字段 | 接受但忽略 |
| 请求级 `proxy` | 求解语义同 `/solve`（仅 cfsolve 纯协议后端支持请求级出口）；回放与求解走**同一出口**：`http://` 代理经 `_ForcedProxy` 走同代理（不受 no_proxy/系统代理例外绕行），`socks5`/`https` 代理只用于求解（`returnOnlyCookies:true` 可用；要回放时求解前就报 error 信封） |
| `GET /` | 仍是本服务只读状态页（不是 FlareSolverr index）；探测请打 `POST /v1` |
| 目标无防护 | 不求解，直接一次性回放返回页面（对齐 FlareSolverr；Prowlarr 的 FlareSolverr Test 即此路径） |
| 目标为不支持的防护（如 Kasada） | 立即 500 error 信封（`Error: 该站使用的防护本服务不支持：…`），不白等超时 |

## 常见错误（信封 `message`）

| message | 含义 / 处置 |
|---|---|
| `Error: url is not specified` | `request.get` / `request.post` 缺 `url` |
| `Error: postData is not specified` | `request.post` 缺 `postData`（或 `postData` 不是字符串） |
| `Error: Unknown command: '…'` | cmd 不在 5 个支持命令（sessions.create / list / destroy、request.get、request.post）之内 |
| `Error: The session doesn't exist.` | `sessions.destroy` 给了不存在的会话名 |
| `Error: Too many sessions (max 512)` | 会话表满（上限 512）且无可淘汰的会话。v6.10.1 起满员时先淘汰最久未用的**无代理**空闲会话（LRU）；带 proxy 或正在处理的会话不淘汰（全为这类会话时仍返回本错误） |
| `Error: Internal error` | 未预期异常；对外文案固定，异常详情只在服务端日志（`event=internal` + stderr traceback） |
| `Error: Error solving the challenge. Timeout after N seconds.` | 求解超时（逐字对齐 FlareSolverr 实际信封）；调大 `maxTimeout` 或稍后重试 |
| `Error: <求解失败原因>` | 未解出（出口 IP 被提分等）——看 `/logs` 的 `stage` / `error_code` |
| `Error: 目标解析到受限地址（…），已拒绝` | SSRF 守卫拒绝私网目标（联调可 `--allow-private-hosts`） |

> 会话是进程内内存态：服务重启后清空（与 FlareSolverr 一致），上限 512 个，满员时淘汰最久未用的
> **无代理空闲**会话（LRU，v6.10.1 起；带 proxy 的会话不淘汰——淘汰后同名重建会静默改走直连）。
> `session_ttl_minutes` 0 = 不过期，
> 大于 0 则读时过期；带不存在的 session 名调用 `request.get` / `request.post` 会**隐式新建**（对齐上游语义），新建时继承
> 本次请求的 `proxy`（之后不带 proxy 的请求沿用同一出口）；隐式新建的会话在拿到凭证前就失败会回滚
> （不留空壳会话；显式 create 的、带 proxy 的、并发在途的都不删），凭证已落会话后的失败（如回放预算耗尽）不回滚。
