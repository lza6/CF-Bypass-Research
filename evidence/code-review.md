# 独立代码复审汇总（v6.7.1..v6.7.2 发布 diff）

| 领域 | 结论 | 详细报告 |
|---|---|---|
| service（solver/、tests/、gocfsolve/） | PASS | `evidence/code-review-6.7.2-service-r4.md` |
| site（site/） | PASS | `evidence/code-review-6.7.2-site-r2.md` |

两域均有实 diff。复审轮次与处置：

- service 域四轮：r1（`evidence/code-review-6.7.2-service.md`）与 r2（`…-r2.md`）、
  `…-final.md` 提出 P1/P2（verify 拒收仍 solved:true、崩溃兜底位置、裸数字码、domain 宽词、
  签名测试吞参、crash 兜底 retryable），已逐条修复并补测试；r3（`…-r3.md`）指出 110200 类
  瞬态码被判配置错、Unsupported 关键词丢失、崩溃兜底不可重试、bind 测试无法证明 timeout_s
  透传，已全部修复（`5209389`）；r4 判 PASS，其 P2 与修复后代码不符（300xxx 按 Turnstile
  文档即 sitekey/域/参数配置类；`unsupported` 已复位；结构化 stderr 只取最后一条行首
  `Error:` 段，transport 不会吞 Blocked/Rejected）。
- site 域两轮：r1（`…-site.md`）PASS 附 6 P2；r2 判 PASS，其中 count-up 首帧抖动、FAQ/菜单
  截图非真实交互、changelog 数字过期三条已修（MetricCountUp 对视口内指标首帧前归零；
  ui-shots 改为真实点击并断言 open；计数刷新 1357）；“value 变化 reset”在静态站不可达
  （构建期常量，locale 走独立路由），不修。

VERDICT: PASS
