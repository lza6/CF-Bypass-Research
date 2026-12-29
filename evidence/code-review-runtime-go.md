# 独立代码复审

- generated_at: 2026-12-29T21:31:16
- duration_sec: 221.5
- diff_bytes: 17394
- untracked_included: (none)
- exit_code: 0

---

P0: none
P1: none

P2 | gocfsolve/fingerprint.go:13 | 文档声称 profile 同时改变 JA3 的 Ciphers 与 EllipticCurves 段、并称「足以改变 JA3」；但唯一的 `firefox` 档位 `CurvePreferences = [X25519, P256, P384, P521]` 与 Go 默认 `defaultCurvePreferences` 在 Go ≤1.23 完全相同（Go ≥1.24 反而会丢弃默认的 X25519MLKEM768，既非 Firefox 也不可控），所以该档对曲线的实际作用随工具链版本漂移 | 操作者据文档以为两轴都已验证；在 Go ≤1.23 上 A/B 两臂的 EllipticCurves 段其实一致，只有套件段不同，证据解释被误导 | 修正文档（明确 firefox 档只改 TLS1.2 套件列表/顺序，曲线顺序等于 Go 默认；或注明 Go 版本差异），并视需要补一个真正重排曲线的档位

P2 | gocfsolve/fingerprint.go:73 | `tr.TLSClientConfig` 被整体替换为新建的 `tls.Config`，而非在 `baseTr.TLSClientConfig.Clone()` 上覆盖两根轴；当前默认形态为 nil 所以无害，但一旦 `defaultReplayClient` 增加 RootCAs / MinVersion / VerifyConnection 等信任相关配置，指纹档会在无提示的情况下丢弃它们 | 未来给默认回放客户端加证书/校验收紧后，A/B 的 firefox 臂与 default 臂不仅在指纹上不同，信任配置也不同，且回放可能静默降级为不安全默认 | 若 `baseTr.TLSClientConfig != nil` 则 Clone 后仅覆盖 `CipherSuites`/`CurvePreferences`（并保留 MinVersion 等），否则保持现状；在构造处加显式断言/注释说明这一假设

P2 | gocfsolve/fingerprint_test.go:8 | 测试只断言配置结构字段（首项套件、首项曲线、独立切片、未知 profile 报错），没有任何握手/线上验证；若 `defaultReplayClient` 以后改用 `DialTLSContext` 或自定义 `TLSNextProto`，或 http2 配置覆盖 `NextProtos`，`FingerprintReplayClient` 可能退化为 no-op 而测试仍全绿 | 「JA3/JA4 随 profile 变化」目前只靠仓库外一次真机证据支撑，回归无法在 CI 中被发现 | 增加一个本地 TLS listener / `httptest.NewUnstartedServer` 捕获 ClientHello，断言 offered cipher 顺序与 supported_groups 顺序确与档位一致（并可断言 default 臂不同）

P2 | gocfsolve/examples/tlsab/main.go:176 | `body_len` 填的是 `len(body)`，即截断后的已读长度；当响应超过 1 MiB 时永远报 1048576，与真实正文长度无关，`body_truncated` 只在旁路标注 | 编排脚本按 `body_len` 比较两臂正文是否一致时，两臂均超限会得到「1048576 == 1048576」的假一致 | 改为分别输出 `body_len`（实际读到的字节数）与 `content_length`（`resp.ContentLength`，未知为 -1），或对超限样本在 JSON 中显式禁止长度比较

P2 | gocfsolve/examples/tlsab/main.go:210 | `-extract` 指定的路径全部解析失败（拼错、字段改名、响应根为标量）时仍输出 `"extracted": {}` 且 `"extracted_ok": true`，失败信息只存在于键的缺失里 | A/B 两臂都因路径写错得到空 map，脚本比较 `{}` 与 `{}` 判定「一致」，据此得出错误的指纹等价结论 | 记录未命中的路径（如 `extracted_missing: [...]`），或任一指定路径缺失即置 `extracted_ok=false` 并给出 `extracted_reason="path_not_found"`

P2 | gocfsolve/examples/tlsab/main.go:89 | Cookie 解析未剥离可能存在的 `Cookie:` 前缀；按「Cookie 头原文」从 DevTools/curl 粘贴时常带上该前缀，于是第一部分被解析成 name=`Cookie: cf_clearance`，因 `strings.Cut(part, "=")` 成功而不报用法错误 | 生成的 Cookie 头形如 `Cookie: Cookie: cf_clearance=...; ...`，服务端丢弃首条（通常正是 cf_clearance），两臂均 403，操作者误判为「TLS 指纹不生效」 | 在按 `;` 切分前对整串做大小写不敏感的 `TrimPrefix("cookie:")`，或对含空白的 cookie name 直接报用法错误（exit 2）

VERDICT: PASS
