"""B-P2-1 / v6.10.1 T-13：gocfsolve TLS 指纹回放 A/B 真机实测（可 dry-run、硬预算）。

问题（触发条件）：同一 cookie + 同一 UA + 同一出口下，默认 Transport 回放 403、
换 TLS 指纹客户端后 200 —— 这样的样本是否存在？

实验（每次运行 = 一份 evidence）：
  1. 同出口确认：读求解服务 /health 的 proxies 快照，确认它的出口配置 == --proxy
     （确认不了就拒绝执行——求解与回放不同出口会让 403/200 的差分变成出口差异伪信号）；
  2. echo（指路）：指纹回显端点（默认 tls.peet.ws/api/all）双臂各 1 次，对比 JA3/JA4
     是否真的不同 —— 证明「指纹选项」改变了可观测 TLS 形态；
  3. site（触发条件本体）：对每个目标站
       a) POST /solve 取 cf_clearance + UA（求解服务，经同一代理出口）；
       b) 同 UA + 同 cookie + 同出口回放 arm A（default Transport 1 次）；
       c) 同 UA + 同 cookie + 同出口回放 arm B（firefox 指纹客户端 1 次）。
     比较两臂 status / body_len / challenge markers。

纪律（policy.md §2）：
  · 先 --dry-run 看计划；--max-requests 硬上限（默认 12，D-9 批准）；
  · 同站串行：相邻两次打同一站之间 sleep --gap（默认 30s）；
  · 求解失败记失败并继续下一个站，同站不重试；
  · cookie 经临时文件交给 tlsab（不走 argv）；evidence 不落 cookie 值，cf_clearance 只记长度；
  · 退出码：0 = 运行完成且有配对样本（**含触发情形** —— 是否触发看 evidence 的
    trigger_observed / conclusion，不要只凭退出码判阴性）；1 = 无有效配对样本（不是
    阴性结论）；2 = 预检拒绝（同出口确认失败 / 输出不可写 / 超预算）；3 = 运行中断或
    evidence 写入失败（已尽力落盘/打到 stderr）。

用法：
  python scripts/bp21_tls_ab.py --dry-run
  python scripts/bp21_tls_ab.py --solver http://127.0.0.1:8895 \
      --proxy http://127.0.0.1:10808 \
      --site https://www.udemy.com/ --site https://www.glassdoor.co.uk/ \
      --out evidence/bp21-tls-fingerprint-ab.json
"""

from __future__ import annotations

import argparse
import json
import os
import re
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
GO_DIR = ROOT / "gocfsolve"
PROBE_UA = ("Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:156.0) Gecko/20100101 Firefox/156.0")
DEFAULT_ECHO = "https://tls.peet.ws/api/all"
ECHO_EXTRACT = "tls.ja3_hash,tls.ja4,tls.ja3_text"


def build_tlsab(out_dir: Path) -> Path:
    exe = out_dir / ("tlsab.exe" if os.name == "nt" else "tlsab")
    subprocess.run(["go", "build", "-o", str(exe), "./examples/tlsab"],
                   cwd=str(GO_DIR), check=True)
    return exe


