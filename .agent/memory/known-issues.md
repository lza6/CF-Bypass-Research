# known-issues

- [环境] 本机全局 NODE_ENV=development 会让站点 next build 崩于 /_global-error（useContext null）；构建必须 NODE_ENV=production。CI 无此变量。
- [环境] PATH 首位 `python` 是 trailofbits modern-python uv shim（拦截 uv 以外的用法）且 `uv pip` 被禁；用 `C:/Python314/python.exe` 或 `uv run python`。
- [环境] claude CLI 网络不稳（ECONNREFUSED / stream EOF）；可退 `HTTPS_PROXY=http://127.0.0.1:10808`（v2rayN mixed 端口）。
- [门禁] Linux CI 上 solver/service.py 覆盖率低于 Windows（win-janitor 分支不可达）→ 已加跨平台 janitor 循环测试（1f8218d）；若 CI 仍红需查其它平台差异行。
- [站点] 移动档 LHCI 受机器负载抖动（同构建 91 vs 99），warn 级设计容忍；未做"连跑 N 次中位数"。
- [部署] GitHub Pages 项目页需 SITE_BASE_PATH=/CF-Bypass-Research 与 NEXT_PUBLIC_SITE_URL 同 path；check-env 已强制一致性。
- [残留] plans/证据/site-v2 截图 JPEG q85；fullPage 仅关键页（体积 3.7MB）。
