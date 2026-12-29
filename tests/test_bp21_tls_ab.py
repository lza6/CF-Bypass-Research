"""scripts/bp21_tls_ab.py 的离线判据：classify / Cookie 头 / 代理身份 / 脱敏 / 退出码。"""

from __future__ import annotations

import importlib.util
import json
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def _load():
    path = ROOT / "scripts" / "bp21_tls_ab.py"
    spec = importlib.util.spec_from_file_location("bp21_tls_ab_mod", path)
    mod = importlib.util.module_from_spec(spec)
    assert spec.loader is not None
    sys.modules["bp21_tls_ab_mod"] = mod
    spec.loader.exec_module(mod)
    return mod


def _arm(status, *, ok=True, cf_mitigated=False, cf_chl=False, platform=False):
    return {"ok": ok, "status": status, "cf_mitigated": cf_mitigated,
            "markers": {"cf_chl": cf_chl, "challenge_platform": platform}}


def test_classify_table():
    m = _load()
    assert m.classify(_arm(403, cf_chl=True), _arm(200)) == "TRIGGER"
    assert m.classify(_arm(403), _arm(200)) == "TRIGGER", "A 臂不带挑战标记也按默认 403 算"
    assert m.classify(_arm(403), _arm(200, platform=True)) == "diff", "B 臂是挑战页不算通过"
    assert m.classify(_arm(403), _arm(200, cf_mitigated=True)) == "diff", "B 臂是缓解页不算通过"
    assert m.classify(_arm(200), _arm(200)) == "same"
    assert m.classify(_arm(403, cf_chl=True), _arm(403, cf_chl=True)) == "same"
    assert m.classify(_arm(200, cf_mitigated=True), _arm(200)) == "diff", "缓解头不同不算 same"
    assert m.classify(_arm(200, cf_chl=True), _arm(200)) == "diff", "挑战标记不同不算 same"
    assert m.classify(_arm(200), _arm(403)) == "reverse"
    assert m.classify(_arm(403, ok=False), _arm(200)) == "inconclusive"


def test_cookie_header_from_and_clearance_len_share_fallback():
    m = _load()
    assert m.cookie_header_from({"cookie_list": [{"name": "a", "value": "1"}],
                                 "cf_clearance": "top"}) == "a=1; cf_clearance=top"
    assert m.cookie_header_from({"cookie_list": [], "cf_clearance": "top"}) == "cf_clearance=top"
    assert m.cookie_header_from({"cf_clearance": "top"}) == "cf_clearance=top"
    assert m.cookie_header_from(
        {"cookie_list": [{"name": "cf_clearance", "value": "listval"}],
         "cf_clearance": "topval"}) == "cf_clearance=listval", "列表已有 cf_clearance 不重复拼"
    assert m.cookie_header_from({}) == ""
    assert m.cookie_header_from({"cookie_list": [{"name": "", "value": "x"}, "junk"]}) == ""
    assert m.clearance_len({"cookie_list": [], "cf_clearance": "top"}) == 3
    assert m.clearance_len({"cookie_list": [{"name": "cf_clearance", "value": "abcd"}]}) == 4
    assert m.clearance_len({}) == 0


def test_proxy_identity_and_mask_proxy_tables():
    m = _load()
    assert m._proxy_identity("http://u:p@Host:80") == ("http", "host:80")
    assert m._proxy_identity("HTTP://h:3128") == ("http", "h:3128")
    assert m._proxy_identity("http://h") == ("http", "h:80")
    assert m._proxy_identity("https://h") == ("https", "h:443")
    assert m._proxy_identity("socks5://h") == ("socks5", "h:1080")
    assert m._proxy_identity("host:8080") == ("http", "host:8080")
    assert m._proxy_identity("https://[::1]:8443") == ("https", "::1:8443")
    assert m._proxy_identity("") == ("", ""), "空/缺 host 的写法 → 无法取得身份"
    assert m._proxy_identity("http://") == ("", "")
    assert m.mask_proxy("http://u:p@h:1") == "http://h:1"
    assert m.mask_proxy("u:p@h:1") == "h:1"
    assert m.mask_proxy("") == ""