def run_arm(exe: Path, url: str, ua: str, cookie: str, profile: str,
            proxy: str, timeout: int = 60, extract: str = "") -> dict:
    """跑 tlsab 一臂（恰好 1 个真实请求，不跟随重定向），解析其单行 JSON 输出。

    cookie 写进临时文件用 -cookie-file 传（不进 argv：进程表里看不到 cf_clearance）。
    """
    fd, cookie_path = tempfile.mkstemp(prefix="bp21-cookie-", suffix=".txt")
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as f:
            f.write(cookie)
        cmd = [str(exe), "-url", url, "-ua", ua, "-cookie-file", cookie_path,
               "-profile", profile, "-timeout", f"{timeout}s"]
        if extract:
            cmd += ["-extract", extract]
        if proxy:
            # 代理 URL 可能带 user:pass —— 走环境变量 BP21_PROXY（tlsab 读取），不进 argv
            env = {**os.environ, "BP21_PROXY": proxy}
        else:
            # 直连模式：父进程 /health、/solve 都是 ProxyHandler({}) 直连，而子进程的 Go Transport
            # 默认 http.ProxyFromEnvironment —— 不剥掉环境代理变量就会「求解直连、回放走环境代理」
            env = {k: v for k, v in os.environ.items()
                   if k.lower() not in ("http_proxy", "https_proxy", "all_proxy", "bp21_proxy")}
        try:
            p = subprocess.run(cmd, capture_output=True, text=True, timeout=timeout + 30,
                               encoding="utf-8", errors="replace", env=env)
        except subprocess.TimeoutExpired:
            return {"profile": profile, "ok": False, "error_kind": "timeout",
                    "error": f"tlsab 超过 {timeout + 30}s 未返回", "exit_code": None}
        except OSError as e:
            return {"profile": profile, "ok": False, "error_kind": "spawn",
                    "error": scrub_credentials(f"{type(e).__name__}: {e}", proxy), "exit_code": None}
    finally:
        try:
            os.remove(cookie_path)
        except OSError:
            pass
    try:
        out = json.loads((p.stdout or "").strip().splitlines()[-1])
        if not isinstance(out, dict):
            out = {"profile": profile, "ok": False, "raw": str(out)[:120],
                   "error": f"tlsab 输出不是 JSON 对象（{type(out).__name__}）"}
    except Exception:
        out = {"profile": profile, "ok": False,
               "error": f"tlsab 输出无法解析 rc={p.returncode} stderr={p.stderr[:200]}"}
    if isinstance(out.get("error"), str):     # tlsab 自己的 error / stderr 兜底里的代理凭据一律抹掉
        out["error"] = scrub_credentials(out["error"], proxy)
    out["exit_code"] = p.returncode
    return out


def _proxy_identity(u: str) -> tuple[str, str]:
    """(scheme, host:port) 精确身份：scheme 小写；默认端口规范化（http→80 / https→443）。

    用 == 比较，绝不做子串匹配；scheme 也参与比较（socks5:// 与 http:// 不是同一条出口）。
    无 scheme 的写法（"host:port"）按 http 归一（与 --proxy 的缺省语义一致）。
    """
    try:
        parts = urllib.parse.urlsplit(u if "://" in u else "//" + u)
        host = (parts.hostname or "").lower()
        port = parts.port
    except ValueError:
        return ("", "")
    if not host:
        return ("", "")
    scheme = parts.scheme.lower() or "http"
    if port is None:
        port = {"http": 80, "https": 443, "socks5": 1080, "socks5h": 1080}.get(scheme)
    return (scheme, f"{host}:{port}" if port else host)


def mask_proxy(proxy: str) -> str:
    """scheme://[userinfo@]host:port → scheme://host:port（evidence/dry-run 不落代理凭据）。

    也接受无 scheme 写法（"host:port"/"user:pass@host:port"，与 _proxy_identity 同口径）。
    """
    if not proxy:
        return ""
    try:
        u = urllib.parse.urlsplit(proxy if "://" in proxy else "//" + proxy)
        hostport = u.netloc.rsplit("@", 1)[-1]
    except ValueError:
        return "<invalid>"
    return f"{u.scheme}://{hostport}" if u.scheme else hostport


def scrub_credentials(text: str, proxy: str = "") -> str:
    """把错误文本里可能被回显的代理凭据抹掉（`scheme://user:pass@host` → `scheme://host`）。

    子进程/net/http 的报错可能把代理 URL 原样带出来；error 字段进 evidence 前一律过这里。
    另外若 --proxy 带了密码且其原文出现在文本里（协议栈有时只打 user:pass 片段），也替换掉。
    """
    out = re.sub(r"([A-Za-z][A-Za-z0-9+.-]*://)[^\s/]+@", r"\1", str(text or ""))
    if proxy:
        try:
            u = urllib.parse.urlsplit(proxy if "://" in proxy else "//" + proxy)
            secret = u.password or ""
        except ValueError:
            secret = ""
        if secret:
            # 过短的口令替换会误伤整段文本（把每个字母都换成 ***）；URL 形态已由上面的正则兜住
            for cand in (secret, urllib.parse.unquote(secret)):
                if len(cand) >= 4:
                    out = out.replace(cand, "***")
    return out


