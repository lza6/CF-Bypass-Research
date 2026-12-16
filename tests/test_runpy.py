# T-80: run.py 与 run.ps1 双入口一致性 + verify fail-fast 语义
"""锁定两套入口不漂移：run.ps1 的命令集合必须与 run.py 的 COMMANDS 集合相等；
verify 的步骤执行器必须在第一个非零退出码处停止且返回该退出码。"""
import argparse
import importlib.util
import io
import json
import re
import sys
from pathlib import Path
from urllib.error import HTTPError, URLError

ROOT = Path(__file__).resolve().parents[1]


def _load_runpy():
    spec = importlib.util.spec_from_file_location("run_entry", ROOT / "run.py")
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def test_runpy_stop_matches_port_exactly(monkeypatch):
    """`stop 8878` 不许命中 `:88780`（子串匹配会误杀另一个服务）。"""
    run = _load_runpy()
    netstat_out = (
        "  TCP    0.0.0.0:88780    0.0.0.0:0    LISTENING    1111\n"
        "  TCP    127.0.0.1:8878   0.0.0.0:0    LISTENING    2222\n"
    )

    class _R:
        stdout = netstat_out

    monkeypatch.setattr(run.subprocess, "run", lambda *a, **k: _R())
    killed = []
    monkeypatch.setattr(run.subprocess, "call", lambda cmd: killed.append(cmd) or 0)
    monkeypatch.setattr(run, "read_env_token", lambda: "")
    class _FakeReq:
        def add_header(self, *a, **k):
            pass

    class _FakeUrlreq:
        @staticmethod
        def Request(*a, **k):
            return _FakeReq()

        @staticmethod
        def urlopen(*a, **k):
            raise OSError("no server")

    monkeypatch.setattr(run, "urlreq", _FakeUrlreq)
    monkeypatch.setattr(run.time, "sleep", lambda s: None)
    rc = run.cmd_stop(argparse.Namespace(port=8878))
    assert rc == 0
    assert killed, "应当终止监听 8878 的进程"
    assert all("2222" in " ".join(map(str, c)) for c in killed), f"误杀了别的 PID: {killed}"


def test_runpy_targets_match_runps1():
    """解析 run.ps1 的 ValidateSet（转发契约）与 run.py 的 COMMANDS 键，集合相等。"""
    ps1_text = (ROOT / "run.ps1").read_text(encoding="utf-8-sig")
    m = re.search(r"\[ValidateSet\((.*?)\)\]", ps1_text)
    assert m, "run.ps1 中找不到 [ValidateSet('...')] 命令清单"
    ps1_cmds = set(re.findall(r"'(\w+)'", m.group(1)))

    src = (ROOT / "run.py").read_text(encoding="utf-8")
    m2 = re.search(r"^COMMANDS\s*=\s*\{(.*?)^\}", src, re.M | re.S)
    assert m2, "run.py 中找不到 COMMANDS 字典"
    runpy_cmds = set(re.findall(r"'(\w+)'\s*:", m2.group(1)))

    assert ps1_cmds == runpy_cmds, (
        f"两套入口漂移！仅 run.ps1 有: {sorted(ps1_cmds - runpy_cmds)}；"
        f"仅 run.py 有: {sorted(runpy_cmds - ps1_cmds)}"
    )


def test_runpy_verify_fails_fast_on_first_failure():
    """假目标返回非 0 → 后续步骤不执行，退出码等于第一个失败步骤的退出码。"""
    mod = _load_runpy()
    executed = []

    def make(name, rc):
        def fn():
            executed.append(name)
            return rc
        return fn

    steps = [
        ("step-a-ok", make("step-a-ok", 0)),
        ("step-b-fail", make("step-b-fail", 3)),
        ("step-c-never", make("step-c-never", 0)),
    ]
    rc = mod.run_steps(steps)
    assert executed == ["step-a-ok", "step-b-fail"], f"fail-fast 失效，实际执行: {executed}"
    assert rc == 3, f"退出码应为第一个失败步骤的 3，实际 {rc}"


