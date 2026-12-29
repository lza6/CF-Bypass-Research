# 深度复核报告（2026-12-30，v6.10.1 发布后补审）

范围：v6.10.1 批次（tag `v6.10.1` @ `b56a1d2`，发布后收尾 `3bca3e5`）+ 四类验收（accept #4 @ `ec8e009`）+ 站点 r12（导出 `964911a` / gh-pages `50ef8c5`）。
补做上一轮交底写明「没做」的三件事：**人眼逐图审**（后端 17 张 / 站点 132 张抽样）、**`/v1` 真进程 E2E**、**GitHub Pages/CDN 与账号级设置实测**。

## 1. 结论

- **人眼审**：后端 5 张 + 站点 6 张实看，未见改版级缺陷；2 条 P3 观察记录（状态页/控制台顶栏按钮不对称；研究快照日期易误读）。
- **`/v1` 真进程 E2E**（新建 `scripts/e2e_flare_v1.py`，18 项）：**首跑抓到 1 个真缺陷 V09**——`request.get` + `returnOnlyCookies:true` 对无盾站点会进求解、跑满 `maxTimeout` 后回 500 超时信封（探测条件只看「要回放」，该组合被跳过）。已修：无 proxy 时一律探测；修后 **18/18**（6.1s）。
- **回归**：`pytest tests/test_flaresolverr_compat.py tests/test_service.py` 121 passed；全量 `run.py verify --skip-research-doctor` **exit 0**：pytest 1502 passed / 8 skipped（1510 收集）、solver 覆盖率 91.48%（70 模块门禁全过）、validate-docs 13 处一致、openapi 15 操作、gates 26/26、Go vet+test、findings 54、e2e 40/40、smoke、hygiene、service-report 13 端点。
- **边界补证**：GitHub Pages 头（`Cache-Control: max-age=600` 等）与账号级设置（无分支保护 / rulesets 空 / pages built）实测入 §4。

## 2. UI 逐项复核

### 2.1 后端状态页 / 控制台（实看 5 / 17 张，`plans/证据/ui-*.png`，accept #4 实产）

| 画面 | 观察 | 判定 |
|---|---|---|
| `ui-ready-statuspage.png` | 三卡（健康 / 在途请求 / 最近事件）+ 11 扩展类型 chips + 出口段；顶栏 token 输入 / 保存 / 刷新 / 自动刷新；页脚注明 token 只存 sessionStorage | 通过 |
| `ui-ready-console.png` | 四卡（服务状态 / 缓存与命中 / 研究资产 / 最近错误）+ 审计日志区（自动刷新 checkbox + 刷新）；顶栏有「清除 token」 | 通过 |
| `ui-degraded-statuspage.png` | 顶部黄横幅「`/health` 返回 503（state=degraded），服务正在自愈或启动中：卡片来自本次响应，可能不完整。」；browser dead 红字 | 通过 |
| `ui-wedged-statuspage.png` | 红底 `wedged` 徽章 + 「处置」行（`wedge_restart` 未开启：请手动重启该 worker…）+ 卡死原因 `budget=45s` | 通过 |
| `ui-audit-console-320.png` | 320 宽卡片纵向堆叠；审计表在卡片内横向滚动（`#audit { overflow-x:auto }`，v6.9.1 修）；整页无横向溢出 | 通过（表内滚动为既定取舍） |

其余 12 张（dark/stale/invalid-token/no-token/proxy/320/360 等）与 v6.9.1 深度复核同构（`evidence/ui-visual-audit.json`、`reports/deep-review-2026-12-17.md` 已逐图过）；6.10.0/6.10.1 未改 UI 代码（accept #4 ui 域无实 diff）。

### 2.2 站点（实看 6 / 132 张，`plans/证据/site-v2-2026-12-30/`）

| 画面 | 观察 | 判定 |
|---|---|---|
| `light-1440-home-full.jpg` | 首屏标题/三指标/装饰场景与六段内容完整；「已知限制（必须读）」为 udemy 撤回后的表述 | 通过 |
| `light-320-home-full.jpg` | 单列堆叠，无横向溢出 | 通过 |
| `light-1440-changelog-vp.jpg` | 6.10.1 头条渲染正确、**不含 QPS 数字**（r11 P2 修复可见）；6.10.0 / 6.9.1 卡片正常 | 通过 |
| `light-1440-benchmarks-vp.jpg` | 方法 / 延迟对比 / 数据表渲染；导出 HTML 复核含 `1510` 与 `go test -race（含 TLS 指纹回放选项用例）` | 通过 |
| `interact-360-menu-open.jpg` | 移动菜单展开 6 项，点击区清晰 | 通过 |
| `interact-360-scene-selected.jpg` | 场景墙选中 turnstile → 标题行「turnstile 6–8 s · 官方测试 sitekey; 纯协议」联动 | 通过 |

### 2.3 P3 观察（不改，记 known-issues）

- 状态页顶栏有「自动刷新」但**无「清除 token」**（控制台有「清除 token」而无「自动刷新」——自动刷新在审计卡里）。两页顶栏按钮不对称；想清 token 得去控制台或清 sessionStorage。
- 控制台「研究资产 · 上次快照 2026/11/4 15:24:51」是静态研究快照日期，容易被误读为“数据过期 bug”；无功能影响。

审计 JSON：`evidence/ui-visual-audit-2026-12-30.json`（含实看清单与 limitations）。

## 3. `/v1` 真进程 E2E（本轮新增 `scripts/e2e_flare_v1.py`，18 项）

