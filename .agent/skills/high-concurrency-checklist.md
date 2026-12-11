# high-concurrency-checklist

适用：压测、容量评估、长时间高并发前的检查。

已有实测基线（截至 2026-11）：
- 缓存热路径：4929–5589 QPS，p99 3.43ms，0 错（`scripts/loadtest.py hot`；证据在 test_ledger §1 与 CHANGELOG）。
- 池化 worker：4 worker 内存 3.34GB 合计；崩溃隔离 2s 摘除 / 28s 回归。
- Go 客户端：单飞去重（50 并发同冷域只解一次）、403 自愈只重解一次、body 不可重放不重试。

检查单：
1. 限流：`/detect` 闸门（默认 1/30s burst2）在压测下 429 语义正确；`/solve` 并发阈值与 in-flight gate。
2. 缓存：Cache-Aside 一致性、expires_at=0 不进缓存、按域共享缓存不含请求级 proxy 凭证。
3. 连接池/进程：camoufox 进程树回收（win-janitor 引号 PID 匹配）、`run_limited.py` Job Object 内存上限。
4. 降级：浏览器不可用时 503 + degraded 语义；纯协议部署（CF_BROWSER_DISABLED=1）零后端启动即拒绝。
5. 可观测：`/health`（backends/last_success_at）、`/metrics`、审计 JSONL 尾部读取。
6. 压测纪律：只在本机/staging 打；生产主机禁止重负载（2026-10-28 事故：磁盘 IO 打满全站 503）。
7. 极限面：超大 body(413)、chunked、keep-alive 连续请求、坏 JSON(400 留审计)、HEAD/OPTIONS/405。

证据：QPS/p99/错误率/CPU/内存/连接数 入 test_ledger 或 evidence，并同步 README 数字（经 validate-docs）。