def test_scrub_credentials_redacts_userinfo_and_password():
    m = _load()
    assert (m.scrub_credentials("dial http://user:pass@1.2.3.4:8080 failed")
            == "dial http://1.2.3.4:8080 failed")
    assert (m.scrub_credentials("auth failed for s3cret", proxy="http://user:s3cret@h:1")
            == "auth failed for ***")
    assert m.scrub_credentials("proxyconnect tcp: dial tcp 127.0.0.1:10808: refused") == \
        "proxyconnect tcp: dial tcp 127.0.0.1:10808: refused"
    assert m.scrub_credentials("") == ""
    assert (m.scrub_credentials("dial http://u:p@ss@h:1 failed", proxy="http://u:p@ss@h:1")
            == "dial http://h:1 failed"), "口令里带 @：尾部 userinfo 整个剥掉"
    assert m.scrub_credentials("bad p@ss token", proxy="http://u:p%40ss@h:1") == "bad *** token", \
        "百分号编码口令的解码形态同样抹掉"
    assert m.scrub_credentials("boom", proxy="http://user@h:1") == "boom", "无口令不动文本"
    assert m.mask_proxy("http://u:p@ss@h:1") == "http://h:1"


def test_main_dry_run_masks_proxy_and_rejects_bad_numbers(capsys):
    m = _load()
    rc = m.main(["--dry-run", "--site", "https://example.com/",
                 "--proxy", "http://alice:s3cret@127.0.0.1:10808"])
    out = capsys.readouterr().out
    assert rc == 0
    assert "s3cret" not in out and "alice" not in out
    assert "http://127.0.0.1:10808" in out
    assert m.main(["--gap", "-5"]) == 2
    assert m.main(["--timeout", "0"]) == 2
    assert "参数非法" in capsys.readouterr().err


def test_run_arm_direct_mode_strips_ambient_proxy_env(monkeypatch):
    m = _load()
    captured = {}

    def fake_run(cmd, **kw):
        captured["cmd"] = cmd
        captured["env"] = kw.get("env")
        return subprocess.CompletedProcess(cmd, 0, stdout='{"ok": true, "status": 200}\n', stderr="")

    monkeypatch.setattr(m.subprocess, "run", fake_run)
    monkeypatch.setenv("HTTP_PROXY", "http://127.0.0.1:10808")
    monkeypatch.setenv("https_proxy", "http://127.0.0.1:10808")
    monkeypatch.setenv("ALL_PROXY", "socks5://127.0.0.1:10808")
    monkeypatch.setenv("BP21_PROXY", "http://stale:1")
    arm = m.run_arm(Path("tlsab-fake"), "https://example.com/", "UA", "a=1", "default", "")
    assert arm["ok"] is True
    env = captured["env"]
    assert env is not None
    low = {k.lower() for k in env}
    assert not ({"http_proxy", "https_proxy", "all_proxy", "bp21_proxy"} & low), \
        "直连模式子进程不得继承环境代理（否则求解直连、回放走环境代理）"
    assert any(k.lower() == "path" for k in env), "其它环境变量保留"
    # 有 --proxy：BP21_PROXY 传代理值（不进 argv），其余环境变量原样保留
    m.run_arm(Path("tlsab-fake"), "https://example.com/", "UA", "a=1", "default",
              "http://127.0.0.1:10808")
    assert captured["env"]["BP21_PROXY"] == "http://127.0.0.1:10808"
    assert captured["env"]["HTTP_PROXY"] == "http://127.0.0.1:10808"
    assert "http://127.0.0.1:10808" not in captured["cmd"], "代理值不进 argv"


def test_main_crashed_conclusion_precedes_no_sample_and_scrubs_error(tmp_path, monkeypatch):
    m = _load()
    monkeypatch.setattr(m, "check_egress", lambda *a, **k: (True, "ok"))
    proxy = "http://alice:s3cret@127.0.0.1:10808"

    def boom(_td):
        raise KeyboardInterrupt

    monkeypatch.setattr(m, "build_tlsab", boom)
    out = tmp_path / "ev-ki.json"
    rc = m.main(["--site", "https://example.com/", "--echo-url", "", "--gap", "0",
                 "--out", str(out), "--token-file", str(tmp_path / "none.env"),
                 "--proxy", proxy])
    ev = json.loads(out.read_text(encoding="utf-8"))
    assert rc == 3
    assert ev["status"] == "partial" and ev["paired_samples"] == 0
    assert "运行中断" in ev["conclusion"], "中断先于无样本分支：conclusion 必须点明中断"
    assert "s3cret" not in json.dumps(ev)

    def boom2(_td):
        raise RuntimeError(f"bad proxy {proxy}")

    monkeypatch.setattr(m, "build_tlsab", boom2)
    out2 = tmp_path / "ev-err.json"
    rc2 = m.main(["--site", "https://example.com/", "--echo-url", "", "--gap", "0",
                  "--out", str(out2), "--token-file", str(tmp_path / "none.env"),
                  "--proxy", proxy])
    ev2 = json.loads(out2.read_text(encoding="utf-8"))
    assert rc2 == 3 and ev2["status"] == "partial"
    text = json.dumps(ev2)
    assert "s3cret" not in text and "alice" not in text, "错误文本里的代理凭据必须抹掉"
    assert "127.0.0.1:10808" in text