def test_command_echo_redacts_proxy_password(capsys):
    """回显的那行命令不许带出口口令（它常被重定向进文件/CI 日志/贴进 issue）。"""
    run = _load_runpy()
    run.run(["--proxy", "http://usr:S3CRET@127.0.0.1:47530", "--port", "8878"])
    out = capsys.readouterr().out
    assert "S3CRET" not in out, out
    assert "http://usr:***@127.0.0.1:47530" in out
    assert "--port 8878" in out          # 其余部分照常可读，不是整行吞掉


def test_command_echo_keeps_passwordless_url_intact():
    """没有口令的地址不能被误伤成 `h:***@`。"""
    run = _load_runpy()
    assert run._redact(["--proxy", "http://h:8080"]) == "--proxy http://h:8080"
    assert run._redact(["--proxy", "socks5://u:p@h:1"]) == "--proxy socks5://u:***@h:1"


# ── v6.4.3：smoke 必须能在默认鉴权下跑通，且 SSRF 断言不能是假阳性 ──


class _SmokeResp:
    def __init__(self, body):
        self._body = json.dumps(body).encode("utf-8")

    def read(self):
        return self._body

    def __enter__(self):
        return self

    def __exit__(self, *exc):
        return False


class _SmokeProc:
    def kill(self):
        pass


def _patch_smoke(monkeypatch, mod, smoke_get, token="tok"):
    class _Subprocess:
        @staticmethod
        def Popen(*a, **k):
            return _SmokeProc()

    class _Urlreq:
        @staticmethod
        def urlopen(*a, **k):
            return _SmokeResp({"state": "ready", "browser": "camoufox",
                               "cache_backend": "memory"})

    monkeypatch.setattr(mod, "subprocess", _Subprocess)
    monkeypatch.setattr(mod, "read_env_token", lambda: token)
    monkeypatch.setattr(mod, "urlreq", _Urlreq)
    monkeypatch.setattr(mod, "_smoke_get", smoke_get)
    return mod.cmd_smoke(argparse.Namespace(port=8899, no_auth=False))


def test_smoke_sends_bearer_by_default_and_passes_on_400(monkeypatch):
    """默认配置（不传 --no-auth）必须从 .env 读 token；SSRF 必须 400+invalid-request 才算过。"""
    mod = _load_runpy()
    calls = []

    def fake_get(url, token="", timeout=20):
        calls.append((url, token))
        if "example.com" in url:
            return 200, {"protected": False, "recommendation": {"route": "direct"}}
        raise HTTPError(url, 400, "invalid-request", {},
                        io.BytesIO(b'{"error_code":"invalid-request"}'))

    assert _patch_smoke(monkeypatch, mod, fake_get) == 0
    assert calls and calls[0][1] == "tok", calls
    assert calls[-1][1] == "tok", "SSRF 检查也必须带 Bearer"


def test_smoke_fails_when_ssrf_check_is_401(monkeypatch):
    """401/连接失败不是“守卫生效”：必须判红，而不是打印 OK。"""
    mod = _load_runpy()

    def fake_get(url, token="", timeout=20):
        if "example.com" in url:
            return 200, {"protected": False, "recommendation": {"route": "direct"}}
        raise HTTPError(url, 401, "unauthorized", {}, io.BytesIO(b'{"error_code":"unauthorized"}'))

    assert _patch_smoke(monkeypatch, mod, fake_get) == 1


def test_smoke_fails_when_ssrf_400_has_no_error_code(monkeypatch):
    mod = _load_runpy()

    def fake_get(url, token="", timeout=20):
        if "example.com" in url:
            return 200, {"protected": False, "recommendation": {"route": "direct"}}
        raise HTTPError(url, 400, "bad", {}, io.BytesIO(b"{}"))

    assert _patch_smoke(monkeypatch, mod, fake_get) == 1


def test_smoke_fails_on_connection_error(monkeypatch):
    mod = _load_runpy()

    def fake_get(url, token="", timeout=20):
        if "example.com" in url:
            return 200, {"protected": False, "recommendation": {"route": "direct"}}
        raise URLError("connection refused")

    assert _patch_smoke(monkeypatch, mod, fake_get) == 1


