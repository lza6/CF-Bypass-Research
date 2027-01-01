"""FlareSolverr /v1 兼容层真进程 E2E（离线）。

为什么单独一个脚本：四类验收里能打真进程的三条轨（`e2e_local.py` 40 项、`verify_real_calls.py` 46 项、
`run.py smoke`）都**不打 /v1** —— /v1 此前只有 `tests/test_flaresolverr_compat.py` 的 in-process 用例
（同解释器 ThreadingHTTPServer）和一次手工 Prowlarr 冒烟。in-process 用例跳过「按文档起进程 →
读 token 文件 → 真 HTTP → /shutdown 退出码」这条交付链路；本脚本补上。

覆盖：401（无/错 Bearer）→ x-auth-token 独立鉴权（`--flaresolverr-token`）→ sessions.create/list/destroy
→ request.get(returnOnlyCookies)（不回放）→ request.get 真回放（Set-Cookie 回填 solution.cookies）
→ 302 逐跳重定向（最终 URL + 末跳 Set-Cookie）→ 带 session 的 request.get → request.post 真回放
（urlencoded body 原样到站 + Set-Cookie 回填）→ request.post 缺 postData 信封
→ 未知 cmd 信封 → 畸形 JSON 400（主服务契约）→ /shutdown 后进程真退出且退出码 0、日志无 Traceback。

用法：
    python scripts/e2e_flare_v1.py
    python scripts/e2e_flare_v1.py --json-out evidence/e2e-flare-v1-2026-12-30.json
退出码：0 全过 / 1 有失败 / 2 环境起不来。
"""

from __future__ import annotations

import argparse
import http.server
import json
import subprocess
import sys
import tempfile
import threading
import time
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))
from e2e_local import Service, free_port, json_or_empty  # noqa: E402

FLARE_TOKEN = "e2e-flare-token"
RESULTS: list[dict] = []


def record(name: str, ok: bool, detail: str = "") -> bool:
    RESULTS.append({"name": name, "ok": bool(ok), "detail": detail})
    print(f"[{'PASS' if ok else 'FAIL'}] {name}" + (f"  — {detail}" if detail else ""), flush=True)
    return ok


class Target:
    """本地无盾目标站：`/` 200+Set-Cookie(sess)；`/hop` 302→`/final` 200+Set-Cookie(done)。"""

    def __init__(self) -> None:
        self.hits: list[str] = []
        self.post_content_types: list[str] = []

        class H(http.server.BaseHTTPRequestHandler):
            def do_GET(self):  # noqa: N802
                self.server.hits.append(self.path)
                if self.path == "/hop":
                    self.send_response(302)
                    self.send_header("Location", "/final")
                    self.send_header("Content-Length", "0")
                    self.end_headers()
                    return
                if self.path.startswith("/final"):
                    body, cookies = b"hello flare v1 final", ["done=1; Path=/"]
                else:
                    body = b"<html><body>hello flare v1</body></html>"
                    cookies = ["sess=v1; Path=/; HttpOnly"]
                self.send_response(200)
                self.send_header("Content-Type", "text/html; charset=utf-8")
                self.send_header("Content-Length", str(len(body)))
                for c in cookies:
                    self.send_header("Set-Cookie", c)
                self.end_headers()
                self.wfile.write(body)

            def do_POST(self):  # noqa: N802
                n = int(self.headers.get("Content-Length") or 0)
                body = self.rfile.read(n).decode("utf-8", "replace")
                self.server.hits.append("POST " + self.path)
                self.server.post_content_types.append(self.headers.get("Content-Type") or "")
                payload = f"<html><body>posted:{body}</body></html>".encode()
                self.send_response(200)
                self.send_header("Content-Type", "text/html; charset=utf-8")
                self.send_header("Set-Cookie", "posted=1; Path=/")
                self.send_header("Content-Length", str(len(payload)))
                self.end_headers()
                self.wfile.write(payload)

            def log_message(self, *_a):  # 静音
                pass

        self.port = free_port()
        self.srv = http.server.ThreadingHTTPServer(("127.0.0.1", self.port), H)
        self.srv.hits = self.hits
        self.srv.post_content_types = self.post_content_types
        self.thread = threading.Thread(target=self.srv.serve_forever,
                                       kwargs={"poll_interval": 0.05}, daemon=True)

    @property
    def url(self) -> str:
        return f"http://127.0.0.1:{self.port}/"

    def __enter__(self):
        self.thread.start()
        return self

    def __exit__(self, *_exc):
        self.srv.shutdown()
        self.srv.server_close()
        return False


def v1(base: str, payload, *, bearer: str = "", headers: dict | None = None,
       raw: bytes | None = None, timeout: float = 90.0) -> tuple[int, dict]:
    data = raw if raw is not None else json.dumps(payload if payload is not None else {}).encode()
    hdrs = {"Content-Type": "application/json"}
    if bearer:
        hdrs["Authorization"] = f"Bearer {bearer}"
    hdrs.update(headers or {})
    req = urllib.request.Request(f"{base}/v1", data=data, headers=hdrs, method="POST")
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            return r.status, json_or_empty(r.read())
    except urllib.error.HTTPError as e:
        return e.code, json_or_empty(e.read())


