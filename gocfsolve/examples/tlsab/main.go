// TLS 指纹回放 A/B 单臂执行器（B-P2-1 / v6.10.1 T-13）。
//
// 每次运行恰好发 1 个真实回放请求：用给定 UA + Cookie，经 gocfsolve 的真实回放路径
// （DoWith → doOnce 的头组装 + WithReplayClient 注入的回放客户端）打到目标，只换
// 回放客户端的 TLS 形态。不跟随重定向（CheckRedirect=ErrUseLastResponse）：
// 一次运行 = 一个请求，比较的是第一跳响应。
//
// 用法（Cookie 走文件，不进 argv 进程参数）：
//
//	go run ./examples/tlsab -url https://example.com/ -ua "Mozilla/5.0 ..." \
//	    -cookie-file cookie.txt -profile default|firefox \
//	    [-proxy http://127.0.0.1:10808] [-timeout 60s]
//
// 输出一行 JSON（不打印 cookie 值）：status / body_len / title / cf_mitigated / markers。
package main

import (
	"context"
	"encoding/json"
	"errors"
	"flag"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"os"
	"regexp"
	"strings"
	"time"

	"github.com/lza6/CF-Bypass-Research/gocfsolve"
)

const bodyLimit = 1 << 20

var titleRe = regexp.MustCompile(`(?is)<title[^>]*>(.*?)</title>`)

func emit(v map[string]any) {
	b, _ := json.Marshal(v)
	fmt.Println(string(b))
}

// jsonPath 按 "a.b.c" 点路径从已解析的 JSON 里取标量值。
func jsonPath(doc any, path string) (any, bool) {
	cur := doc
	for _, seg := range strings.Split(path, ".") {
		m, ok := cur.(map[string]any)
		if !ok {
			return nil, false
		}
		cur, ok = m[seg]
		if !ok {
			return nil, false
		}
	}
	switch cur.(type) {
	case map[string]any, []any:
		return nil, false
	}
	return cur, true
}