def test_site_ci_triggers_on_facts_file():
    """站点 content 测试读 docs/facts.json；只改事实源的发布也必须触发 site-ci。"""
    text = (ROOT / ".github" / "workflows" / "site-ci.yml").read_text(encoding="utf-8")
    assert "docs/facts.json" in text, "site-ci 的 paths 漏了 docs/facts.json（v6.4.1→v6.4.2 已因此红过）"


def test_runpy_mcp_stdout_is_protocol_only():
    """`run.py mcp` 的 stdout 是 MCP 协议通道，不能混 `+ 命令` 之类的提示。"""
    import subprocess as sp
    r = sp.run([sys.executable, str(ROOT / "run.py"), "mcp"], cwd=str(ROOT),
               input="", capture_output=True, text=True, timeout=30)
    assert r.returncode == 0, r.stderr
    assert r.stdout == "", f"MCP stdout 被污染: {r.stdout!r}"


def test_runpy_node_script_paths_are_not_split():
    """回归：`verify` 曾调用 ['node','scripts','check-coverage.mjs']，node 把目录当模块，
    主验证链路第一步就 exit 1。所有 node 调用的脚本路径必须是单个 token。"""
    import ast

    source = (ROOT / "run.py").read_text(encoding="utf-8")
    tree = ast.parse(source)
    bad = []
    for node in ast.walk(tree):
        if not isinstance(node, ast.Call) or not node.args:
            continue
        first = node.args[0]
        if not isinstance(first, ast.List):
            continue
        vals = [elt.value if isinstance(elt, ast.Constant) and isinstance(elt.value, str)
                else None for elt in first.elts]
        if vals[:2] == ["node", "scripts"]:
            bad.append(vals)
    assert not bad, (
        "run.py 把 node 脚本路径拆成了 ['node','scripts','x.mjs'] —— node 会把目录当模块"
        f"（Cannot find module .../scripts）；必须写成 ['node','scripts/x.mjs']：{bad}"
    )


def test_accept_skip_review_writes_marker_and_uses_it(tmp_path, monkeypatch):
    """accept --skip-review 必须写 SKIPPED 标记并把汇总指向它，不得复用旧 PASS。"""
    mod = _load_runpy()
    written = []
    monkeypatch.setattr(Path, "write_text", lambda self, text, **k: written.append(self))
    seen = []

    def fake_run(cmd, **kw):
        seen.append(cmd)
        return 0

    monkeypatch.setattr(mod, "run", fake_run)
    rc = mod.cmd_accept(argparse.Namespace(
        port=8878, skip_review=True, skip_browser=False, skip_smoke=True, fast=False))
    assert rc == 0
    names = [" ".join(str(x) for x in c) for c in seen]
    assert any("code-review-SKIPPED.md" in n for n in names), names
    assert not any("evidence/code-review.md --out" in n and "SKIPPED" not in n
                   for n in names), names


def test_accept_skip_browser_conflicts_with_ui_track(monkeypatch, capsys):
    """UI 验收必须真浏览器；--skip-browser 要显式拒绝而不是让 UI 轨道悄悄失败。

    只跑 verify 之前的编排逻辑：把每个步骤替身掉，直接断言 ui() 的冲突分支。
    write_text 必须拦掉：skip 分支会写真实 evidence/ 的 SKIPPED 标记，
    本测试只验证编排，写盘会污染仓库验收证据（2026-12-13 实证：每次全量
    pytest 都重写两个 SKIPPED 标记）。
    """
    mod = _load_runpy()
    monkeypatch.setattr(Path, "write_text", lambda self, text, **k: None)
    calls = []
    monkeypatch.setattr(mod, "cmd_verify", lambda a: calls.append("verify") or 0)
    monkeypatch.setattr(mod, "cmd_realcalls", lambda a: calls.append("realcalls") or 0)
    monkeypatch.setattr(mod, "cmd_report", lambda a: calls.append("report") or 0)
    monkeypatch.setattr(mod, "cmd_review", lambda a: calls.append("review") or 0)
    monkeypatch.setattr(mod, "cmd_e2e", lambda a: calls.append("e2e") or 0)
    monkeypatch.setattr(mod, "run", lambda cmd, **kw: calls.append("run") or 0)
    rc = mod.cmd_accept(argparse.Namespace(
        port=8878, skip_review=True, skip_browser=True, skip_smoke=True, fast=True))
    assert rc == 0, (rc, calls)   # 冲突写成 SKIP 标记并继续其余轨道，不算失败
    out = capsys.readouterr().out
    assert "冲突" in out and "partial" in out, out
    assert "e2e" in calls and "realcalls" in calls, calls


