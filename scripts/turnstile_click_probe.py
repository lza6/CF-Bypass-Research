"""Turnstile 交互式点击的真实浏览器探针（零真实站点流量）。

跑的是生产代码路径：Solver.solve(want=turnstile) → 存根页 route.fulfill →
渲染官方 widget → （交互式时）点击 checkbox → 轮询 token。目标 URL 的文档请求
被本地存根页 fulfill；出网的是 challenges.cloudflare.com 的官方脚本，以及目标页
（默认 example.com，保留域名）上少量同源子资源（如 favicon）。

只用 Cloudflare 官方测试 sitekey：
  3x00000000000000000000FF  强制交互（出现 "Verify you are human" 复选框）
  1x00000000000000000000AA  恒通过（对照组：不应需要点击）

用法：
    python scripts/turnstile_click_probe.py                       # 强制交互 key
    python scripts/turnstile_click_probe.py --sitekey 1x00000000000000000000AA
    python scripts/turnstile_click_probe.py --proxy http://127.0.0.1:10808 --json

退出码：0 = 拿到 token；1 = 未拿到（输出里带 error_code）；2 = 环境缺失（无 camoufox）。
"""

from __future__ import annotations

import argparse
import json
import sys
import tempfile
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "solver"))


def build_payload(*, sitekey: str, headed: bool, result: dict, elapsed: float) -> dict:
    """Describe the outcome without writing even a prefix of the token."""
    token = str(result.get("token") or "")
    return {
        "timestamp": time.strftime("%Y-%m-%dT%H:%M:%S%z"),
        "sitekey": sitekey,
        "mode": "headed" if headed else "headless",
        "browser_factory": "production_default",
        "ok": bool(token),
        "elapsed_s": round(elapsed, 2),
        "token_present": bool(token),
        "token_len": len(token),
        "token_field": result.get("token_field"),
        "error_code": result.get("error_code"),
        "message": result.get("message"),
    }


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--sitekey", default="3x00000000000000000000FF")
    ap.add_argument("--url", default="https://example.com/")
    ap.add_argument("--proxy", default="", help="形如 http://127.0.0.1:10808；空=直连")
    ap.add_argument("--timeout", type=float, default=90.0)
    ap.add_argument("--headed", action="store_true", help="有头浏览器（验证 headed 下点击坐标）")
    ap.add_argument("--json", action="store_true")
    ap.add_argument("--json-out", default="", help="可选：把同一份已脱敏结果写入 JSON 文件")
    args = ap.parse_args()

    try:
        import camoufox  # noqa: F401
    except ImportError:
        print("camoufox 未安装：pip install camoufox && python -m camoufox fetch", file=sys.stderr)
        return 2

    import service as svc

    proxy_pool = None
    if args.proxy:
        from proxypool import ProxyPool

        proxy_pool = ProxyPool([args.proxy])

    with tempfile.TemporaryDirectory(prefix="ts-click-probe-") as cache_dir:
        solver = svc.Solver(
            headless=not args.headed,
            cache_dir=cache_dir,
            token="probe",
            proxy_pool=proxy_pool,
        )
        t0 = time.monotonic()
        try:
            result = solver.solve(
                args.url, timeout=args.timeout, want="turnstile", sitekey=args.sitekey
            )
            ok = bool(result.get("token"))
        except svc.SolveError as exc:  # type: ignore[attr-defined]
            result = {"ok": False, "error_code": getattr(exc, "code", None),
                      "message": getattr(exc, "message", str(exc))}
            ok = False
        finally:
            elapsed = time.monotonic() - t0
            solver.close()

    payload = build_payload(sitekey=args.sitekey, headed=args.headed, result=result, elapsed=elapsed)
    if args.json_out:
        out_path = Path(args.json_out)
        out_path.parent.mkdir(parents=True, exist_ok=True)
        out_path.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(payload, ensure_ascii=False) if args.json else payload)
    return 0 if ok else 1


if __name__ == "__main__":
    raise SystemExit(main())
