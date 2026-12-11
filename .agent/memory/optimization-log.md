# optimization-log

压测基线（离线，历史值，见 test_ledger）：
- 缓存热路径 hot：4929 QPS / p99 3.43ms / 0 错（`scripts/loadtest.py hot`）。
- 3D 场景（站点）：SwiftShader 软渲染 10x CPU 节流 60fps；20x 降至 21.8fps 后自动降级 static（plans/证据/ui-v1/3d-fps.json）。
- 站点包体（gzip -9）：initial 235.6KB / three chunk 241.9KB / css 5.8KB；预算 256/266/25.6KB，check-bundle 进 site-ci。
- LHCI：桌面 100×4（LCP 0.3s、TBT 0ms）；移动 98-99（LCP 1.1-1.5s、TBT 100-380ms 波动）。
- 2026-12-11 站点优化：截图 12MB→3.7MB（关键页 fullPage + 其余首屏 + q85 JPEG）；容器 max-width 修复恢复 809-1023px 区间 93-215px 内容宽度。
