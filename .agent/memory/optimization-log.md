# optimization-log

压测基线（离线，历史值，见 test_ledger）：
- 缓存热路径 hot：4929 QPS / p99 3.43ms / 0 错（`scripts/loadtest.py hot`）。
- 3D 场景（站点）：SwiftShader 软渲染 10x CPU 节流 60fps；20x 降至 21.8fps 后自动降级 static（plans/证据/ui-v1/3d-fps.json）。
- 站点包体（gzip -9）：initial 235.6KB / three chunk 241.9KB / css 5.8KB；预算 256/266/25.6KB，check-bundle 进 site-ci。
- LHCI：桌面 100×4（LCP 0.3s、TBT 0ms）；移动 98-99（LCP 1.1-1.5s、TBT 100-380ms 波动）。
- 2026-12-11 站点优化：截图 12MB→3.7MB（关键页 fullPage + 其余首屏 + q85 JPEG）；容器 max-width 修复恢复 809-1023px 区间 93-215px 内容宽度。

- 2026-12-12 复测：站点 e2e 46/46（47.5s）、LHCI 桌面 100×4/98、移动 95-97（LCP 1.2s、TBT 40ms）、bundle initial 239,079/256,000、three 243,420/266,240、css 7,597/25,600 B；本地静态桩压测 5 并发×30s 35,960 请求全 200（~1.2k rps，单线程桩上限）。
| 2026-12-13 v6.7.3 hot 压测（本地假服务 8 workers/10s） | 4,872.4 QPS · p50 1.55ms · p90 2.48ms · p99 3.51ms · 0 错误 / 48,732 请求 | 对照 v6.7.2 记录 4,827 QPS / p99 14.46ms（p99 口径不同源，见各自 evidence 文件） |
- v6.10.1 flare 模式压测基线（离线，假求解 router + 生产 service.Handler，8 workers × 10s）：**3119.5 QPS** / p50 2.46ms / p90 3.68ms / p99 4.99ms / 0 错（`evidence/loadtest-6.10.0-flare.json`，验收线 ≥50 QPS）。
