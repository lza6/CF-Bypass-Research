## v6.7.1（2026-12-12）

### 错误契约与 cfsolve 错误映射
- `/solve` 错误响应新增 `retryable`：不支持厂商、sitekey 不匹配、widget 渲染失败显式 false；超时/网络/限流类 true。Go 客户端读取，旧服务端缺字段行为不变。
- cfsolve 错误映射覆盖 7 类，判据取自 `vendor/cfsolve` 源码真实 Display 文案；不再依赖不会出现在 stderr 的变体名。
- turnstile 验证路径补 `verify_success`；站点拒收 token 时 `error` 写明原因（`solved` 仍表示 token 已拿到）。

### 万盾嫁接层契约
- `turnstile_x` 接线 `real_page` 与 `verify_url`+`verify_payload`；`hcaptcha` 接线 `real_page`。
- `post_fetch[].url` / `verify_url` / `page_url` 逐条过 SSRF 守卫；畸形 `post_fetch` 参数期 400。

### 公开站
- 视觉与 SEO 升级：oklch 双主题色板、分层入场与滚动视差、3D 灯光重配、FAQ/关键词/内链收口。
- 按钮级验收矩阵与复制反馈三态；Playwright 46/46；CSP/content/SEO/对比度门禁全绿。

### 验证
- pytest 1326 passed / 9 skipped；Go `-race` 59 Test；`run.py verify` 15 步；E2E 40/40；UI 70/70；loadtest 4,827 QPS / p99 14.46ms / 0 错；site build+Playwright 46/46；CI `ci` + `site-ci` 双绿。
- 独立复审两轮：reviewer 子代理 Request Changes（真实判据缺失、测试用不可达文案）；claude -p 第二轮 FAIL（进度行误判、retryable 语义矛盾）——全部修复并复验（`evidence/code-review-6.7.1-service.md`）。

### 回滚
- 代码：`git revert <commit>`；站点：对 gh-pages 上一 deploy commit revert 后推送。
