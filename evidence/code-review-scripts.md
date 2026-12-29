# 独立代码复审

- generated_at: 2026-12-29T19:12:37
- duration_sec: 141.5
- diff_bytes: 26851
- untracked_included: (none)
- exit_code: 0

---

**Findings**

`P1 | scripts/bp21_tls_ab.py:152 | check_egress 用 `hostport in c.lower()` 子串匹配判定"同出口"，短 host:port 会命中更长/无关的已配置代理 | `--proxy http://127.0.0.1:1080`（或 `pool:1`）而 solver 实际配置 `http://127.0.0.1:10808`（`pool:10`）时预检返回 True，solve 与两臂实际走不同出口，403/200 差分被记成 `TRIGGER`，正好是该脚本要排除的伪信号 | 把每条 configured 解析出 (host, port)（去 scheme/凭据）做精确相等比较，只有全等才放行`

`P1 | scripts/bp21_tls_ab.py:76 | run_arm 只处理 JSON 解析失败，`subprocess.run(..., timeout=timeout+30)` 抛出的 `TimeoutExpired`（以及 tlsab 被 kill 的情形）直接冒泡；main 对每次 run_arm 调用（261/297/302 行）均无 try/except，且 evidence 只在全部循环结束后写盘 | tlsab 因代理黑洞/DNS 卡住触发超时：进程带 traceback 退出、退出码 1（与"无有效配对样本"同码）、已消耗的 solve+前序 arm 请求无任何 evidence 落盘，操作者按退出码会误判为阴性样本而重跑、再次烧出口信誉 | run_arm 捕获 `TimeoutExpired`/`OSError` 返回结构化 `{ok: False, error_kind: "timeout"}`；site/echo 循环包 try/except，evidence 在 `finally` 中写盘`

`P1 | scripts/bp21_tls_ab.py:248 | `evidence["proxy"] = args.proxy or "(direct)"` 原样落盘（dry-run 的 print 同样），`--proxy http://user:pass@host:port` 会把代理凭据写进 `evidence/*.json` 这类会入库/共享的产物；同文件 149 行自己用 `rsplit("@", 1)[-1]` 脱敏过，前后不一致 | 使用带认证的住宅/机房代理跑实验后，凭据随 evidence 提交进仓库 | 统一用 `urllib.parse.urlsplit(proxy)` 输出 `scheme://host:port`（去 userinfo），dry-run 输出同样脱敏`

`P2 | scripts/bp21_tls_ab.py:178 | TRIGGER 判据只排除 `chal_b` 两个 marker，未排除 `arm_b.get("cf_mitigated")` | 指纹臂返回 200 但仍是 CF 缓解页（未命中 `cf_chl`/`challenge_platform` 键而 `cf_mitigated=true`）时被判为 TRIGGER，可能把"换指纹仍被拦"误报成触发条件 | 条件改为 `sb == 200 and not chal_b and not arm_b.get("cf_mitigated")``

`P2 | scripts/loadtest.py:407 | 先设置 `os.environ["CF_BROWSER_DISABLED"]="1"` 再 `import service`，这两步在 try/finally 之外；若 `import service` 抛 ImportError/系统异常，环境变量不会被还原 | 同一进程内后续导入或复用 service 时浏览器 worker 被静默禁用，且异常路径下残留全局状态 | 把 env 设置与 import 一起放进 try 块，还原逻辑保持在 finally 中`

`P2 | scripts/loadtest.py:420 | `stop_at` 在构造 Solver、起服务器、编译请求体之前就按 `args.duration` 计算，实际压测窗口被启动耗时吃掉 | 短 duration（如 `--duration 1`）下实际请求窗口显著小于标称值，flare QPS 基线不可复现/偏低 | 在服务器就绪、线程即将启动处再计算 `stop_at`，或直接把 `duration_sec` 记入结果并断言与 `--duration` 的偏差`

VERDICT: FAIL