def test_review_verdict_uses_last_match(tmp_path, monkeypatch):
    """复审输出里复述格式示例时，聚合只认行首 VERDICT 并取最后一个（驱动生产 cmd_review）。"""
    mod = _load_runpy()

    def fake_run(cmd, **kwargs):
        if cmd[:2] == [sys.executable, str(ROOT / "scripts" / "review_diff.py")]:
            args = cmd[2:]
            out = Path(args[args.index("--out") + 1])
            if "site/app" in args:
                # 行首 FAIL 后又有行首 PASS：取最后一个；正文里引用的 "示例 VERDICT: FAIL" 不算
                out.write_text(
                    "正文引用示例：VERDICT: FAIL（不在行首）\n"
                    "VERDICT: FAIL\n\nVERDICT: PASS\n", encoding="utf-8")
            else:
                # 只有正文引用、没有行首 VERDICT → UNKNOWN，不能被当成某条结论
                out.write_text("讨论旧结论时引用 VERDICT: PASS 字样\n", encoding="utf-8")
            return 0
        raise AssertionError(f"unexpected subprocess: {cmd[:3]}")

    monkeypatch.setattr(mod, "run", fake_run)
    monkeypatch.setattr(mod, "_review_uncovered", lambda base, paths: [])
    out = tmp_path / "aggregate.md"
    rc = mod.cmd_review(argparse.Namespace(out=str(out)))
    text = out.read_text(encoding="utf-8")
    assert rc == 1, "存在 UNKNOWN 领域时汇总不得判 PASS"
    assert "| site-app | PASS |" in text, "必须取最后一个行首 VERDICT，而不是正文引用或前一个 FAIL"
    assert "| service | UNKNOWN |" in text


def test_review_skip_domains_do_not_gate(tmp_path, monkeypatch):
    """EMPTY-DIFF 领域记 SKIP 不进判定；有实 diff 的领域决定整体 PASS/FAIL（驱动生产 cmd_review）。

    幻觉背景（2026-11-18 实测）：空 diff 喂 claude -p 会稳定编造不存在的文件
    （backend/app、apps/edge 等）并给 FAIL。所以 review_diff.py 对空 diff 短路
    落 EMPTY-DIFF 报告，聚合只统计有实 diff 的领域。
    """
    mod = _load_runpy()

    def fake_run(cmd, **kwargs):
        if cmd[:2] == [sys.executable, str(ROOT / "scripts" / "review_diff.py")]:
            args = cmd[2:]
            out = Path(args[args.index("--out") + 1])
            if "site/app" in args:
                out.write_text("VERDICT: PASS\n", encoding="utf-8")
            else:
                out.write_text(
                    "# 独立代码复审\n\n- diff_bytes: 0\n\n---\n\n"
                    "EMPTY-DIFF: 本领域没有待审代码。汇总按 SKIP 处理，不计入 PASS/FAIL。\n",
                    encoding="utf-8")
            return 0
        raise AssertionError(f"unexpected subprocess: {cmd[:3]}")

    monkeypatch.setattr(mod, "run", fake_run)
    monkeypatch.setattr(mod, "_review_uncovered", lambda base, paths: [])
    out = tmp_path / "aggregate.md"
    rc = mod.cmd_review(argparse.Namespace(out=str(out)))
    text = out.read_text(encoding="utf-8")
    assert rc == 0, "唯一实 diff 领域 PASS 时聚合为 PASS，SKIP 领域不参与判定"
    assert "VERDICT: PASS" in text
    assert text.count("| SKIP |") == 11, text
    assert text.count("| PASS |") == 1, text


