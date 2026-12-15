# audit-history

- 2026-11-30：三文档审计（总状态清单/R-1 方案/改进指南），86 点判定：真实完成 62 · 部分 6 · 未完成 3 · 文档滞后 11 · 阻塞 3 · 不适用 1。证据 `plans/证据/audit-2026-11-30-三文档验收.md`，被审计原件归档 `plans/archive/audit-2026-11-30-被审计文档/`。
- 2026-12-11：公开站前端全链路审计（见 `计划书/站点四类验收差距审计与执行编排.md`）：33 项逐句判定，F-01 容器塌缩真 bug 修复；处刑审查 D-01..D-11 立项；复审四领域 PASS + scripts/core-runtime 三轮循环。
- 2026-12-11：v6.7.0 收口批次——pytest 1303 passed / 9 skipped；verify 15 步绿；accept 五轨绿（ui 70 / realcalls 46 / e2e 40）。

- 2026-12-12：站点 Vibe-Coding 视觉/SEO 批次上线（OKLCH/动效/3D/关键词）→ 处刑审查发现 D-01..D-05 → 第二轮收口：D-01/D-02/D-03 修复、按钮矩阵 5 用例、后端万盾批次验证收口、部署 gh-pages 1237e37、CI 双绿；复审轨 claude -p 两次 timeout 仍 blocked（partial 如实）。
- 2026-12-12：计划文档闭环审计（第 10 节）——扫描 15 份（计划书 13 + 根 2），逐份判定：保留 15、归档副本 2（站点四类验收差距审计、计划文档审计-20261211）、删除 0（删除清单空，全部候选均含未闭环/未决策/被引用）。报告：计划书/计划文档审计-20261212.md；manifest：plans/archive/plans-20261212/archive-manifest.md（含 sha256）。
- 2026-12-12（v6.7.2）：最终复审闭环——service 域 r1–r4、site 域 r1–r2；r4/site-r2 PASS；r4 三条 P2 复验 2 STALE + 1 HOLDS（Turnstile 码方向反了，按官方表重写白名单）；release 95ca6ad，tag/Release v6.7.2，gh-pages 5e080ef，线上 7 路由 200 / changelog 6.7.2 / benchmarks 1357。
- 2026-12-13（晚）：站点 P0 子路径导航 404 修复批次。线上实测复现（href 全根绝对、/docs/ 404），修复 withBasePath 链接层/404 页/H1/Reveal/场景标签/日期/PS5 BOM；新增 test:basepath（入 site-ci）与 robustness 4 用例、live 导航点击；部署 d56782c -> gh-pages e0b6429，线上 test:live failures=0；CI b217aaa/d56782c/bffdf5b 全绿。证据 evidence/site-subpath-2026-12-13.json、reports/site-subpath-closeout-2026-12-13.md。
- 2026-12-13（终版增量）：计划文档审计复核 17 份，删除 0、归档新增 0；全貌盘点/架构UIUX 加执行注记；遗留项 B-17..B-23 转入 backlog。证据 计划书/计划文档审计-20261213-final.md。
- 2026-12-14（v6.8.2）：万盾三入口 SSRF 统一（`route=auto` 子 URL / 兼容入口顶层 URL）+ 形状校验 400；站点复审 P1/P2 收口；复审域 10→12，单域失败不再中断整轮。四轨：ui 70/70、realcalls 46/46、e2e 40/40、`claude -p` 分域复审聚合 PASS；pytest 1388 passed / 8 skipped（1396 项）、solver 91.04%、Go 59 Test -race 绿；站点线上 test:live failures=0（14 路由 axe 0 / 39 视口）、matrix 6/6、basepath 14 页 27 链、Playwright 52、content 22、压测 6000/0；gh-pages 9944895（导出 7dad27e，回滚 90b84e0）。
- 2026-12-15（r4 P2 收口批次）：验收门禁从"指针存在"升级为"绑定与自证"——`code_sha` 祖先 + `PROD_PATHS` 无改动、`export_sha`/`review.covered_sha` 按 `rev-parse` 归一、`deploy.gh_pages` 标题绑定导出 SHA、页面 `tests.python` 直读比对；部署脚本在导出无变化时写 `--allow-empty` 部署提交重新签署；线上移动菜单改点非当前路由（`/how-it-works/` 200 落地）。门禁反向自测 4 条全中，线上 test:live 14 路由 / 39 视口 / failures=0，复审 r5 PASS → r6 FAIL(2P1+2P2 修复) → r7 PASS(3P2 登记 B-29..B-31)。code 7d36ba2、gh-pages 7a8f835。
- 2026-12-15（计划文档归档删除轮，用户拍板）：5 份已闭环计划文档归档并删除（Web前端增强、前端美学升级、品牌落地页、Vibe-Coding、站点全貌盘点）——归档 `plans/archive/plans-20261215/`（sha256 全等校验后 rm）、解耦 7 个文件 24 处引用、历史审计报告各加一行解析注记不改判定；`计划书/` 17→12 份。`站点四类验收差距审计与执行编排.md` 保留（W0 历史记录 + 被状态源引用）。回滚=`git checkout <sha> -- 计划书/<name>.md`。
