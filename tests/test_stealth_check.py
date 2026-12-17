"""stealth_check 的离线单测：不启浏览器，只测探针完整性 + 判定清单。"""

from __future__ import annotations

import importlib.util
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SCRIPT = ROOT / "scripts" / "stealth_check.py"


def _load():
    spec = importlib.util.spec_from_file_location("stealth_check", SCRIPT)
    mod = importlib.util.module_from_spec(spec)
    sys.modules["stealth_check"] = mod
    spec.loader.exec_module(mod)  # type: ignore[union-attr]
    return mod


sc = _load()


def _firefox_probe() -> dict:
    return {
        "ua": "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:128.0) Gecko/20100101 Firefox/128.0",
        "productSub": "20100101",
        "oscpu": "Windows NT 10.0; Win64; x64",
        "uaDataPresent": False,
        "uaData": None,
        "plugins": {"count": 5},
        "engine": {"hasMozInnerScreenX": True, "hasChrome": False},
        "screen": {"width": 1920, "height": 1080},
        "outerWH": [1920, 1040],
        "innerWH": [1920, 950],
        "isExtended": None,
        "fontWidths": [612.4, 603.1, 655.7, 640.2, 701.9, 590.3, 688.8,
                       630.5, 678.2, 615.9, 720.1, 599.4, 651.7, 607.2,
                       674.3, 698.6, 622.8],
        "tamper": {"getImageData": True, "getParameter": True,
                   "RTCPeerConnection": True, "webdriver": True},
        "webdriver": False,
        "deviceMemory": None,
    }


def _chromium_probe() -> dict:
    return {
        "ua": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
              "(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
        "productSub": "20030107",
        "oscpu": None,
        "uaDataPresent": True,
        "uaData": {"brands": ["Chromium/131", "Google Chrome/131"],
                   "mobile": False, "platform": "Windows"},
        "plugins": {"count": 5},
        "engine": {"hasMozInnerScreenX": False, "hasChrome": True},
        "screen": {"width": 1920, "height": 1080},
        "outerWH": [1920, 1040],
        "innerWH": [1920, 950],
        "isExtended": False,
        "fontWidths": [612.4, 603.1, 655.7, 640.2, 701.9, 590.3, 688.8,
                       630.5, 678.2, 615.9, 720.1, 599.4, 651.7, 607.2,
                       674.3, 698.6, 622.8],
        "tamper": {"getImageData": True, "getParameter": True},
        "webdriver": False,
        "deviceMemory": 8,
    }


def test_clean_firefox_probe_passes():
    out = sc.detect_automation(_firefox_probe())
    assert out["pass"] is True, out["blocked_by"]
    assert out["blocked_by"] == []
    assert out["risk_flags"] == []
    ids = [c["id"] for c in out["checks"]]
    assert ids == ["probe_incomplete", "geometry_quantized", "webdriver_true",
                   "webdriver_stripped", "gecko_contradiction", "window_exceeds_screen",
                   "viewport_override", "headless_token", "native_tamper"]


def test_clean_chromium_probe_with_webdriver_absent_passes():
    out = sc.detect_automation(_chromium_probe())
    assert out["pass"] is True, out["blocked_by"]


def test_missing_probe_fields_flag_probe_incomplete():
    probe = _firefox_probe()
    probe.pop("oscpu")
    probe["screen"] = "bad"
    out = sc.detect_automation(probe)
    assert out["pass"] is False
    assert out["blocked_by"] == ["probe_incomplete"]
    assert "oscpu" in out["checks"][0]["detail"]

    assert sc.detect_automation(None)["blocked_by"] == ["probe_missing"]


def test_whole_pixel_font_widths_flag_geometry_quantized():
    probe = _firefox_probe()
    probe["fontWidths"] = list(range(500, 500 + 17 * 10, 10))
    out = sc.detect_automation(probe)
    assert out["blocked_by"] == ["geometry_quantized"]


def test_real_camoufox_shape_whole_px_with_three_distinct_is_quantized():
    """2026-12-17 真机基线形状：13/17 整像素、3 个 distinct → 不通过。"""
    probe = _firefox_probe()
    probe["fontWidths"] = [1204, 1150, 983.33, 1204, 1150, 1083.33, 1214,
                           1150, 1150, 1150, 1150, 1150, 1206.27, 1120.67,
                           1150, 1150, 1150]
    out = sc.detect_automation(probe)
    assert out["blocked_by"] == ["geometry_quantized"]
    geo = next(c for c in out["checks"] if c["id"] == "geometry_quantized")
    assert geo["detail"] == "13/17 whole-px, 3 distinct"


def test_whole_px_with_few_distinct_passes_geometry():
    """整像素但 distinct < 3（缺失字体回退同一宽度）不判量化。"""
    probe = _firefox_probe()
    probe["fontWidths"] = [1150] * 8 + [612.4, 603.1, 655.7, 640.2, 701.9,
                                        590.3, 688.8, 630.5, 678.2]
    out = sc.detect_automation(probe)
    assert out["pass"] is True, out["blocked_by"]


def test_wrong_font_width_count_flags_probe_incomplete():
    probe = _firefox_probe()
    probe["fontWidths"] = probe["fontWidths"][:-1]
    out = sc.detect_automation(probe)
    assert out["blocked_by"] == ["probe_incomplete"]
    assert "fontWidths.length" in out["checks"][0]["detail"]


def test_webdriver_true_is_blocked():
    probe = _firefox_probe()
    probe["webdriver"] = True
    assert sc.detect_automation(probe)["blocked_by"] == ["webdriver_true"]


def test_chromium_without_webdriver_key_flag_stripped():
    probe = _chromium_probe()
    probe.pop("webdriver", None)
    assert sc.detect_automation(probe)["blocked_by"] == ["webdriver_stripped"]


def test_chromium_with_null_webdriver_flag_stripped():
    """Playwright 把 undefined 序列化成 None——必须按被剥离算，而不是当成正常。"""
    probe = _chromium_probe()
    probe["webdriver"] = None
    assert sc.detect_automation(probe)["blocked_by"] == ["webdriver_stripped"]


def test_gecko_with_chromium_only_fields_flag_contradiction():
    probe = _firefox_probe()
    probe["deviceMemory"] = 8
    assert sc.detect_automation(probe)["blocked_by"] == ["gecko_contradiction"]


def test_window_taller_than_single_screen_is_blocked():
    probe = _firefox_probe()
    probe["isExtended"] = False
    probe["outerWH"] = [1920, 1200]
    assert sc.detect_automation(probe)["blocked_by"] == ["window_exceeds_screen"]


def test_viewport_equal_to_screen_is_blocked():
    probe = _firefox_probe()
    probe["innerWH"] = [1920, 1080]
    probe["outerWH"] = [1920, 1090]
    assert sc.detect_automation(probe)["blocked_by"] == ["viewport_override"]


def test_headless_token_in_ua_or_brands_is_blocked():
    probe = _firefox_probe()
    probe["ua"] = probe["ua"].replace("Firefox/128.0", "HeadlessChrome/131.0")
    assert sc.detect_automation(probe)["blocked_by"] == ["headless_token"]

    probe2 = _chromium_probe()
    probe2["uaData"]["brands"] = ["HeadlessChrome/131"]
    assert sc.detect_automation(probe2)["blocked_by"] == ["headless_token"]


def test_tampered_native_function_is_risk_flag_not_blocking():
    probe = _firefox_probe()
    probe["tamper"]["getImageData"] = False
    out = sc.detect_automation(probe)
    assert out["pass"] is True
    assert out["risk_flags"] == ["native_tamper"]
