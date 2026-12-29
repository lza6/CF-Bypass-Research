package cfsolve

// 选项式 TLS 指纹回放客户端（B-P2-1 / v6.10.1 T-13）。
//
// 触发条件：出现「同一 cookie+UA+同出口，默认 Transport 403、换 TLS 指纹后 200」
// 的实测样本时，回放需要一个可选的 TLS 形态逃生门。FingerprintReplayClient 构造
// 一个 TLS ClientHello 形状不同的 *http.Client，经既有 WithReplayClient 注入才生效；
// 默认路径（defaultReplayClient）完全不变。
//
// 能力边界：Go crypto/tls 不能重排扩展、不能加 GREASE / ALPS / padding，这不是
// 浏览器 JA3 的逐字节复刻，也不是 httpcloak/uTLS 级客户端。profile 只调 stdlib
// 可配置的两根轴——TLS 1.2 密码套件顺序与 supported_groups（曲线）顺序——足以改变
// JA3 的 Ciphers / EllipticCurves 两段。是否足以过某站由 A/B 实测决定
// （evidence/bp21-tls-fingerprint-ab.json）。

import (
	"crypto/tls"
	"fmt"
	"net/http"
)

// fingerprintProfile 是一组 TLS ClientHello 形状参数（stdlib 可调的轴）。
type fingerprintProfile struct {
	cipherSuites []uint16
	curves       []tls.CurveID
}

// fingerprintProfiles 是内置的选项档位。
var fingerprintProfiles = map[string]fingerprintProfile{
	// "firefox"：Firefox 系 TLS 1.2 套件顺序（CHACHA20 排 AES-256-GCM 之前，
	// 带 ECDHE-CBC 兜底）+ x25519 优先曲线。TLS 1.3 套件顺序由 Go 固定，不可调。
	"firefox": {
		cipherSuites: []uint16{
			tls.TLS_ECDHE_ECDSA_WITH_AES_128_GCM_SHA256,
			tls.TLS_ECDHE_RSA_WITH_AES_128_GCM_SHA256,
			tls.TLS_ECDHE_ECDSA_WITH_CHACHA20_POLY1305_SHA256,
			tls.TLS_ECDHE_RSA_WITH_CHACHA20_POLY1305_SHA256,
			tls.TLS_ECDHE_ECDSA_WITH_AES_256_GCM_SHA384,
			tls.TLS_ECDHE_RSA_WITH_AES_256_GCM_SHA384,
			tls.TLS_ECDHE_ECDSA_WITH_AES_256_CBC_SHA,
			tls.TLS_ECDHE_RSA_WITH_AES_256_CBC_SHA,
			tls.TLS_ECDHE_ECDSA_WITH_AES_128_CBC_SHA,
			tls.TLS_ECDHE_RSA_WITH_AES_128_CBC_SHA,
		},
		curves: []tls.CurveID{tls.X25519, tls.CurveP256, tls.CurveP384, tls.CurveP521},
	},
}

// FingerprintReplayClient 按 profile 构造选项式回放客户端。
//
// 连接池/超时策略与 defaultReplayClient 相同，仅 TLS ClientHello 形状不同。
// profile 目前支持 "firefox"；未知 profile 返回 error（不静默回落默认形态）。
//
// 用法（选项式——默认路径不启用）：
//
//	hc, err := cfsolve.FingerprintReplayClient("firefox")
//	c := cfsolve.New(base, cfsolve.WithReplayClient(hc))
//
// 注意：WithReplayClient 注入后不再按 egress_id 自动选出口（见其文档）；需要代理
// 时自行设置 hc.Transport.(*http.Transport).Proxy。
func FingerprintReplayClient(profile string) (*http.Client, error) {
	p, ok := fingerprintProfiles[profile]
	if !ok {
		return nil, fmt.Errorf("未知的 TLS 指纹 profile %q（支持: firefox）", profile)
	}
	base := defaultReplayClient()
	baseTr, ok := base.Transport.(*http.Transport)
	if !ok || baseTr == nil {
		return nil, fmt.Errorf("默认回放客户端 Transport 不是 *http.Transport（%T），无法套指纹", base.Transport)
	}
	tr := baseTr.Clone()
	tr.TLSClientConfig = &tls.Config{
		MinVersion:       tls.VersionTLS12,
		CipherSuites:     append([]uint16(nil), p.cipherSuites...),
		CurvePreferences: append([]tls.CurveID(nil), p.curves...),
	}
	// 客户端的其余字段（Timeout/CheckRedirect/Jar）从默认回放客户端原样复制：
	// 指纹只改 TLS 形态，不改请求语义
	return &http.Client{
		Timeout:       base.Timeout,
		CheckRedirect: base.CheckRedirect,
		Jar:           base.Jar,
		Transport:     tr,
	}, nil
}
