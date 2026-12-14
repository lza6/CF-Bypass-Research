# v6.8.2 四轨验收与发布报告（2026-12-14）

> 状态：进行中（复审最后一域与发布/部署回填后定稿）。本文件随验收证据一同提交。

## 1. 范围

- 后端：万盾三条分发入口 SSRF 统一、`turnstile_x`/`hcaptcha` real_page 与 verify、参数形状 400。
- 站点：语言切换水合归一、按钮矩阵/线上验收回归、复审 P2 收口。
- 工具：`run.py review` 域拆分、`deploy-gh-pages.ps1` 远端分支判定、`turnstile_graft_e2e.py` 加固。

## 2. 四轨结果

| 轨道 | 结果 | 证据 |
|---|---|---|
| UI 截图 | 70/70，axe 0，17 张截图（12-14 重拍） | `evidence/ui-acceptance.json` |
| 真实调用 | 46/46（真进程 + 真 token） | `evidence/realcalls.json` |
| 真进程 E2E | 40/40 | `evidence/e2e-local.json` |
| 正式复审 | 见 `evidence/code-review.md` | claude -p，base v6.8.1 |
| 汇总 | `evidence/acceptance.json` | 由 accept/acceptance_report 生成 |

## 3. 站点（线上）

- `test:live`：14 路由 axe 0、39 组视口、语言切换水合点击、favicon 200。
- `test:matrix`：6/6 控件。
- `test:basepath`：14 页 27 链 0 失败（本地基路径构建）。
- 证据：`evidence/live-e2e-2026-12-14.json`、`plans/证据/live-e2e-2026-12-14/`、`evidence/button-matrix-2026-12-14.json`。

## 4. 审查记录

- 开发期子代理：4 轮（C1/假阳性/compat 顶层/部署脚本），按项目规则仅作开发期自检。
- 正式 `claude -p`：base `v6.8.1`，域 service/ui/core-*/runtime-go/site-app/site-tooling/scripts/tests-*；逐轮修复见 `workflow_status.md`。

## 5. 剩余风险

- 真实挑战 stealth 未验证（本地 Chromium 无 CloakBrowser 补丁；专有二进制/许可证缺失）。
- `captchas/` 上游许可归属仍待书面确认（NOTICE pending）。
- 真机 iOS/Android 手测（B-18）无设备；视觉回归基线（B-13/B-22）未引入。
