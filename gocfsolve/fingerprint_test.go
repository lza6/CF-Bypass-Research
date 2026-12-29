package cfsolve

import (
	"crypto/tls"
	"net/http"
	"testing"
)

func TestFingerprintReplayClientOptionShape(t *testing.T) {
	hc, err := FingerprintReplayClient("firefox")
	if err != nil {
		t.Fatalf("firefox profile: %v", err)
	}
	tr, ok := hc.Transport.(*http.Transport)
	if !ok || tr.TLSClientConfig == nil {
		t.Fatalf("指纹客户端必须带 TLSClientConfig（Transport=%T）", hc.Transport)
	}
	if len(tr.TLSClientConfig.CipherSuites) == 0 ||
		tr.TLSClientConfig.CipherSuites[0] != tls.TLS_ECDHE_ECDSA_WITH_AES_128_GCM_SHA256 {
		t.Fatalf("CipherSuites 首项不对: %v", tr.TLSClientConfig.CipherSuites)
	}
	if len(tr.TLSClientConfig.CurvePreferences) == 0 ||
		tr.TLSClientConfig.CurvePreferences[0] != tls.X25519 {
		t.Fatalf("曲线应 x25519 优先: %v", tr.TLSClientConfig.CurvePreferences)
	}
	// 默认路径不受影响：defaultReplayClient 维持 Go 默认 TLS 形态
	if def := defaultReplayClient(); def.Transport.(*http.Transport).TLSClientConfig != nil {
		t.Fatal("默认回放客户端必须保持 Go 默认 TLS 形态（指纹只在选项里）")
	}
	// 每次调用返回全新 Client/Transport（tlsab 会原地改 CheckRedirect/Proxy，不能污染别处）
	d1, d2 := defaultReplayClient(), defaultReplayClient()
	if d1 == d2 || d1.Transport == d2.Transport {
		t.Fatal("defaultReplayClient 每次应返回独立实例（非共享单例）")
	}
	// 未知 profile 报错，不静默回落到默认形态
	if _, err := FingerprintReplayClient("no-such-profile"); err == nil {
		t.Fatal("未知 profile 应返回 error")
	}
	// 两次构造不共享底层切片（改一个不影响档位定义）
	other, _ := FingerprintReplayClient("firefox")
	tr.TLSClientConfig.CipherSuites[0] = 0x1301
	otherTr := other.Transport.(*http.Transport)
	if otherTr.TLSClientConfig.CipherSuites[0] != tls.TLS_ECDHE_ECDSA_WITH_AES_128_GCM_SHA256 {
		t.Fatal("两次构造的 CipherSuites 不应共享底层数组")
	}
	// 选项式：经 WithReplayClient 注入才成为回放客户端
	c := New("http://127.0.0.1:1", WithReplayClient(hc))
	if !c.replayExplicit || c.replay != hc {
		t.Fatal("WithReplayClient 应把注入的指纹客户端设为回放客户端")
	}
}
