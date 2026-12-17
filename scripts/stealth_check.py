"""stealth 离线自检：在真实 Camoufox 里采集自动化探针，跑判定清单。

判定清单移植自 tiagozip/cap 的 `core/src/detect.js::detectAutomation`（按判定逻辑重写，
不复制其代码）：`probe_incomplete` / `geometry_quantized` / `webdriver_true` /
`webdriver_stripped` / `gecko_contradiction` / `window_exceeds_screen` /
`viewport_override` / `headless_token` 八项 gating，`native_tamper` 为 risk 标记
（JS 覆写函数本身就是破绽，但不单凭它判死）。

为什么需要：stealth 注入默认关闭（G-07），重启前要有客观门槛——旧 `test_stealth.py`
只断言字符串存在，复现不了"注入后被原生性检测识别"这类问题。

用法：
    python scripts/stealth_check.py                   # Camoufox headed，无注入
    python scripts/stealth_check.py --stealth         # 同上 + R-1 stealth 注入
    python scripts/stealth_check.py --headless --json-out evidence/stealth-check.json
退出码：gating 全过 0，否则 1。
"""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

PROBE_FIELD_TYPES = {
    "ua": "string",
    "productSub": "string",
    "oscpu": "nullableString",
    "uaDataPresent": "boolean",
    "uaData": "nullableObject",
    "plugins": "object",
    "engine": "object",
    "screen": "object",
    "outerWH": "array",
    "innerWH": "array",
    "isExtended": "nullableBoolean",
    "fontWidths": "array",
    "tamper": "nullableObject",
}

MAX_DETAIL_FIELDS = 6
OUTER_HEIGHT_SLACK = 16
FONT_STACKS = [
    "sans-serif", "serif", "monospace", "Arial", "'Times New Roman'", "'Courier New'",
    "'Segoe UI'", "'SF Pro Text'", "'Helvetica Neue'", "'Ubuntu'", "'DejaVu Sans'",
    "'Roboto'", "Tahoma", "Calibri", "'Cantarell'", "'Liberation Sans'", "'Noto Sans'",
]
_MOBILE_UA_PARTS = ("Android", "iPhone", "iPad", "iPod", "IEMobile", "BlackBerry",
                    "Mobile Safari", "; Mobile", "Silk", "Kindle", "Tizen", "Opera Mini")

#: 在页面里跑的探针：只读 navigator/screen/窗口尺寸/canvas 字宽/原生函数 toString。
PROBE_JS = r"""
(() => {
  const str = (v) => (typeof v === "string" ? v : "");
  let uaData = null, uaDataPresent = false;
  try {
    const d = navigator.userAgentData;
    uaDataPresent = typeof d !== "undefined" && d !== null;
    if (uaDataPresent) {
      uaData = {
        brands: Array.from(d.brands || []).map((b) => String(b.brand) + "/" + String(b.version)),
        mobile: !!d.mobile,
        platform: str(d.platform),
      };
    }
  } catch (e) {}
  const engine = {
    hasMozInnerScreenX: typeof window.mozInnerScreenX !== "undefined",
    hasChrome: typeof window.chrome !== "undefined",
  };
  const sc = window.screen || {};
  const isNative = (fn) => {
    try {
      return typeof fn === "function" &&
        Function.prototype.toString.call(fn).indexOf("[native code]") >= 0;
    } catch (e) { return false; }
  };
  const getterNative = (obj, key) => {
    try {
      const d = Object.getOwnPropertyDescriptor(obj, key);
      return !d || typeof d.get !== "function" ? true : isNative(d.get);
    } catch (e) { return false; }
  };
  const tamper = {};
  try { tamper.getImageData = isNative(CanvasRenderingContext2D.prototype.getImageData); } catch (e) {}
  try { tamper.getParameter = isNative(WebGLRenderingContext.prototype.getParameter); } catch (e) {}
  try { tamper.RTCPeerConnection = isNative(window.RTCPeerConnection); } catch (e) {}
  try { tamper.webdriver = getterNative(Navigator.prototype, "webdriver"); } catch (e) {}
  try { tamper.plugins = getterNative(Navigator.prototype, "plugins"); } catch (e) {}
  try { tamper.languages = getterNative(Navigator.prototype, "languages"); } catch (e) {}
  const fontWidths = (() => {
    try {
      const span = document.createElement("span");
      span.style.cssText = "position:absolute;left:-9999px;top:-9999px;font-size:72px;white-space:nowrap";
      span.textContent = "mmmmmmmmmmlli WwWwGg @#Xj";
      document.body.appendChild(span);
      const stacks = __FONT_STACKS__;
      const out = [];
      for (let i = 0; i < stacks.length; i++) {
        span.style.fontFamily = stacks[i];
        out.push(Math.round(span.getBoundingClientRect().width * 100) / 100);
      }
      document.body.removeChild(span);
      return out;
    } catch (e) { return []; }
  })();
  const probe = {
    ua: str(navigator.userAgent),
    productSub: str(navigator.productSub),
    oscpu: typeof navigator.oscpu === "string" ? navigator.oscpu : null,
    uaDataPresent,
    uaData: uaDataPresent ? uaData : null,
    plugins: { count: navigator.plugins ? navigator.plugins.length : 0 },
    engine,
    screen: { width: Number(sc.width) || 0, height: Number(sc.height) || 0 },
    outerWH: [Number(window.outerWidth) || 0, Number(window.outerHeight) || 0],
    innerWH: [Number(window.innerWidth) || 0, Number(window.innerHeight) || 0],
    isExtended: typeof sc.isExtended === "boolean" ? sc.isExtended : null,
    fontWidths,
    tamper,
    webdriver: typeof navigator.webdriver === "boolean" ? navigator.webdriver : undefined,
    deviceMemory: typeof navigator.deviceMemory === "number" ? navigator.deviceMemory : null,
  };
  return probe;
})()
"""


