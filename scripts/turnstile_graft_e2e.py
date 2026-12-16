"""万盾嫁接层 turnstile_x 的真机 E2E（本地页 + 官方恒通过测试 key）。

为什么需要它：`tests/` 只证明分发与守卫的逻辑（替身求解器），证明不了
"`want=turnstile_x` 的 real_page / verify_url 真的能把浏览器驱动起来、拿到 token、
把 `__TOKEN__` 注入后 POST 出去"。这里用两条场景走 `handle_compat_bypass`
（服务端 /solve 旁路的同一个入口）：

  real_page  —— 本地页挂官方恒通过 key（1x00000000000000000000AA），真浏览器导航+取 token
  verify     —— `page_url` 用带路径的 URL（route 只精确拦截它），`verify_url` 放行到网络，
                本地端点断言收到注入后的 token 与自定义 payload

boundary：本地 Chromium 没有 CloakBrowser 的 C++ stealth 补丁、测试 key 本身恒通过 ——
这只证明**机械链路**（分发→浏览器→token→注入→回调），不证明真实挑战的反检测成功率。
另：`route_glob` 会把裸域改写成 `/**` 连子路径一起拦截，所以 verify 场景必须给带路径的
`page_url`，否则 POST 会被 stub 吃掉（返回 200 但到不了本地端点）。

用法：
    python scripts/turnstile_graft_e2e.py                 # 两场景，EXIT 0=全过
    python scripts/turnstile_graft_e2e.py --json-out evidence/graft-turnstile-e2e.json
"""

from __future__ import annotations

import argparse
import glob
import http.server
import json
import os
import re
import socketserver
import sys
import threading
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITEKEY = "1x00000000000000000000AA"  # 官方恒通过测试 key
HTML = (
    "<!doctype html><html><head><meta charset=utf-8><title>graft-e2e</title>"
    '<script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer></script>'
    f'</head><body><div class="cf-turnstile" data-sitekey="{SITEKEY}"></div></body></html>'
)


class _Handler(http.server.BaseHTTPRequestHandler):
    hits: list = []

    def log_message(self, *a):  # noqa: D401 - 静音访问日志
        pass

    def do_GET(self) -> None:  # noqa: N802 - stdlib 接口
        body = HTML.encode()
        self.send_response(200)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_POST(self) -> None:  # noqa: N802 - stdlib 接口
        n = int(self.headers.get("Content-Length") or 0)
        raw = self.rfile.read(n)
        try:
            data = json.loads(raw or b"{}")
        except ValueError:
            data = {}
        _Handler.hits.append({"path": self.path,
                              "token_present": bool(data.get("token")),
                              "token_is_dummy": str(data.get("token")).startswith(
                                  "XXXX.DUMMY.TOKEN"),
                              "probe": data.get("probe")})
        out = json.dumps({"ok": True}).encode()
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(out)))
        self.end_headers()
        self.wfile.write(out)


class _Server(socketserver.ThreadingTCPServer):
    daemon_threads = True
    allow_reuse_address = True


def _local_chromium() -> str:
    root = os.path.expandvars(r"%LOCALAPPDATA%\ms-playwright")
    cands = glob.glob(os.path.join(root, "chromium-*", "chrome-win*", "chrome.exe"))
    def _ver(path: str) -> int:
        m = re.search(r"chromium-(\d+)", path)
        return int(m.group(1)) if m else -1
    cands = [c for c in cands if _ver(c) >= 0]
    if not cands:
        raise SystemExit(
            "找不到本机 Playwright Chromium；先 `playwright install chromium`"
            f"（已查 {root}/chromium-*/chrome-win*/chrome.exe）")
    return max(cands, key=_ver)


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--json-out", default="")
    args = ap.parse_args()

    sys.path.insert(0, str(ROOT))
    os.environ["CLOAKBROWSER_BINARY_PATH"] = _local_chromium()
    os.environ.setdefault("BROWSER_HEADLESS", "1")
    from solver.multicaptcha import handle_compat_bypass  # noqa: E402

    srv = _Server(("127.0.0.1", 0), _Handler)
    port = srv.server_address[1]
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    base = f"http://127.0.0.1:{port}"
    results: dict[str, dict] = {}

    def run(name: str, body: dict, wall_s: float = 180.0) -> dict:
        t0 = time.time()
        box: dict = {}

        def _call() -> None:
            try:
                box["r"] = handle_compat_bypass(
                    body, check_target=lambda h: None, entry_for=lambda h: None)
            except Exception as e:  # noqa: BLE001 - 证据脚本：异常即场景失败
                box["e"] = e

        th = threading.Thread(target=_call, daemon=True)
        th.start()
        th.join(wall_s)
        if th.is_alive():
            r = {"solved": False, "error": f"scenario wall-clock timeout {wall_s}s"}
        elif "e" in box:
            e = box["e"]
            r = {"solved": False, "error": f"{type(e).__name__}: {e}"}
        else:
            r = box.get("r")
        if not isinstance(r, dict):
            r = {"solved": False, "error": f"unexpected return {type(r).__name__}"}
        results[name] = {
            "elapsed_s": round(time.time() - t0, 1),
            "solved": bool(r.get("solved")),
            "error": r.get("error"),
            "token_is_dummy": str(r.get("token") or "").startswith("XXXX.DUMMY.TOKEN"),
            "verify_status": r.get("verify_status"),
        }
        print(f"[{name}] {results[name]}")
        return results[name]

    try:
        run("real_page", {"want": "turnstile_x", "sitekey": SITEKEY, "url": base + "/",
                          "real_page": True, "timeout_s": 45})
        run("verify", {"want": "turnstile_x", "sitekey": SITEKEY, "url": base + "/",
                       "page_url": base + "/page", "verify_url": base + "/verify",
                       "verify_payload": {"probe": "e2e"}, "timeout_s": 45})
    finally:
        srv.shutdown()
        srv.server_close()

    hits = list(_Handler.hits)
    ok_real_page = results.get("real_page", {}).get("solved") and \
        results.get("real_page", {}).get("token_is_dummy")
    ok_verify = (results.get("verify", {}).get("solved")
                 and results["verify"].get("verify_status") == 200
                 and any(h["path"] == "/verify" and h["token_is_dummy"]
                         and h["probe"] == "e2e" for h in hits))
    summary = {"task_id": "T-GRAFT-E2E", "timestamp": time.strftime("%Y-%m-%dT%H:%M:%S%z"),
               "sitekey": SITEKEY, "override": "CLOAKBROWSER_BINARY_PATH",
               "scenarios": results, "verify_hits": hits,
               "verdict": "PASS" if (ok_real_page and ok_verify) else "FAIL",
               "limits": ["本地 Chromium 无 CloakBrowser C++ stealth 补丁",
                          "官方测试 key 恒通过：证明机械链路，不代表真实挑战成功率",
                          "check_target/entry_for 用直通桩（不做 SSRF 与出口粘性判定）；生产 SSRF 分支由 pytest 覆盖"]}
    print("VERDICT", summary["verdict"])
    if args.json_out:
        out = Path(args.json_out)
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text(json.dumps(summary, ensure_ascii=False, indent=2), encoding="utf-8")
        print("evidence written:", out)
    return 0 if summary["verdict"] == "PASS" else 1


if __name__ == "__main__":
    sys.exit(main())
