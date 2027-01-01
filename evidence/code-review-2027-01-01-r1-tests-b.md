# 独立代码复审

- generated_at: 2027-01-01T16:59:20
- duration_sec: 202.9
- diff_bytes: 7262
- untracked_included: (none)
- exit_code: 0

---

P0: none
P1: none
P2 | tests/test_flaresolverr_compat.py:1183 | 所有 `request.post` 测试共用 `post_target`，其 `do_GET` 无条件下发 `__cf_bm`，未覆盖无防护站点的直连回放分支 | 若实现只在探测到 `__cf_bm` 时才走回放，无防护站点会错误地跳过 POST 或返回求解错误，而本套测试仍全绿 | 给 `post_target` 增加禁用 `__cf_bm` 的开关，并补一条无防护 POST 直放测试
P2 | tests/test_flaresolverr_compat.py:1203 | 重定向测试只覆盖 307 和 302；未覆盖 301/303/308，且 307 跟进 POST 未断言 `Content-Type`、UA、Cookie 等头被保留 | 实现把 308 当 302 改 GET，或在 307 重发时丢掉 `Content-Type`，测试仍通过 | 参数化 301/303/307/308，并在 307 的 `/posted` 断言 `content-type`、UA 与 cookie 保留
P2 | tests/test_flaresolverr_compat.py:1168 | `postData` 校验未测空字符串，且非字符串分支只断言 message 含 `postData` | 实现用 `if not postData` 判空，会把合法空表单体当成缺失而返回 500，测试无法发现 | 增加 `postData: ""` 的 200 回放用例，并对 dict/list/None 分别断言明确的类型错误
P2 | tests/test_flaresolverr_compat.py:1203 | 新增 POST 重定向测试均为同主机；没有 POST 跨主机重定向（或重定向到内网/回环）用例 | 307/308 跨主机时若客户端继续携带 `cf_clearance`/`postData`，现有 GET 跨主机测试不会覆盖该泄露路径 | 增加跨主机 307/308 目标，断言 cookie/postData 不随重定向外发或重定向目标被 SSRF 守卫拦截

VERDICT: PASS
