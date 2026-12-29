// TLS 指纹回放 A/B 单臂执行器（B-P2-1 / v6.10.1 T-13）。
//
// 每次运行恰好发 1 个真实回放请求：用给定 UA + Cookie，经 gocfsolve 的真实回放路径
// （DoWith → doOnce 的头组装 + 注入的回放客户端）打到目标，只换回放客户端的 TLS 形态。
//
// 用法：
//
//	go run ./examples/tlsab -url https://example.com/ -ua "Mozilla/5.0 ..." \
//	    -cookie "cf_clearance=...; __cf_bm=..." -profile default|firefox \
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
	target := flag.String("url", "", "目标 URL（一次一个请求）")
	ua := flag.String("ua", "", "回放 UA（必须与求解时一致）")
	cookie := flag.String("cookie", "", "Cookie 头原文（name=value; ...）")
	profile := flag.String("profile", "default", "回放客户端 TLS 形态：default | firefox")
	proxy := flag.String("proxy", "", "可选 http:// 代理（两臂必须同一出口）")
	timeout := flag.Duration("timeout", 60*time.Second, "单次请求超时")
	extract := flag.String("extract", "", "可选：从 JSON 响应体里按点路径提取字段（逗号分隔，如 tls.ja3_hash,tls.ja4）")
	flag.Parse()
	if *target == "" || *ua == "" || *cookie == "" {
		fmt.Fprintln(os.Stderr, "必须给 -url -ua -cookie")
		os.Exit(2)
	}

	var cl []cfsolve.Cookie
	for _, part := range strings.Split(*cookie, ";") {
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

	opts := []cfsolve.Option{cfsolve.WithRevalidate(false)}
	switch *profile {
	case "default":
		if *proxy != "" {
			opts = append(opts, cfsolve.WithEgressProxy("bp21", *proxy))
		}
	case "firefox":
		hc, err := cfsolve.FingerprintReplayClient("firefox")
		if err != nil {
			fmt.Fprintln(os.Stderr, err)
			os.Exit(2)
		}
		if *proxy != "" {
			u, perr := url.Parse(*proxy)
			if perr != nil {
				fmt.Fprintf(os.Stderr, "proxy URL 非法: %v\n", perr)
				os.Exit(2)
			}
			hc.Transport.(*http.Transport).Proxy = http.ProxyURL(u)
		}
		opts = append(opts, cfsolve.WithReplayClient(hc))
	default:
		fmt.Fprintf(os.Stderr, "未知 profile %q（支持 default|firefox）\n", *profile)
		os.Exit(2)
	}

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
	body, _ := io.ReadAll(io.LimitReader(resp.Body, 1<<20))

	title := ""
	if m := titleRe.FindSubmatch(body); len(m) == 2 {
		title = strings.TrimSpace(strings.Join(strings.Fields(string(m[1])), " "))
		if len(title) > 120 {
			title = title[:120]
		}
	}
	low := strings.ToLower(string(body))
	out := map[string]any{
		"profile":      *profile,
		"ok":           true,
		"status":       resp.StatusCode,
		"body_len":     len(body),
		"title":        title,
		"cf_mitigated": resp.Header.Get("cf-mitigated"),
		"markers": map[string]bool{
			"cf_chl":             strings.Contains(low, "cf_chl"),
			"challenge_platform": strings.Contains(low, "challenge-platform"),
			"just_a_moment":      strings.Contains(low, "just a moment"),
		},
		"elapsed_ms": time.Since(t0).Milliseconds(),
	}
	if *extract != "" {
		var doc any
		extracted := map[string]any{}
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
		}
		out["extracted"] = extracted
	}
	emit(out)
}