func main() {
	target := flag.String("url", "", "目标 URL（一次一个请求，不跟随重定向）")
	ua := flag.String("ua", "", "回放 UA（必须与求解时一致）")
	cookieFlag := flag.String("cookie", "", "Cookie 头原文（不推荐：会出现在进程参数里；优先用 -cookie-file）")
	cookieFile := flag.String("cookie-file", "", "Cookie 头原文所在文件（优先于 -cookie）")
	profile := flag.String("profile", "default", "回放客户端 TLS 形态：default | firefox")
	proxy := flag.String("proxy", "", "可选 http:// 代理（空时读环境变量 BP21_PROXY；两臂必须同一出口）")
	timeout := flag.Duration("timeout", 60*time.Second, "单次请求超时")
	extract := flag.String("extract", "", "可选：从 JSON 响应体里按点路径提取字段（逗号分隔，如 tls.ja3_hash,tls.ja4）")
	flag.Parse()
	if *proxy == "" {
		// 代理 URL 可能带 user:pass —— 编排脚本用 BP21_PROXY 传，不进 argv
		*proxy = os.Getenv("BP21_PROXY")
	}

	cookie := *cookieFlag
	if *cookieFile != "" {
		b, err := os.ReadFile(*cookieFile)
		if err != nil {
			fmt.Fprintf(os.Stderr, "读 cookie 文件失败: %v\n", err)
			os.Exit(2)
		}
		cookie = strings.TrimSpace(string(b))
	}
	if *target == "" || *ua == "" || cookie == "" {
		fmt.Fprintln(os.Stderr, "必须给 -url -ua 以及 -cookie-file（或 -cookie）")
		os.Exit(2)
	}

	var cl []cfsolve.Cookie
	for _, part := range strings.Split(cookie, ";") {
		part = strings.TrimSpace(part)
		if part == "" {
			continue
		}
		name, value, ok := strings.Cut(part, "=")
		if !ok {
			continue
		}
		cl = append(cl, cfsolve.Cookie{Name: strings.TrimSpace(name), Value: strings.TrimSpace(value)})
	}
	clearance := &cfsolve.Clearance{UserAgent: *ua, CookieList: cl, EgressID: "bp21"}

	var hc *http.Client
	switch *profile {
	case "default":
		hc = cfsolve.DefaultReplayClient()
	case "firefox":
		var err error
		hc, err = cfsolve.FingerprintReplayClient("firefox")
		if err != nil {
			fmt.Fprintln(os.Stderr, err)
			os.Exit(2)
		}
	default:
		fmt.Fprintf(os.Stderr, "未知 profile %q（支持 default|firefox）\n", *profile)
		os.Exit(2)
	}
	// 单请求契约：不跟随重定向，第一跳的 3xx 原样作为本次结果
	hc.CheckRedirect = func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }
	if *proxy != "" {
		u, perr := url.Parse(*proxy)
		if perr != nil || u.Host == "" {
			fmt.Fprintf(os.Stderr, "proxy URL 非法: %q\n", *proxy)
			os.Exit(2)
		}
		tr, ok := hc.Transport.(*http.Transport)
		if !ok || tr == nil {
			fmt.Fprintf(os.Stderr, "回放客户端 Transport 不是 *http.Transport（%T），无法挂代理\n", hc.Transport)
			os.Exit(2)
		}
		tr.Proxy = http.ProxyURL(u)
	}

	opts := []cfsolve.Option{cfsolve.WithRevalidate(false), cfsolve.WithReplayClient(hc)}
	c := cfsolve.New("http://127.0.0.1:0", opts...)
	ctx, cancel := context.WithTimeout(context.Background(), *timeout)
	defer cancel()
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, *target, nil)
	if err != nil {
		fmt.Fprintln(os.Stderr, err)
		os.Exit(2)
	}

	t0 := time.Now()
	resp, err := c.DoWith(ctx, req, clearance)
	if err != nil {
		kind := "transport"
		if errors.Is(err, context.DeadlineExceeded) {
			kind = "timeout"
		}
		emit(map[string]any{
			"profile": *profile, "ok": false, "error_kind": kind,
			"error": err.Error(), "elapsed_ms": time.Since(t0).Milliseconds(),
		})
		os.Exit(1)
	}
	defer resp.Body.Close()
	body, rerr := io.ReadAll(io.LimitReader(resp.Body, bodyLimit+1))
	truncated := len(body) > bodyLimit
	if truncated {
		body = body[:bodyLimit]
	}

	title := ""
	if m := titleRe.FindSubmatch(body); len(m) == 2 {
		title = strings.TrimSpace(strings.Join(strings.Fields(string(m[1])), " "))
		if runes := []rune(title); len(runes) > 120 {
			title = string(runes[:120])
		}
	}
	low := strings.ToLower(string(body))
	out := map[string]any{
		"profile":        *profile,
		"ok":             true,
		"status":         resp.StatusCode,
		"body_len":       len(body),
		"body_truncated": truncated,
		"title":          title,
		"cf_mitigated":   resp.Header.Get("cf-mitigated"),
		"markers": map[string]bool{
			"cf_chl":             strings.Contains(low, "cf_chl"),
			"challenge_platform": strings.Contains(low, "challenge-platform"),
			"just_a_moment":      strings.Contains(low, "just a moment"),
		},
		"elapsed_ms": time.Since(t0).Milliseconds(),
	}
	if rerr != nil {
		// 读体失败（连接重置等）：不能当 ok 的样本参与比较
		out["ok"] = false
		out["error_kind"] = "body_read"
		out["error"] = rerr.Error()
	}
	if *extract != "" {
		extracted := map[string]any{}
		switch {
		case truncated:
			out["extracted"] = extracted
			out["extracted_ok"] = false
			out["extracted_reason"] = "body_truncated"
		default:
			var doc any
			if json.Unmarshal(body, &doc) == nil {
				for _, path := range strings.Split(*extract, ",") {
					path = strings.TrimSpace(path)
					if path == "" {
						continue
					}
					if v, ok := jsonPath(doc, path); ok {
						extracted[path] = v
					}
				}
				out["extracted"] = extracted
				out["extracted_ok"] = true
			} else {
				out["extracted"] = extracted
				out["extracted_ok"] = false
				out["extracted_reason"] = "not_json"
			}
		}
	}
	emit(out)
	if rerr != nil {
		os.Exit(1) // 退出码契约：0=拿到完整响应；1=请求/读体失败；2=用法/配置错误
	}
}