def test_review_diff_empty_diff_short_circuits(tmp_path, monkeypatch):
    """review_diff.py 遇空 diff 不调用 claude，直接落 EMPTY-DIFF 报告（exit 0）。"""
    import importlib.util
    spec = importlib.util.spec_from_file_location(
        "review_diff_mod", ROOT / "scripts" / "review_diff.py")
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    claude_calls = []
    real_run = mod.subprocess.run

    def _spy(*a, **k):
        # claude -p 走 subprocess.run(argv=[claude,...])；git 走 check_output。
        if a and a[0] and a[0][0] == "claude":
            claude_calls.append(a[0])
            raise AssertionError("空 diff 不应调用 claude")
        return real_run(*a, **k)

    monkeypatch.setattr(mod.subprocess, "run", _spy)
    monkeypatch.setattr("sys.argv", ["review_diff.py", "--paths", "solver/detect.py",
                                     "--out", str(tmp_path / "empty-domain.md")])
    out = tmp_path / "empty-domain.md"
    rc = mod.main()
    assert rc == 0
    assert not claude_calls, "空 diff 不应调用 claude"
    text = out.read_text(encoding="utf-8")
    assert "EMPTY-DIFF:" in text


def test_cmd_review_all_domains_empty_diff_aggregates_not_reviewed(tmp_path, monkeypatch):
    """全部领域空 diff：聚合输出必须含 VERDICT: NOT-REVIEWED，退出码 1（不冒充 PASS）。"""
    mod = _load_runpy()

    # 拦截 review_diff.py 子进程：不管领域给什么都落 EMPTY-DIFF 报告，exit 0。
    def fake_run(cmd, **kwargs):
        if cmd[:2] == [sys.executable, str(ROOT / "scripts" / "review_diff.py")]:
            args = cmd[2:]
            out = args[args.index("--out") + 1]
            Path(out).write_text(
                "# 独立代码复审\n\n- diff_bytes: 0\n\n---\n\n"
                "EMPTY-DIFF: 本领域没有待审代码。汇总按 SKIP 处理，不计入 PASS/FAIL。\n",
                encoding="utf-8")
            return 0
        raise AssertionError(f"unexpected subprocess: {cmd[:3]}")

    monkeypatch.setattr(mod, "run", fake_run)
    # 未归属检查读真实工作树；本用例只验「全空 diff → NOT-REVIEWED」聚合。
    monkeypatch.setattr(mod, "_review_uncovered", lambda base, paths: [])
    out = tmp_path / "aggregate.md"
    rc = mod.cmd_review(argparse.Namespace(out=str(out)))
    text = out.read_text(encoding="utf-8")
    assert "VERDICT: NOT-REVIEWED" in text
    assert rc == 1, "全 SKIP 聚合不是 PASS，退出码必须非 0"
    # 每个领域都记 SKIP 行
    assert text.count("| SKIP |") == 12  # cmd_review 的 areas 共 12 个领域（runtime 拆分后）


# ── 单域复审失败不得吞掉其余领域（2026-12-14）────
# 踩过的坑：site-app 域 1800s 超时，旧实现 `if rc: return rc` 直接退出，
# 后面 5 个领域一轮没跑；且上一轮残留的 PASS 报告还可能被当成本轮结论。
def test_cmd_review_failed_domain_keeps_going_and_fails_aggregate(tmp_path, monkeypatch):
    mod = _load_runpy()
    calls = []

    def fake_run(cmd, **kwargs):
        if cmd[:2] == [sys.executable, str(ROOT / "scripts" / "review_diff.py")]:
            args = cmd[2:]
            out = Path(args[args.index("--out") + 1])
            first_path = args[args.index("--paths") + 1]
            calls.append(first_path)
            if first_path == "site/app":
                return 1  # 模拟超时：进程非 0 退出，且不写报告
            out.write_text("P0: none\nP1: none\n\nVERDICT: PASS\n", encoding="utf-8")
            return 0
        raise AssertionError(f"unexpected subprocess: {cmd[:3]}")

    monkeypatch.setattr(mod, "run", fake_run)
    monkeypatch.setattr(mod, "_review_uncovered", lambda base, paths: [])
    out = tmp_path / "aggregate.md"
    stale = tmp_path / "aggregate-site-app.md"
    stale.write_text("VERDICT: PASS\n", encoding="utf-8")

    rc = mod.cmd_review(argparse.Namespace(out=str(out)))
    text = out.read_text(encoding="utf-8")

    assert rc == 1, "有领域复审失败时汇总不得判 PASS"
    assert "VERDICT: FAIL" in text
    assert "| site-app | FAIL |" in text, "进程非 0 的领域必须记 FAIL，不能沿用旧 PASS"
    assert "site-app" in text.split("失败领域")[1], "汇总要写清哪个领域失败"
    assert not stale.exists(), "上一轮残留报告必须先删除"
    assert len(calls) == 12, "失败领域之后的领域照跑（12 个领域全覆盖）"
    assert calls[-1] == "tests/test_backends.py", "最后一个领域（tests-b）也要跑到"