为什么补：四类验收里能打真进程的三条轨（`e2e_local.py` 40 项、`verify_real_calls.py` 46 项、`run.py smoke`）**都不打 `/v1`**；`/v1` 此前只有 `tests/test_flaresolverr_compat.py` 的 in-process 用例（同解释器 ThreadingHTTPServer）+ 一次手工 Prowlarr 冒烟。in-process 用例跳过「按文档起进程 → 读 token 文件 → 真 HTTP → `/shutdown` 退出码」。

覆盖（真进程 `solver/service.py --allow-private-hosts --flaresolverr-token` + 本地无盾目标站）：

| # | 断言 | 结果 |
|---|---|---|
| V01–V02 | 服务 ready；token 文件生成（只记长度） | PASS |
| V03–V06 | 无 Bearer 401 / 错 Bearer 401 / `x-auth-token` 200 / 错 `x-auth-token` 401 | PASS |
| V07–V08 | `sessions.create` → `session=e2e-s1`；`sessions.list` 含之 | PASS |
| V09 | `request.get` + `returnOnlyCookies:true`：200 ok、`solution.response==""`、不超 1 次探测命中 | **首跑 FAIL → 修复后 PASS** |
| V10 | `request.get` 真回放：`solution.status=200`、正文含 `hello flare v1`、`solution.cookies` 含 `sess`（Set-Cookie 回填） | PASS |
| V11 | `/hop` 302 → `/final`：`solution.url` 以 `/final` 结尾、正文 `hello flare v1 final`、cookies 含 `done` | PASS |
| V12 | 带 `session` 的 `request.get` 复用 | PASS |
| V13–V14 | `request.post` → 500 拒绝信封（含 `request.post`）；未知 cmd → 500 `Unknown command` | PASS |
| V15 | 畸形 JSON → 400（主服务契约） | PASS |
| V16 | `sessions.destroy` → 200 ok，list 不含 | PASS |
| V17–V18 | `/shutdown` 202 + 进程退出码 0；日志无 Traceback | PASS |

**V09 缺陷与修复**（`[Unreleased]` 第一段）：

- 现象（修前）：`POST /v1 {"cmd":"request.get","url":<无盾>,"returnOnlyCookies":true,"maxTimeout":30000}` → 30 秒后 500 `Error: Error solving the challenge. Timeout after 30 seconds.`。
- 根因：`_flare_request_get` 的探测条件写的是 `if not only_cookies and not proxy:`（v6.10.0 注释「returnOnlyCookies 不需要页面，保持原链路」）——于是该组合直接进求解；无盾页面永远拿不到 `cf_clearance`，求解必然失败。上游 FlareSolverr 对该组合是开页取 cookie 后成功返回。
- 修复：`if not proxy:`（无 proxy 即探测；有 proxy 时仍不探测——探测会绕过代理直连目标）。无盾 → 不求解、直接回空页面信封。`returnOnlyCookies` 与普通请求在「无盾站点」上口径统一。
- 测试同步（`tests/test_flaresolverr_compat.py`）：True 首次请求多 1 次探测命中（`n` → `n+1`）、`" TRUE "` 文案改为探测走缓存、maxTimeout 夹取断言改为先置瞬时探测再测（探测耗时的扣减仍由后半段 `slow_probe` 断言）；`test_request_get_unprotected_target_returns_page_without_solving` 折入 `returnOnlyCookies` 子断言（200 / response 空 / cookies 空 / 不回放）。
- 文档同步：`docs/API.md`（探测只在「无 proxy」时做；`returnOnlyCookies:true` 同样走探测）、`docs/FlareSolverr兼容.md`（无盾 bullets；顺带澄清 Prowlarr Test 的 `/ping` 是 `request.get` 的 url，不是 GET `{host}/ping`）。

## 4. 边界补证（实测）

### 4.1 GitHub Pages 响应头（2026-12-30 `curl -sI`）

```
HTTP/1.1 200 OK
Server: GitHub.com
Content-Type: text/html; charset=utf-8
Last-Modified: Tue, 29 Dec 2026 20:51:35 GMT
ETag: "6b341d57-f918"
Cache-Control: max-age=600
x-proxy-cache: MISS
x-github-edge-region: japaneast
Strict-Transport-Security: max-age=31556952
```

- 结论：页面按 `max-age=600` 缓存（改内容后最坏 ~10 分钟陈旧）；本轮实测部署（Pages build 20:51:10Z success，Last-Modified 20:51:35Z）后约 25s 内 `curl /changelog/` 已见 `6.10.1`。
- `Age: 0`、`x-proxy-cache: MISS` 为首次请求；边缘区域 japaneast。

### 4.2 GitHub 账号级设置（`gh api`）

- `branches/master/protection` → 404 `Branch not protected`；`rulesets` → `[]`（未配必需检查 → `site-ci.yml` path 过滤的 Pending 风险当前不适用，见 backlog 第八轮 FL-4）。
- `pages` → `status: built`、`build_type: legacy`、`cname: null`、`custom_404: true`、`html_url: https://lza6.github.io/CF-Bypass-Research/`。
- 仓库：`default_branch: master`、`private: false`、`has_pages: true`。

### 4.3 全量 verify @ 本批工作树

`python run.py verify --skip-research-doctor` → exit 0（pytest 1502 passed / 8 skipped、solver 91.48%、70 模块、validate-docs 13、openapi 15、gates 26/26、go vet+test、findings 54、e2e 40/40、smoke、hygiene、service-report）。

## 5. 遗留（未做/外部，非本轮可解）

- D-2 Search Console / Bing / 百度验证（需账号）；D-3 英文母语审校签字（`site/content/EN-REVIEW.md` 仍 pending，需人工）；R-3 上游 PR（需上游仓库）——记录在总状态 §3.5。
- 复审 P2 未改项与 backlog 第八轮（FL-1 `request.post`、FL-2 400/413 信封、B-29..B-38 等）维持排期，不在本批。
