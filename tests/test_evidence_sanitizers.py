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
