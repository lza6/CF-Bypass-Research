"""Evidence writers must persist metadata without credential values."""

from __future__ import annotations

import importlib.util
import json
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]


def _load(name: str, relative: str):
    spec = importlib.util.spec_from_file_location(name, ROOT / relative)
    module = importlib.util.module_from_spec(spec)
    assert spec.loader is not None
    spec.loader.exec_module(module)
    return module


def test_r1_result_redacts_every_clearance_copy_and_keeps_metadata():
    module = _load("r1_stealth_ab_for_test", "scripts/r1_stealth_ab.py")
    secret = "cf_clearance-secret-value-that-must-not-leak"
    raw = {
        "ok": True,
        "cf_clearance": secret,
        "cookies": {"cf_clearance": secret, "__cf_bm": "another-cookie-secret"},
        "cookie_list": [{"name": "cf_clearance", "value": secret, "domain": ".example.com"}],
        "error": f"echo cf_clearance={secret}",
    }

    clean = module.sanitize_solver_result(raw)
    rendered = json.dumps(clean)

    assert secret not in rendered
    assert "another-cookie-secret" not in rendered
    assert clean["cf_clearance"] == "[REDACTED]"
    assert clean["cf_clearance_len"] == len(secret)
    assert clean["cookie_list"][0]["value"] == "[REDACTED]"
    assert clean["cookie_list"][0]["value_len"] == len(secret)
    assert clean["cookie_list"][0]["domain"] == ".example.com"
    assert clean["cookies"]["__cf_bm"] == "[REDACTED]"


def test_ab_product_metadata_never_contains_a_prefix():
    module = _load("ab_test_for_test", "scripts/ab_test.py")
    secret = "abcdef0123456789abcdef"

    metadata = module.product_metadata(secret)
    rendered = json.dumps(metadata)

    assert metadata == {"product_present": True, "product_len": len(secret)}
    assert secret[:12] not in rendered


def test_turnstile_probe_payload_has_no_token_prefix():
    module = _load("turnstile_click_probe_for_test", "scripts/turnstile_click_probe.py")
    secret = "official-test-token-value-0123456789"

    payload = module.build_payload(
        sitekey="3x00000000000000000000FF",
        headed=True,
        result={"token": secret, "token_field": "cf-turnstile-response"},
        elapsed=12.34,
    )
    rendered = json.dumps(payload)

    assert secret not in rendered
    assert "token_prefix" not in payload
    assert payload["token_present"] is True
    assert payload["token_len"] == len(secret)
    assert payload["browser_factory"] == "production_default"


def test_r1_sanitize_twice_preserves_credential_lengths():
    module = _load("r1_stealth_ab_for_test_twice", "scripts/r1_stealth_ab.py")
    secret = "cf_clearance-secret-value-that-must-not-leak"
    token = "turnstile-token-value-0123456789abcdef"
    raw = {
        "ok": True,
        "cf_clearance": secret,
        "token": token,
        "cookie_list": [{"name": "__cf_bm", "value": secret}],
    }

    once = module.sanitize_solver_result(raw)
    twice = module.sanitize_solver_result(once)

    assert twice["cf_clearance_len"] == len(secret)
    assert twice["token_len"] == len(token)
    assert twice["cookie_list"][0]["value_len"] == len(secret)
    assert secret not in json.dumps(twice)
    assert token not in json.dumps(twice)


def test_r1_redact_text_covers_token_and_cookie_variants():
    module = _load("r1_stealth_ab_for_test_redact", "scripts/r1_stealth_ab.py")
    token, bm, clearance = (
        "tokenvalue0123456789abcdef",
        "bmtoken0123456789abcdef",
        "clearance0123456789abcdef",
    )
    samples = [
        f"token={token}",
        f'"token": "{token}"',
        f'\\"token\\":\\"{token}\\"',
        f"__cf_bm={bm}",
        f'"__cf_bm": "{bm}"',
        f"cf_clearance={clearance}",
        f"cf_clearance {clearance}",
        f"invalid __cf_bm {bm}",
        f"Bearer {token}",
    ]
    for sample in samples:
        out = module._redact_text(sample)
        for value in (token, bm, clearance):
            assert value not in out, sample

    for benign in ("token_count=3", "cf_clearance cookie missing", "tokenizer error"):
        assert module._redact_text(benign) == benign


def test_r1_sanitize_redacts_cf_bm_key_and_keeps_its_length():
    module = _load("r1_stealth_ab_for_test_bm", "scripts/r1_stealth_ab.py")
    bm = "bmtoken0123456789abcdef"
    out = module.sanitize_solver_result({"ok": True, "__cf_bm": bm})
    assert out["__cf_bm"] == "[REDACTED]"
    assert out["__cf_bm_len"] == len(bm)


def test_r1_sanitize_recurses_into_message_nested_dicts_and_cookie_rows():
    module = _load("r1_stealth_ab_for_test_nested", "scripts/r1_stealth_ab.py")
    secret = "cf_clearance-secret-value-that-must-not-leak"
    bm = "bmtoken0123456789abcdef"
    raw = {
        "ok": False,
        "message": f"cf_clearance={secret} rejected",
        "result": {"token": secret, "inner": {"cf_clearance": secret}},
        "cookies": [{"name": "__cf_bm", "value": bm}],
    }

    clean = module.sanitize_solver_result(raw)
    rendered = json.dumps(clean)

    assert secret not in rendered
    assert bm not in rendered
    assert clean["result"]["token"] == "[REDACTED]"
    assert clean["result"]["token_len"] == len(secret)
    assert clean["result"]["inner"]["cf_clearance"] == "[REDACTED]"
    assert clean["cookies"][0]["value"] == "[REDACTED]"
    assert clean["cookies"][0]["value_len"] == len(bm)
