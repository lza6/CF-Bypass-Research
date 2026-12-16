"""scripts/check_repo_hygiene.py 的验收测试（v6.0 T-69）。

用例（改前必红精神）：
  · 在 tmp git 仓库里跟踪一个 x.sqlite3 → exit 1 且提示的修复命令正确；
  · 干净 tmp git 仓库 → exit 0；
  · 真仓库自检（当前修后状态）→ exit 0。
"""

from __future__ import annotations

import subprocess
import sys
import json
from pathlib import Path

SCRIPT = Path(__file__).resolve().parents[1] / "scripts" / "check_repo_hygiene.py"


def _git(cwd: Path, *args: str) -> None:
    subprocess.run(["git", *args], cwd=cwd, check=True,
                   capture_output=True)


def _init_repo(tmp_path: Path) -> Path:
    repo = tmp_path / "repo"
    repo.mkdir()
    _git(repo, "init", "-q")
    _git(repo, "config", "user.email", "test@example.com")
    _git(repo, "config", "user.name", "test")
    return repo


def test_hygiene_script_flags_tracked_cache_db(tmp_path):
    """tmp git 仓库跟踪 x.sqlite3 → exit 1，修复命令提示正确。"""
    repo = _init_repo(tmp_path)
    (repo / "x.sqlite3").write_bytes(b"fake db")
    _git(repo, "add", "x.sqlite3")
    _git(repo, "commit", "-qm", "add db")

    r = subprocess.run([sys.executable, str(SCRIPT)], cwd=repo,
                       capture_output=True)
    out = r.stdout.decode("utf-8", errors="replace")
    assert r.returncode == 1, f"应 exit 1，实际 {r.returncode}：{out}"
    assert "x.sqlite3" in out
    assert "git rm --cached" in out, "必须给出可执行的修复命令"
    # 命令提示里应包含被命中的文件本身
    assert "x.sqlite3" in out.split("git rm --cached")[1]


def test_hygiene_script_clean_repo_exits_zero(tmp_path):
    """干净仓库（只有源码文件）→ exit 0。"""
    repo = _init_repo(tmp_path)
    (repo / "ok.py").write_text("print('hi')\n")
    _git(repo, "add", "ok.py")
    _git(repo, "commit", "-qm", "init")

    r = subprocess.run([sys.executable, str(SCRIPT)], cwd=repo,
                       capture_output=True)
    out = r.stdout.decode("utf-8", errors="replace")
    assert r.returncode == 0, out + r.stderr.decode(errors="replace")


def test_hygiene_script_flags_env_and_pycache(tmp_path):
    """.env（任何层级）与 __pycache__/ 都必须命中。"""
    repo = _init_repo(tmp_path)
    sub = repo / "pkg" / "__pycache__"
    sub.mkdir(parents=True)
    (repo / ".env").write_text("CF_SOLVE_TOKEN=x\n")
    (sub / "m.pyc").write_bytes(b"\x00")
    _git(repo, "add", "-f", ".env", "pkg/__pycache__/m.pyc")
    _git(repo, "commit", "-qm", "oops")

    r = subprocess.run([sys.executable, str(SCRIPT)], cwd=repo,
                       capture_output=True)
    out = r.stdout.decode("utf-8", errors="replace")
    assert r.returncode == 1
    assert ".env" in out and "__pycache__" in out


def test_hygiene_script_real_repo_is_clean():
    """真仓库（T-69 修后）→ exit 0。这条失败 = 运行产物又被 git add 了。"""
    r = subprocess.run([sys.executable, str(SCRIPT)],
                       cwd=Path(__file__).resolve().parents[1],
                       capture_output=True)
    out = r.stdout.decode("utf-8", errors="replace")
    assert r.returncode == 0, out + r.stderr.decode(errors="replace")


def test_hygiene_script_flags_evidence_secrets_without_echoing_values(tmp_path):
    repo = _init_repo(tmp_path)
    evidence = repo / "evidence"
    evidence.mkdir()
    secret = "SENSITIVE-CLEARANCE-VALUE-0123456789"
    (evidence / "bad.json").write_text(json.dumps({
        "cf_clearance": secret,
        "cookie_list": [{"name": "cf_clearance", "value": secret, "domain": ".example.com"}],
    }), encoding="utf-8")
    _git(repo, "add", "evidence/bad.json")
    _git(repo, "commit", "-qm", "bad evidence")

    r = subprocess.run([sys.executable, str(SCRIPT)], cwd=repo, capture_output=True)
    out = r.stdout.decode("utf-8", errors="replace")

    assert r.returncode == 1
    assert "evidence/bad.json#/cf_clearance" in out
    assert "/cookie_list/0/value" in out
    assert secret not in out
    assert secret not in r.stderr.decode("utf-8", errors="replace")


def test_hygiene_script_flags_ab_credential_prefix(tmp_path):
    repo = _init_repo(tmp_path)
    evidence = repo / "plans" / "证据"
    evidence.mkdir(parents=True)
    (evidence / "ab-methods-test.json").write_text(
        json.dumps({"results": [{"product": "abcdef123456"}]}), encoding="utf-8"
    )
    _git(repo, "add", "plans/证据/ab-methods-test.json")
    _git(repo, "commit", "-qm", "bad ab evidence")

    r = subprocess.run([sys.executable, str(SCRIPT)], cwd=repo, capture_output=True)
    out = r.stdout.decode("utf-8", errors="replace")

    assert r.returncode == 1
    assert "ab-methods-test.json#/results/0/product" in out
    assert "abcdef123456" not in out