def read_token(token_file: str) -> str:
    """从 .env 读 CF_SOLVE_TOKEN（去成对引号；空值回落环境变量；不外泄）。"""
    try:
        for line in Path(token_file).read_text(encoding="utf-8", errors="replace").splitlines():
            if line.startswith("CF_SOLVE_TOKEN="):
                val = line.split("=", 1)[1].strip().strip('"').strip("'").strip()
                if val:
                    return val
                break
    except OSError:
        pass
    return os.environ.get("CF_SOLVE_TOKEN", "").strip().strip('"').strip("'").strip()


def solve(solver_base: str, token: str, url: str, timeout: int = 120) -> dict:
    """POST /solve（本地服务；不经过环境代理）。返回响应 JSON + 耗时。"""
    opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))
    data = json.dumps({"url": url, "timeout": timeout}).encode()
    req = urllib.request.Request(
        f"{solver_base}/solve", data=data, method="POST",
        headers={"Content-Type": "application/json",
                 "Authorization": f"Bearer {token}"})
    t0 = time.monotonic()
    try:
        with opener.open(req, timeout=timeout + 60) as r:
            body = json.loads(r.read().decode("utf-8", "replace") or "{}")
            if not isinstance(body, dict):
                body = {}
            body["_status"] = r.status
    except urllib.error.HTTPError as e:
        try:
            body = json.loads(e.read().decode("utf-8", "replace") or "{}")
        except Exception:
            body = {}
        if not isinstance(body, dict):    # 合法非对象 JSON（null/[]/"…"）→ 归一为空 dict
            body = {}
        body["_status"] = e.code
    except Exception as e:  # noqa: BLE001
        body = {"ok": False, "error_code": "client-error", "error": f"{type(e).__name__}: {e}"}
        body["_status"] = 0
    body["_elapsed_s"] = round(time.monotonic() - t0, 2)
    return body


def check_egress(solver_base: str, token: str, proxy: str) -> tuple[bool, str]:
    """确认求解服务只有 --proxy 这**一个**出口（读 /health 的 proxies 脱敏快照）。

    求解与回放不同出口时 cf_clearance 直接失效，403/200 的差分就不再是 TLS 指纹信号 ——
    确认不了一律 fail closed，拒绝消耗预算。/solve 按域一致性哈希在多代理池里选出口，
    「池子里含有匹配项」不足以保证同出口 —— 必须「唯一代理 == --proxy」（单代理才确定）。
    """
    opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))
    req = urllib.request.Request(f"{solver_base}/health",
                                 headers={"Authorization": f"Bearer {token}"})
    try:
        with opener.open(req, timeout=10) as r:
            health = json.loads(r.read().decode("utf-8", "replace") or "{}")
    except Exception as e:  # noqa: BLE001
        return False, f"/health 读不到：{type(e).__name__}: {e}"
    if not isinstance(health, dict):
        return False, f"/health 返回的不是 JSON 对象（{type(health).__name__}）"
    proxies = health.get("proxies")
    if proxies is None:
        entries = []                       # 无代理池时 /health 不带 proxies 字段（service.py health()）
    elif isinstance(proxies, dict) and isinstance(proxies.get("entries", []), list):
        entries = proxies.get("entries") or []
    else:
        return False, f"/health.proxies 形状不认识（{type(proxies).__name__}）"
    if any(not isinstance(e, dict) for e in entries):
        return False, "/health.proxies.entries 含非对象项"
    configured = [str(e.get("proxy") or "") for e in entries]
    masked = [mask_proxy(c) for c in configured]
    if proxy:
        wanted = _proxy_identity(proxy)
        if not wanted[1]:
            return False, f"--proxy 缺 host:port：{mask_proxy(proxy)!r}"
        if len(configured) > 1:
            return False, (f"求解服务配置了 {len(configured)} 个代理 {masked}：/solve 按域一致性"
                           f"哈希选出口，不能保证与 --proxy 同出口 —— 请用单个 --proxy 启动 "
                           "service.py 后重跑")
        if len(configured) == 1 and _proxy_identity(configured[0]) == wanted:
            return True, f"求解服务唯一代理 {masked} 与 --proxy 同出口（scheme 与 host:port 均一致）"
        return False, (f"求解服务未配置同身份代理 {mask_proxy(proxy)}（proxies={masked}）—— "
                       "scheme 与 host:port 必须完全一致；请用同一 --proxy 启动 service.py 后重跑")
    if configured:
        return False, f"未给 --proxy（要求直连）但求解服务配置了代理：{masked}"
    return True, "求解服务未配置代理池 + 回放直连：同为直连"