def _cookie_names(sol: dict) -> set[str]:
    return {c.get("name") for c in (sol.get("cookies") or []) if isinstance(c, dict)}


def write_evidence(path: Path, duration: float, cmd: str) -> None:
    failed = [r for r in RESULTS if not r["ok"]]
    try:
        baseline = subprocess.run(["git", "rev-parse", "--short", "HEAD"], cwd=str(ROOT),
                                  capture_output=True, text=True, timeout=10).stdout.strip()
    except Exception:  # noqa: BLE001
        baseline = ""
    tail = "".join(
        f"[{'PASS' if r['ok'] else 'FAIL'}] {r['name']}"
        + (f"  — {r['detail']}" if r.get("detail") else "") + "\n"
        for r in RESULTS[-12:]
    )
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps({
        "task_id": "e2e-flare-v1",
        "status": "done" if not failed else "partial",
        "result": "passed" if not failed else "failed",
        "timestamp": time.strftime("%Y-%m-%dT%H:%M:%S%z"),
        "baseline_commit": baseline,
        "duration_sec": round(duration, 1),
        "commands_executed": [{"cmd": cmd, "exit_code": 0 if not failed else 1,
                               "raw_output_tail": tail}],
        "files_changed": [],
        "tests": [{"name": r["name"], "type": "e2e", "status": "pass" if r["ok"] else "fail",
                   "evidence": r.get("detail") or ""} for r in RESULTS],
        "checks": RESULTS,
        "coverage_summary": None,
        "seams_touched": ["HTTP 契约：POST /v1（401 / x-auth-token / sessions.* / request.get / "
                          "request.post / 错误信封）",
                          "真进程生命周期：起进程 → ready → /v1 往返 → /shutdown 退出码 0"],
        "mock_scenarios_covered": [],
        "browser_validation": None,
        "limitations": [
            "目标站是本地无盾页（request.get / request.post 走探测→跳过求解→一次性回放这条路径）；"
            "带真实盾的求解链路不在本脚本范围（由 e2e_local 40 项与真机实验覆盖）",
            "screenshot 按设计不支持（恒 null）；request.post 的 307/308 保方法重定向与带盾求解"
            "由 tests/test_flaresolverr_compat.py 的 in-process 用例覆盖",
        ],
    }, ensure_ascii=False, indent=2) + "\n", encoding="utf-8", newline="\n")
    print(f"结果已落盘：{path}", flush=True)


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description="FlareSolverr /v1 真进程 E2E（离线）")
    ap.add_argument("--json-out", default="", help="证据 JSON 输出路径")
    args = ap.parse_args(argv)

    started = time.monotonic()
    workdir = Path(tempfile.mkdtemp(prefix="e2e-flare-v1-"))
    svc = None
    with Target() as target:
        svc = Service(["--allow-private-hosts", "--flaresolverr-token", FLARE_TOKEN],
                      workdir, "flare")
        try:
            if not record("V01_service_ready", svc.wait_ready(timeout=120),
                          f"port={svc.port}"):
                record("V01b_startup_log", False, svc.log_text()[-600:])
                return 2
            record("V02_token_file_created", bool(svc.token), f"token 长度={len(svc.token)}")

            st, _b = v1(svc.base, {"cmd": "sessions.list"})
            record("V03_v1_unauth_401", st == 401, f"status={st}")

            st, _b = v1(svc.base, {"cmd": "sessions.list"}, bearer="wrong-token")
            record("V04_v1_wrong_bearer_401", st == 401, f"status={st}")

            st, b = v1(svc.base, {"cmd": "sessions.list"},
                       headers={"x-auth-token": FLARE_TOKEN})
            record("V05_v1_x_auth_token_ok", st == 200 and b.get("status") == "ok",
                   f"status={st} body.status={b.get('status')}")

            st, _b = v1(svc.base, {"cmd": "sessions.list"}, headers={"x-auth-token": "nope"})
            record("V06_v1_wrong_x_auth_token_401", st == 401, f"status={st}")

            st, b = v1(svc.base, {"cmd": "sessions.create", "session": "e2e-s1"},
                       bearer=svc.token)
            record("V07_sessions_create",
                   st == 200 and b.get("status") == "ok" and b.get("session") == "e2e-s1",
                   f"status={st} session={b.get('session')}")

            st, b = v1(svc.base, {"cmd": "sessions.list"}, bearer=svc.token)
            record("V08_sessions_list_contains",
                   st == 200 and "e2e-s1" in (b.get("sessions") or []),
                   f"sessions={b.get('sessions')}")

            hits0 = len(target.hits)
            st, b = v1(svc.base, {"cmd": "request.get", "url": target.url,
                                  "returnOnlyCookies": True, "session": "e2e-s1",
                                  "maxTimeout": 30000}, bearer=svc.token)
            sol = b.get("solution") or {}
            record("V09_request_get_only_cookies",
                   st == 200 and b.get("status") == "ok" and sol.get("response") == ""
                   and len(target.hits) - hits0 <= 1,
                   f"status={st} response_len={len(sol.get('response') or '')} "
                   f"extra_hits={len(target.hits) - hits0}（≤1 = 仅无盾探测；response 空即未回放）")

            st, b = v1(svc.base, {"cmd": "request.get", "url": target.url,
                                  "maxTimeout": 30000}, bearer=svc.token)
            sol = b.get("solution") or {}
            names = _cookie_names(sol)
            record("V10_request_get_replay",
                   st == 200 and b.get("status") == "ok" and sol.get("status") == 200
                   and "hello flare v1" in (sol.get("response") or "") and "sess" in names,
                   f"status={st} sol.status={sol.get('status')} cookie_names={sorted(names)}")

            st, b = v1(svc.base, {"cmd": "request.get", "url": target.url + "hop",
                                  "maxTimeout": 30000}, bearer=svc.token)
            sol = b.get("solution") or {}
            names = _cookie_names(sol)
            record("V11_request_get_redirect_chain",
                   st == 200 and b.get("status") == "ok"
                   and str(sol.get("url") or "").endswith("/final")
                   and "hello flare v1 final" in (sol.get("response") or "")
                   and "done" in names,
                   f"sol.url={sol.get('url')} cookie_names={sorted(names)}")

            st, b = v1(svc.base, {"cmd": "request.get", "url": target.url,
                                  "session": "e2e-s1", "maxTimeout": 30000},
                       bearer=svc.token)
            sol = b.get("solution") or {}
            record("V12_request_get_with_session",
                   st == 200 and b.get("status") == "ok" and sol.get("status") == 200,
                   f"status={st} sol.status={sol.get('status')}")

            st, b = v1(svc.base, {"cmd": "request.post", "url": target.url + "search",
                                  "postData": "q=flare", "maxTimeout": 30000},
                       bearer=svc.token)
            sol = b.get("solution") or {}
            names = _cookie_names(sol)
            record("V13_request_post_replay",
                   st == 200 and b.get("status") == "ok" and sol.get("status") == 200
                   and "posted:q=flare" in (sol.get("response") or "")
                   and any(c.get("name") == "posted" and c.get("value") == "1"
                           for c in (sol.get("cookies") or []))
                   and "POST /search" in target.hits
                   and bool(target.post_content_types)
                   and target.post_content_types[-1].startswith("application/x-www-form-urlencoded"),
                   f"status={st} sol.status={sol.get('status')} cookie_names={sorted(names)}")

            st, b = v1(svc.base, {"cmd": "request.post", "url": target.url}, bearer=svc.token)
            record("V13b_request_post_missing_postdata_envelope",
                   st == 500 and b.get("status") == "error"
                   and "postData" in str(b.get("message") or ""),
                   f"status={st} message={str(b.get('message'))[:80]}")

            st, b = v1(svc.base, {"cmd": "no-such-cmd"}, bearer=svc.token)
            record("V14_unknown_cmd_envelope",
                   st == 500 and b.get("status") == "error"
                   and "Unknown command" in str(b.get("message") or ""),
                   f"status={st} message={str(b.get('message'))[:80]}")

            st, _b = v1(svc.base, None, bearer=svc.token, raw=b"{not-json")
            record("V15_malformed_json_400", st == 400, f"status={st}")

            st, b = v1(svc.base, {"cmd": "sessions.destroy", "session": "e2e-s1"},
                       bearer=svc.token)
            st2, b2 = v1(svc.base, {"cmd": "sessions.list"}, bearer=svc.token)
            record("V16_sessions_destroy",
                   st == 200 and b.get("status") == "ok"
                   and "e2e-s1" not in (b2.get("sessions") or []),
                   f"destroy={st} remaining={b2.get('sessions')}")

            rc, status = svc.shutdown(timeout=40)
            log = svc.log_text()
            record("V17_shutdown_exit0", rc == 0, f"status={status} exit={rc}")
            record("V18_no_traceback_in_log", "Traceback" not in log,
                   f"log_lines={len(log.splitlines())}")
        finally:
            svc.stop()

    failed = [r for r in RESULTS if not r["ok"]]
    passed = len(RESULTS) - len(failed)
    print(f"\n=== 汇总 ===\n{passed}/{len(RESULTS)} 通过，耗时 {time.monotonic() - started:.1f}s")
    if args.json_out:
        write_evidence(Path(args.json_out), time.monotonic() - started,
                       "python scripts/e2e_flare_v1.py " + " ".join(argv or sys.argv[1:]))
    return 0 if not failed else 1


if __name__ == "__main__":
    raise SystemExit(main())
