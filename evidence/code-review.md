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
  透传，已全部修复（`5209389`）；r4 判 PASS，其 3 条 P2 中 2 条与修复后代码不符（`unsupported`
  已复位；结构化 stderr 只取最后行首 `Error:` 段），剩下 1 条经查证为真：官方 error-codes 表
  （2026-12 抓取）里 300*/110200 的可重试性与当时实现相反。按表重写为白名单——
  110100/110110/110200/200100/400020/400021/400070（Retry=No）=配置错，110600/110620/
  200500/300*/600*（Retry=Yes）=瞬态，未知数字码交回默认；测试同步锁定。
- site 域两轮：r1（`…-site.md`）PASS 附 6 P2；r2 判 PASS，其中 count-up 首帧抖动、FAQ/菜单
  截图非真实交互、changelog 数字过期三条已修（MetricCountUp 对视口内指标首帧前归零；
  ui-shots 改为真实点击并断言 open；计数刷新 1357）；“value 变化 reset”在静态站不可达
  （构建期常量，locale 走独立路由），不修。

VERDICT: PASS