def cookie_header_from(solution: dict) -> str:
    """把 /solve 的 cookie_list 拼成 Cookie 头（两臂使用同一字符串）。

    与 clearance_len 同口径：cookie_list 里没有 cf_clearance 而顶层有 → 回落
    `cf_clearance=<顶层值>`。拼不出任何 cookie 时返回 ""（调用方按无凭证处理，不匿名回放）。
    """
    parts = []
    has_clearance = False
    for c in solution.get("cookie_list") or []:
        if isinstance(c, dict) and c.get("name") and c.get("value") is not None:
            parts.append(f"{c['name']}={c['value']}")
            if c["name"] == "cf_clearance":
                has_clearance = True
    top = solution.get("cf_clearance")
    if not has_clearance and top:
        parts.append(f"cf_clearance={top}")
    return "; ".join(parts)


def clearance_len(solution: dict) -> int:
    """cf_clearance 长度：优先顶层 cf_clearance，缺失时从 cookie_list 同名项取。"""
    top = solution.get("cf_clearance") or ""
    if top:
        return len(str(top))
    for c in solution.get("cookie_list") or []:
        if isinstance(c, dict) and c.get("name") == "cf_clearance":
            return len(str(c.get("value") or ""))
    return 0


def _arm_view(arm: dict) -> dict:
    """evidence 只留安全字段（无 cookie）。"""
    keep = ("profile", "ok", "status", "body_len", "body_truncated", "title",
            "cf_mitigated", "markers", "elapsed_ms", "error_kind", "error",
            "extracted", "extracted_ok", "exit_code")
    return {k: arm.get(k) for k in keep if k in arm}