def _is_num(x) -> bool:
    return isinstance(x, (int, float)) and not isinstance(x, bool) and x == x and x not in (float("inf"), float("-inf"))


def _type_ok(value, kind: str) -> bool:
    if kind == "string":
        return isinstance(value, str)
    if kind == "boolean":
        return isinstance(value, bool)
    if kind == "object":
        return isinstance(value, dict)
    if kind == "array":
        return isinstance(value, list)
    if kind == "nullableObject":
        return value is None or isinstance(value, dict)
    if kind == "nullableBoolean":
        return value is None or isinstance(value, bool)
    if kind == "nullableString":
        return value is None or isinstance(value, str)
    return False


def probe_completeness(probe) -> list[str]:
    if not isinstance(probe, dict):
        return ["probe"]
    bad = []
    for field, kind in PROBE_FIELD_TYPES.items():
        if field not in probe or not _type_ok(probe[field], kind):
            bad.append(field)
    if isinstance(probe.get("fontWidths"), list) and len(probe["fontWidths"]) != len(FONT_STACKS):
        bad.append("fontWidths.length")
    return bad


def _is_mobile(probe: dict) -> bool:
    ua_data = probe.get("uaData")
    if isinstance(ua_data, dict) and ua_data.get("mobile") is True:
        return True
    ua = str(probe.get("ua") or "")
    return any(part.lower() in ua.lower() for part in _MOBILE_UA_PARTS)


def _geometry_stats(font_widths):
    widths = [w for w in (font_widths if isinstance(font_widths, list) else []) if _is_num(w)]
    if len(widths) < 6:
        return None
    whole = [w for w in widths if int(w) == w]
    return {"count": len(whole), "distinct": len({w for w in whole}), "n": len(widths)}