# 2026-12-14 复审 P1：子进程非 0 退出但已写出 PASS 报告时，汇总不得洗白成 PASS。
def test_cmd_review_nonzero_domain_overrides_written_pass(tmp_path, monkeypatch):
    mod = _load_runpy()

    def fake_run(cmd, **kwargs):
        if cmd[:2] == [sys.executable, str(ROOT / "scripts" / "review_diff.py")]:
            args = cmd[2:]
            out = Path(args[args.index("--out") + 1])
            if "run.py" in args:
                # 进程非 0 却写出了完整的 VERDICT: PASS：必须记 FAIL
                out.write_text("P0: none\nP1: none\n\nVERDICT: PASS\n", encoding="utf-8")
                return 1
            if "site/app" in args:
                # 进程非 0 且只留下 EMPTY-DIFF 标记：必须记 FAIL，不能被当成 SKIP 剔除
                out.write_text("EMPTY-DIFF: 本领域没有待审代码。\n", encoding="utf-8")
                return 1
            out.write_text("P0: none\nP1: none\n\nVERDICT: PASS\n", encoding="utf-8")
            return 0
        raise AssertionError(f"unexpected subprocess: {cmd[:3]}")

    monkeypatch.setattr(mod, "run", fake_run)
    monkeypatch.setattr(mod, "_review_uncovered", lambda base, paths: [])
    out = tmp_path / "aggregate.md"
    rc = mod.cmd_review(argparse.Namespace(out=str(out)))
    text = out.read_text(encoding="utf-8")

    assert rc == 1, "有领域进程非 0 时汇总不得 PASS（哪怕它写出了 VERDICT: PASS）"
    assert "| runtime-go | FAIL |" in text
    assert "| site-app | FAIL |" in text
    assert "VERDICT: FAIL" in text


def test_review_uncovered_parses_porcelain_z_and_expands_untracked(monkeypatch):
    mod = _load_runpy()
    status = (
        b"?? solver/newpkg/mod.py\0"
        b"?? scripts/\xe4\xb8\xad\xe6\x96\x87.py\0"
        b" M solver/service.py\0"
        b" M docs/readme.md\0"
        b"R  solver/new.py\0solver/old.py\0"
    )

    def fake_check_output(cmd, cwd=None):
        assert "-z" in cmd and "--untracked-files=all" in cmd, cmd
        return status

    monkeypatch.setattr(mod.subprocess, "check_output", fake_check_output)
    uncovered = mod._review_uncovered("", ["solver/service.py"])

    assert "solver/newpkg/mod.py" in uncovered
    assert "scripts/中文.py" in uncovered
    assert "solver/new.py" in uncovered
    assert "solver/old.py" not in uncovered, "重命名条目里的原路径不占独立一项"
    assert "solver/service.py" not in uncovered, "已归属领域的路径不算未覆盖"
    assert "docs/readme.md" not in uncovered


# ── 复审基准透传（D-06，2026-12-13）────
# 退役习惯：提交后工作树为空，`run.py review` 只能得到 NOT-REVIEWED；
# 发版/复盘必须能审 tag..HEAD 的已提交 diff。
def test_review_base_flag_exists_on_review_and_accept():
    mod = _load_runpy()
    parser = mod.build_parser()
    assert parser.parse_args(["review", "--review-base", "v6.7.3"]).review_base == "v6.7.3"
    assert parser.parse_args(["accept", "--review-base", "v6.7.3"]).review_base == "v6.7.3"
    assert parser.parse_args(["review"]).review_base == ""