def classify(arm_a: dict, arm_b: dict) -> str:
    """单站两臂判定。"""
    if not arm_a.get("ok") or not arm_b.get("ok"):
        return "inconclusive"
    m_a = arm_a.get("markers") or {}
    m_b = arm_b.get("markers") or {}
    chal_a = bool(m_a.get("cf_chl") or m_a.get("challenge_platform"))
    chal_b = bool(m_b.get("cf_chl") or m_b.get("challenge_platform"))
    sa, sb = arm_a.get("status"), arm_b.get("status")
    if sa == 403 and sb == 200 and not chal_b and not arm_b.get("cf_mitigated"):
        # 默认 403（无论 403 是挑战页还是纯拦截页——触发条件的原文就是「默认 403、换指纹 200」）
        # 且指纹臂 200 且不是缓解页 —— 触发条件出现。A 臂的 markers 只作注释，不作门槛。
        return "TRIGGER"
    if sa == sb and chal_a == chal_b and bool(arm_a.get("cf_mitigated")) == bool(arm_b.get("cf_mitigated")):
        return "same"                      # 同状态 + 同挑战标记 + 同缓解头才算一致
    if sa == 200 and sb == 403:
        return "reverse"
    return "diff"


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description="B-P2-1 TLS 指纹回放 A/B（真机，预算内）")
    ap.add_argument("--solver", default="http://127.0.0.1:8895", help="本地求解服务地址")
    ap.add_argument("--token-file", default=str(ROOT / ".env"))
    ap.add_argument("--proxy", default="", help="求解与两臂共用的 http:// 代理（同一出口）")
    ap.add_argument("--site", action="append", default=[], help="目标站 URL，可重复")
    ap.add_argument("--echo-url", default=DEFAULT_ECHO, help="指纹回显端点（空 = 跳过 echo 段）")
    ap.add_argument("--echo-cookie", default="bp21=probe", help="echo 段的占位 Cookie")
    ap.add_argument("--gap", type=float, default=30.0, help="同站相邻两次请求的间隔秒数")
    ap.add_argument("--timeout", type=int, default=120, help="/solve 的 timeout 秒")
    ap.add_argument("--max-requests", type=int, default=12, help="本次运行的硬预算（D-9 批准 12）")
    ap.add_argument("--out", default="", help="evidence JSON 输出路径")
    ap.add_argument("--dry-run", action="store_true", help="只打印计划，不发任何请求")
    args = ap.parse_args(argv)
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:  # noqa: BLE001
        pass
    if args.gap < 0 or args.timeout <= 0:
        print("参数非法：--gap 必须 >= 0 且 --timeout 必须 > 0", file=sys.stderr)
        return 2

    planned = 0
    if args.echo_url:
        planned += 2
    planned += 3 * len(args.site)

    if args.dry_run:
        # dry-run 只打印计划：在任何落盘（含 --out 预检）之前返回，不产生文件系统副作用
        shown_proxy = mask_proxy(args.proxy) or "直连"
        print(f"[dry-run] 同出口确认：读 {args.solver}/health 的 proxies 快照比对 --proxy={shown_proxy}")
        print(f"[dry-run] echo: {args.echo_url or '(skip)'} ×2（default / firefox，代理={shown_proxy}）")
        for s in args.site:
            print(f"[dry-run] site: {s} → solve 1 + replay default 1 + replay firefox 1（同站间隔 {args.gap}s）")
        print(f"[dry-run] 计划请求数 {planned} / 预算 {args.max_requests}；evidence → {args.out or '(stdout)'}")
        return 0

    out_path = Path(args.out) if args.out else None
    if out_path is not None:
        # 预算花完才写盘时才发现输出不可写 = 白烧出口信誉：进循环前先建目录 + 试写 + 非目录
        try:
            if out_path.is_dir():
                raise IsADirectoryError(f"--out 指向目录：{out_path}")
            out_path.parent.mkdir(parents=True, exist_ok=True)
            probe = out_path.with_name(out_path.name + ".writetest")
            probe.write_text("ok", encoding="utf-8")
            probe.unlink()
        except OSError as e:
            print(f"--out 不可写：{e}", file=sys.stderr)
            return 2
    if planned > args.max_requests:
        print(f"计划请求数 {planned} 超过预算 {args.max_requests}，拒绝执行", file=sys.stderr)
        return 2

    token = read_token(args.token_file)
    egress_ok, egress_detail = check_egress(args.solver, token, args.proxy)
    if not egress_ok:
        print(f"同出口确认失败：{egress_detail}；拒绝执行（A/B 判据要求求解与回放同一出口）",
              file=sys.stderr)
        return 2

    used = 0
    evidence: dict = {
        "task_id": "bp21-tls-fingerprint-ab",
        "date": time.strftime("%Y-%m-%d"),
        "status": "done",
        "method": "同 cookie+同 UA+同出口：arm A = Go 默认 Transport（defaultReplayClient 路径），"
                  "arm B = cfsolve.FingerprintReplayClient(\"firefox\")（经 WithReplayClient 注入）",
        "proxy": mask_proxy(args.proxy) or "(direct)",
        "egress_check": egress_detail,
        "budget": {"approved": args.max_requests, "planned": planned, "used": 0},
        "echo": None,
        "sites": [],
    }

    crashed = None
    write_failed = False
    try:
        with tempfile.TemporaryDirectory(prefix="bp21-") as td:
            exe = build_tlsab(Path(td))

            if args.echo_url:
                echo = {"url": args.echo_url, "arms": []}
                for prof in ("default", "firefox"):
                    arm = run_arm(exe, args.echo_url, PROBE_UA, args.echo_cookie, prof,
                                  args.proxy, timeout=60, extract=ECHO_EXTRACT)
                    used += 1
                    echo["arms"].append(_arm_view(arm))
                    if args.gap:
                        time.sleep(min(args.gap, 5.0))
                ea = echo["arms"][0].get("extracted") or {}
                eb = echo["arms"][1].get("extracted") or {}
                ha, hb = ea.get("tls.ja3_hash"), eb.get("tls.ja3_hash")
                qa, qb = ea.get("tls.ja4"), eb.get("tls.ja4")
                if echo["arms"][0].get("ok") and echo["arms"][1].get("ok") and ha and hb:
                    echo["ja3_differs"] = ha != hb
                else:
                    # 任一臂失败/没取到 ja3_hash ≠「指纹相同」：记 null + 原因，不谎报阴性
                    echo["ja3_differs"] = None
                    echo["ja3_reason"] = "echo 臂失败或未取到 tls.ja3_hash，无法比较"
                if echo["arms"][0].get("ok") and echo["arms"][1].get("ok") and qa and qb:
                    echo["ja4_differs"] = qa != qb
                else:
                    echo["ja4_differs"] = None
                    echo["ja4_reason"] = "echo 臂失败或未取到 tls.ja4，无法比较"
                evidence["echo"] = echo

            last_hit: dict[str, float] = {}   # 同 host 串行：跨条目的相邻请求也隔 --gap
            for site in args.site:
                entry: dict = {"url": site, "solve": None, "arm_default": None,
                               "arm_firefox": None, "verdict": "inconclusive"}
                # 立即挂进 evidence 并原地补字段：任何时点中断（Ctrl-C/异常）已花的预算
                # （solve 结果、A 臂结果）都在已落盘的 evidence 里
                evidence["sites"].append(entry)
                host_key = urllib.parse.urlsplit(site).netloc.lower()
                wait = args.gap - (time.monotonic() - last_hit.get(host_key, 0.0))
                if wait > 0:
                    time.sleep(wait)           # 同 host 上一条目刚打完 → 补足 --gap 再 solve
                sv = solve(args.solver, token, site, timeout=args.timeout)
                used += 1
                last_hit[host_key] = time.monotonic()
                ok = bool(sv.get("ok")) and bool(sv.get("solved"))
                entry["solve"] = {
                    "ok": ok,
                    "status": sv.get("_status"),
                    "error_code": sv.get("error_code", ""),
                    "elapsed_s": sv.get("_elapsed_s"),
                    "cf_clearance_len": clearance_len(sv),
                    "cached": sv.get("cached"),
                }
                if not ok:
                    entry["verdict"] = "solve-failed"
                    continue
                ua = sv.get("user_agent") or ""
                cookie = cookie_header_from(sv)
                entry["ua_len"] = len(ua)
                entry["cookie_len"] = len(cookie)
                if not cookie or clearance_len(sv) == 0:
                    # 没有可回放的凭证：两臂会匿名打目标 → 落成假的 same/阴性结论，直接记失败
                    entry["verdict"] = "solve-failed"
                    entry["solve"]["note"] = "no-credential"
                    continue

                time.sleep(args.gap)
                arm_a = run_arm(exe, site, ua, cookie, "default", args.proxy, timeout=60)
                used += 1
                last_hit[host_key] = time.monotonic()
                entry["arm_default"] = _arm_view(arm_a)

                time.sleep(args.gap)
                arm_b = run_arm(exe, site, ua, cookie, "firefox", args.proxy, timeout=60)
                used += 1
                last_hit[host_key] = time.monotonic()
                entry["arm_firefox"] = _arm_view(arm_b)

                entry["verdict"] = classify(arm_a, arm_b)
    except KeyboardInterrupt:
        # Ctrl-C 也算「运行中断」：标 partial，finally 落盘后用退出码 3 收尾
        crashed = "KeyboardInterrupt"
        evidence["status"] = "partial"
        evidence["error"] = crashed
    except Exception as e:  # noqa: BLE001 —— 已花掉的预算不能白烧：部分样本必须落盘
        crashed = scrub_credentials(f"{type(e).__name__}: {e}", args.proxy)
        evidence["status"] = "partial"
        evidence["error"] = crashed
    finally:
        evidence["budget"]["used"] = used
        verdicts = [s.get("verdict") for s in evidence["sites"]]
        hist: dict[str, int] = {}
        for v in verdicts:
            hist[str(v)] = hist.get(str(v), 0) + 1
        paired = sum(hist.get(k, 0) for k in ("same", "TRIGGER", "diff", "reverse"))
        triggers = [s["url"] for s in evidence["sites"] if s.get("verdict") == "TRIGGER"]
        evidence["verdict_histogram"] = hist
        evidence["paired_samples"] = paired
        evidence["trigger_observed"] = bool(triggers)
        evidence["trigger_sites"] = triggers
        if triggers:
            evidence["conclusion"] = "触发条件出现：至少一站默认 Transport 被拒而指纹客户端通过"
        elif crashed is not None:
            if paired == 0:
                evidence["conclusion"] = (
                    f"运行中断（{crashed}）：未取得任何配对样本 —— 中断导致的空结果，"
                    "不是触发条件的阴性结论")
            else:
                evidence["conclusion"] = (
                    f"运行中断（{crashed}）：仅取得 {paired} 站配对样本（verdict_histogram={hist}）"
                    "—— 样本不完整，不构成完整结论")
        elif paired == 0:
            evidence["status"] = "no-sample"
            evidence["conclusion"] = ("无有效配对样本：没有站点取得可比较的两臂结果（求解失败/未完成）"
                                      "—— 这不是触发条件的阴性结论")
        else:
            evidence["conclusion"] = (
                f"未观察到触发条件：{paired} 站取得配对样本（verdict_histogram={hist}）；"
                "TLS 指纹回放选项保持选项式、不入默认路径")

        text = json.dumps(evidence, ensure_ascii=False, indent=2)
        if out_path is not None:
            saved = False
            try:
                # 原子落盘：先写同目录临时文件再 replace —— 中途 OSError 不会截断旧 evidence
                tmp = out_path.with_name(out_path.name + ".tmp")
                tmp.write_text(text + "\n", encoding="utf-8")
                os.replace(tmp, out_path)
                saved = True
            except (OSError, UnicodeEncodeError) as e:   # 孤立代理项 JSON 串写 UTF-8 会抛 UnicodeEncodeError
                write_failed = True
                print(text, file=sys.stderr)   # 兜底：JSON 打到 stderr，预算不白烧
                print(f"evidence 写入失败（{type(e).__name__}: {e}）—— JSON 已打到 stderr",
                      file=sys.stderr)
            if saved:
                try:
                    print(f"evidence → {out_path}（used {used}/{args.max_requests}，paired {paired}）")
                except OSError:                # 提示行 BrokenPipe 不是写盘失败（文件已落盘成功）
                    pass
        else:
            try:
                print(text)
            except OSError:                    # BrokenPipeError 等（例如 | head）
                write_failed = True
                print(text, file=sys.stderr)

    if crashed is not None:
        print(f"运行中断：{crashed}（已把部分样本落盘）", file=sys.stderr)
        return 3
    if write_failed:
        return 3
    if triggers:
        return 0
    return 0 if paired > 0 else 1


if __name__ == "__main__":
    raise SystemExit(main())