def detect_automation(probe: dict) -> dict:
    """运行判定清单，返回 {pass, blocked_by, risk_flags, checks}。"""
    if not isinstance(probe, dict):
        return {"pass": False, "checks": [], "blocked_by": ["probe_missing"], "risk_flags": []}

    checks = []

    def add(cid, passed, detail, gating=True):
        checks.append({"id": cid, "passed": bool(passed), "detail": detail, "gating": gating})

    incomplete = probe_completeness(probe)
    add("probe_incomplete", not incomplete,
        ("missing or malformed: " + ", ".join(incomplete[:MAX_DETAIL_FIELDS])) if incomplete else "all fields present")

    engine = probe.get("engine") if isinstance(probe.get("engine"), dict) else {}
    gecko = (engine.get("hasMozInnerScreenX") is True
             or (probe.get("productSub") == "20100101" and probe.get("uaDataPresent") is False)
             or (isinstance(probe.get("oscpu"), str) and probe.get("oscpu") not in ("", "__undefined")))
    chromium = probe.get("uaDataPresent") is True or engine.get("hasChrome") is True

    geo = _geometry_stats(probe.get("fontWidths"))
    quantized = bool(geo) and geo["count"] >= 5 and geo["distinct"] >= 3
    add("geometry_quantized", not quantized,
        f"{geo['count']}/{geo['n']} whole-px, {geo['distinct']} distinct" if geo else "not measured")

    webdriver = probe.get("webdriver")
    add("webdriver_true", webdriver is not True, f"webdriver={webdriver}")

    stripped = chromium and webdriver is None
    add("webdriver_stripped", not stripped,
        ("removed" if stripped else "ok") if chromium else "not a chromium engine")

    contradiction = gecko and (_is_num(probe.get("deviceMemory")) or probe.get("uaDataPresent") is True)
    add("gecko_contradiction", not contradiction, "gecko engine" if gecko else "n/a")

    screen = probe.get("screen") if isinstance(probe.get("screen"), dict) else {}
    outer = probe.get("outerWH") if isinstance(probe.get("outerWH"), list) else []
    inner = probe.get("innerWH") if isinstance(probe.get("innerWH"), list) else []
    single_monitor = probe.get("isExtended") is False
    outer_taller = (len(outer) > 1 and _is_num(outer[1]) and _is_num(screen.get("height"))
                    and outer[1] > screen["height"] + OUTER_HEIGHT_SLACK)
    exceeds = outer_taller and single_monitor
    add("window_exceeds_screen", not exceeds,
        ("ok" if single_monitor else "monitor layout unknown")
        if not exceeds else f"outerHeight {outer[1]} > screen.height {screen['height']}")

    viewport_is_screen = (
        not _is_mobile(probe)
        and len(inner) > 0 and len(inner) > 1
        and _is_num(inner[0]) and _is_num(inner[1])
        and inner[0] == screen.get("width") and inner[1] == screen.get("height")
        and len(outer) > 1 and _is_num(outer[1]) and outer[1] > inner[1]
    )
    add("viewport_override", not viewport_is_screen,
        f"viewport {inner[0]}x{inner[1]} == screen" if viewport_is_screen else "ok")

    brands = ""
    ua_data = probe.get("uaData")
    if isinstance(ua_data, dict) and isinstance(ua_data.get("brands"), list):
        brands = " ".join(str(b) for b in ua_data["brands"])
    headless = "headlesschrome" in brands.lower() or "headlesschrome" in str(probe.get("ua") or "").lower()
    add("headless_token", not headless, "HeadlessChrome present" if headless else "absent")

    tamper = probe.get("tamper") if isinstance(probe.get("tamper"), dict) else {}
    tampered = [k for k, v in tamper.items() if v is False]
    add("native_tamper", not tampered,
        ("JS-overridden: " + ", ".join(str(k) for k in tampered[:MAX_DETAIL_FIELDS])) if tampered else "native",
        False)

    failed = [c for c in checks if c["gating"] and not c["passed"]]
    return {
        "pass": not failed,
        "checks": checks,
        "blocked_by": [c["id"] for c in failed],
        "risk_flags": [c["id"] for c in checks if not c["gating"] and not c["passed"]],
    }


def collect_probe(*, headless: bool, stealth: bool, os_persona: str,
                  egress_id: str = "default") -> dict:
    """在真实 Camoufox 里采一次探针（不改求解路径）。"""
    from camoufox.sync_api import Camoufox

    if stealth:
        sys.path.insert(0, str(ROOT / "solver"))
        from stealth import stealth_init_script

    kwargs = {"headless": headless, "geoip": False}
    if os_persona:
        kwargs["os"] = [os_persona]
    with Camoufox(**kwargs) as browser:
        ctx = browser.new_context()
        if stealth:
            ctx.add_init_script(stealth_init_script(persona=os_persona, egress_id=egress_id))
        page = ctx.new_page()
        page.goto("data:text/html,<html><body>probe</body></html>", timeout=30000)
        try:
            return page.evaluate(PROBE_JS.replace("__FONT_STACKS__", json.dumps(FONT_STACKS)))
        finally:
            ctx.close()


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="stealth 离线自检（真实 Camoufox 探针 + cap 判定清单）")
    parser.add_argument("--stealth", action="store_true", help="注入 R-1 stealth 脚本后再探测")
    parser.add_argument("--headless", action="store_true", help="Camoufox 用 headless（默认 headed）")
    parser.add_argument("--os", default="", help="Camoufox 系统 persona（如 windows / macos）")
    parser.add_argument("--egress-id", default="default",
                        help="stealth 脚本种子用的出口标识（与 solver --egress-id 同值）")
    parser.add_argument("--json-out", default="", help="把报告写到指定 JSON 文件")
    args = parser.parse_args(argv)

    probe = collect_probe(headless=args.headless, stealth=args.stealth,
                          os_persona=args.os, egress_id=args.egress_id)
    result = detect_automation(probe)
    report = {
        "engine": "camoufox",
        "headless": args.headless,
        "stealth": args.stealth,
        "os_persona": args.os or None,
        **result,
        "probe": probe,
    }
    print(json.dumps(report, ensure_ascii=False, indent=2))
    if args.json_out:
        out = Path(args.json_out)
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    return 0 if result["pass"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
