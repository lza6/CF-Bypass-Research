# 独立代码复审

- generated_at: 2026-12-29T19:10:15
- duration_sec: 136.6
- diff_bytes: 15269
- untracked_included: (none)
- exit_code: 0

---

P0: none
P1: none

P2 | gocfsolve/examples/tlsab/main.go:182 | 读取 body 失败时只把 `ok` 置为 false，进程仍以退出码 0 结束，而传输错误路径用 `os.Exit(1)` | 编排脚本若按退出码判断本次运行是否失败（例如「失败即全停」的短路逻辑），连接重置/截断的样本会被当成正常执行、只留下一个 `ok:false` 的 JSON，退出码语义与传输错误路径不一致 | 在 `rerr != nil` 分支 emit 之后同样 `os.Exit(1)`，或显式统一并文档化退出码契约（仅 0=拿到完整响应、1=请求失败、2=用法错误）

P2 | gocfsolve/examples/tlsab/main.go:162 | `title[:120]` 按字节截断而非按 rune 截断 | 页面 `<title>` 含中文/多字节字符时，120 字节可能切在 rune 中间，`json.Marshal` 会把残缺字节替换成 U+FFFD，A/B 记录里的 title 出现不可见损坏、人类比对时误判两臂正文不同 | 改为 `runes := []rune(title); if len(runes) > 120 { title = string(runes[:120]) }`

P2 | gocfsolve/examples/tlsab/main.go:172 | `body_truncated: len(body) >= bodyLimit` 与 `io.LimitReader(..., bodyLimit)` 无法区分「恰好 1 MiB 且完整」和「超过 1 MiB 被截断」；且截断后 `extracted_ok`（main.go:204）为 false，与「响应不是 JSON/解析失败」同值 | 目标返回恰好 1 MiB 的完整页面被标记为 truncated；目标返回 >1 MiB 的 JSON（如 echo 大响应）时记录显示 `extracted_ok:false` 且 `extracted:{}`，台账会把它当作解析失败而非长度上限导致，进而误判该臂无效 | 用 `io.LimitReader(resp.Body, bodyLimit+1)` 读取，`truncated := len(body) > bodyLimit` 后再切片；并在 `body_truncated` 为真时不参与 extract 判定（或输出 `extracted_reason: "truncated"`）

P2 | gocfsolve/fingerprint.go:67 | `base.Transport.(*http.Transport).Clone()` 是未检查的类型断言,失败即 panic 而非返回 error | 若 `defaultReplayClient()` 日后改为自定义 RoundTripper 包装（如加指标/重试中间件），`FingerprintReplayClient` 会在库调用方进程内直接 panic，调用方无法通过 error 分支降级回默认客户端 | 用 `tr, ok := base.Transport.(*http.Transport); if !ok || tr == nil { return nil, fmt.Errorf(...) }` 再 Clone，与 examples/tlsab 中已有的检查方式保持一致

P2 | gocfsolve/fingerprint_test.go:26 | 测试只断言默认客户端的 `TLSClientConfig == nil`，未断言 `defaultReplayClient()/DefaultReplayClient()` 每次返回全新的 Client/Transport；而 tlsab 的单请求契约直接原地修改返回 client 的 `CheckRedirect` 和 `Transport.Proxy` | 若 `defaultReplayClient` 后续被优化成复用包级单例（很常见的优化），`-proxy` 的 `tr.Proxy` 赋值会泄漏到进程内所有回放路径，tlsab 自身照常工作、现有测试也仍全绿，问题只在同进程多客户端场景暴露 | 在测试中增加 `a, b := defaultReplayClient(), defaultReplayClient()` 并断言 `a != b && a.Transport != b.Transport`；或在 tlsab 中对取到的 client/transport 先 Clone 再改

VERDICT: PASS