def test_hygiene_script_scans_json_string_values_for_cookie_assignments(tmp_path):
    repo = _init_repo(tmp_path)
    evidence = repo / "evidence"
    evidence.mkdir()
    secret = "COOKIE-HEADER-VALUE-0123456789abcdef"
    (evidence / "headers.json").write_text(json.dumps({
        "detail": f"Set-Cookie: cf_clearance={secret}; Path=/",
    }), encoding="utf-8")
    _git(repo, "add", "evidence/headers.json")
    _git(repo, "commit", "-qm", "cookie in string")

    r = subprocess.run([sys.executable, str(SCRIPT)], cwd=repo, capture_output=True)
    out = r.stdout.decode("utf-8", errors="replace")

    assert r.returncode == 1
    assert "headers.json#/detail/cookie-assignment-1" in out
    assert secret not in out


def test_hygiene_script_flags_any_named_cookie_value(tmp_path):
    repo = _init_repo(tmp_path)
    evidence = repo / "evidence"
    evidence.mkdir()
    secret = "BOT-MANAGEMENT-COOKIE-VALUE-0123456789"
    (evidence / "cookies.json").write_text(json.dumps({
        "cookie_list": [{"name": "__cf_bm", "value": secret, "domain": ".example.com"}],
    }), encoding="utf-8")
    _git(repo, "add", "evidence/cookies.json")
    _git(repo, "commit", "-qm", "non clearance cookie")

    r = subprocess.run([sys.executable, str(SCRIPT)], cwd=repo, capture_output=True)
    out = r.stdout.decode("utf-8", errors="replace")

    assert r.returncode == 1
    assert "cookies.json#/cookie_list/0/value" in out
    assert secret not in out


def test_hygiene_script_flags_unparseable_evidence_json(tmp_path):
    repo = _init_repo(tmp_path)
    evidence = repo / "evidence"
    evidence.mkdir()
    (evidence / "broken.json").write_text('{"path": "D:\\cfsolve"}', encoding="utf-8")
    _git(repo, "add", "evidence/broken.json")
    _git(repo, "commit", "-qm", "broken json")

    r = subprocess.run([sys.executable, str(SCRIPT)], cwd=repo, capture_output=True)
    out = r.stdout.decode("utf-8", errors="replace")

    assert r.returncode == 1
    assert "broken.json#<invalid-json>" in out
    assert "凭据扫描没跑成" in out
    assert "证据凭据未脱敏" not in out


def test_hygiene_script_flags_colon_and_escaped_cookie_shapes(tmp_path):
    repo = _init_repo(tmp_path)
    evidence = repo / "evidence"
    evidence.mkdir()
    secret = "COLON-SHAPED-COOKIE-VALUE-0123456789"
    (evidence / "notes.md").write_text(
        f'- "cf_clearance": "{secret}"\n', encoding="utf-8"
    )
    (evidence / "nested.json").write_text(
        json.dumps({"raw": json.dumps({"cf_clearance": secret})}), encoding="utf-8"
    )
    _git(repo, "add", "evidence/notes.md", "evidence/nested.json")
    _git(repo, "commit", "-qm", "colon shaped cookie evidence")

    r = subprocess.run([sys.executable, str(SCRIPT)], cwd=repo, capture_output=True)
    out = r.stdout.decode("utf-8", errors="replace")

    assert r.returncode == 1
    assert "notes.md#cookie-assignment-1" in out
    assert "nested.json#/raw/cookie-assignment-1" in out
    assert secret not in out
    assert secret not in r.stderr.decode("utf-8", errors="replace")


def test_hygiene_script_ignores_non_cookie_name_value_pairs(tmp_path):
    repo = _init_repo(tmp_path)
    evidence = repo / "evidence"
    evidence.mkdir()
    (evidence / "ua.json").write_text(json.dumps({
        "headers": [{
            "name": "user_agent",
            "value": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
        }],
    }), encoding="utf-8")
    _git(repo, "add", "evidence/ua.json")
    _git(repo, "commit", "-qm", "benign name/value pair")

    r = subprocess.run([sys.executable, str(SCRIPT)], cwd=repo, capture_output=True)
    out = r.stdout.decode("utf-8", errors="replace")

    assert r.returncode == 0, out


def test_hygiene_script_flags_token_prefix_keys_but_not_nav_prefix(tmp_path):
    repo = _init_repo(tmp_path)
    evidence = repo / "evidence"
    evidence.mkdir()
    (evidence / "ab.json").write_text(json.dumps({
        "token_prefix": "real-token-prefix-0123",
        "nav_prefix": "/CF-Bypass-Research/...",
    }), encoding="utf-8")
    _git(repo, "add", "evidence/ab.json")
    _git(repo, "commit", "-qm", "token prefix evidence")

    r = subprocess.run([sys.executable, str(SCRIPT)], cwd=repo, capture_output=True)
    out = r.stdout.decode("utf-8", errors="replace")

    assert r.returncode == 1
    assert "ab.json#/token_prefix (credential prefix hidden)" in out
    assert "nav_prefix" not in out
    assert "real-token-prefix-0123" not in out


def test_hygiene_script_ignores_dummy_token_marker_in_free_text(tmp_path):
    repo = _init_repo(tmp_path)
    evidence = repo / "evidence"
    evidence.mkdir()
    (evidence / "probe.md").write_text(
        "cf_clearance=XXXX.DUMMY.TOKEN.VALUE; Path=/\n", encoding="utf-8"
    )
    _git(repo, "add", "evidence/probe.md")
    _git(repo, "commit", "-qm", "dummy token marker")

    r = subprocess.run([sys.executable, str(SCRIPT)], cwd=repo, capture_output=True)
    out = r.stdout.decode("utf-8", errors="replace")

    assert r.returncode == 0, out