def test_cmd_review_forwards_base_and_aggregates(monkeypatch, tmp_path):
    mod = _load_runpy()
    seen = []

    def fake_run(cmd):
        seen.append(list(cmd))
        out = Path(cmd[cmd.index("--out") + 1])
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text("VERDICT: PASS\n", encoding="utf-8")
        return 0

    monkeypatch.setattr(mod, "run", fake_run)
    # CI 浅克隆没有 tag；这里测"透传+聚合"，ref 验明由 review_base_ok 自己的用例覆盖
    monkeypatch.setattr(mod, "review_base_ok", lambda ref: True)
    # 本用例只验「透传 + 聚合」；未归属路径判定由其它用例/真实运行覆盖。
    monkeypatch.setattr(mod, "_review_uncovered", lambda base, paths: [])
    out = tmp_path / "code-review.md"
    rc = mod.cmd_review(argparse.Namespace(out=str(out), review_base="v6.7.3"))
    assert rc == 0
    assert seen, "至少应发起一次领域复审"
    assert all("--base" in c and c[c.index("--base") + 1] == "v6.7.3" for c in seen)
    assert "VERDICT: PASS" in out.read_text(encoding="utf-8")


# 2026-12-14 复审 P1：未归属检查在写 VERDICT 行之后覆盖 overall，导致报告写 PASS、
# 进程退 1。证据文件与退出码必须同源。
def test_cmd_review_uncovered_code_fails_and_report_matches_exit(tmp_path, monkeypatch):
    mod = _load_runpy()

    def fake_run(cmd):
        out = Path(cmd[cmd.index("--out") + 1])
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text("VERDICT: PASS\n", encoding="utf-8")
        return 0

    monkeypatch.setattr(mod, "run", fake_run)
    monkeypatch.setattr(mod, "review_base_ok", lambda ref: True)
    monkeypatch.setattr(mod, "_review_uncovered", lambda base, paths: ["solver/orphan.py"])
    out = tmp_path / "code-review.md"
    rc = mod.cmd_review(argparse.Namespace(out=str(out), review_base="v6.8.1"))
    text = out.read_text(encoding="utf-8")
    assert rc == 1, "存在未归属代码时必须判失败"
    assert "VERDICT: FAIL" in text, "报告里的结论必须和退出码一致"
    assert "VERDICT: PASS" not in text
    assert "solver/orphan.py" in text


def test_cmd_review_rejects_unparseable_base(tmp_path):
    mod = _load_runpy()
    out = tmp_path / "r.md"
    assert mod.cmd_review(argparse.Namespace(out=str(out), review_base="-oops")) == 1
    assert mod.cmd_review(argparse.Namespace(out=str(out), review_base="no-such-ref-xyz")) == 1
    assert not out.exists(), "坏 ref 不得产出复审报告"


def test_cmd_accept_forwards_review_base(monkeypatch, tmp_path):
    mod = _load_runpy()
    captured = {}

    monkeypatch.setattr(mod, "cmd_verify", lambda a: 0)
    monkeypatch.setattr(mod, "cmd_realcalls", lambda a: 0)
    monkeypatch.setattr(mod, "cmd_e2e", lambda a: 0)
    monkeypatch.setattr(mod, "cmd_report", lambda a: 0)
    monkeypatch.setattr(mod, "run", lambda cmd: 0)

    def fake_review(ns):
        captured["ns"] = ns
        return 0

    monkeypatch.setattr(mod, "cmd_review", fake_review)
    args = argparse.Namespace(
        port=0, no_auth=False, skip_browser=False, skip_smoke=False, fast=False,
        skip_research_doctor=True, skip_review=False, review_base="HEAD",
        out="", json_out="",
    )
    assert mod.cmd_accept(args) == 0
    assert captured["ns"].review_base == "HEAD", "accept 必须把 --review-base 传给复审轨"


def test_review_base_ok_handles_git_failures(monkeypatch):
    mod = _load_runpy()

    def boom(*a, **k):
        raise OSError("git not found")

    monkeypatch.setattr(mod.subprocess, "run", boom)
    assert mod.review_base_ok("v6.7.3") is False
    assert mod.review_base_ok("-bad") is False
