# 独立代码复审

- generated_at: 2027-01-01T18:22:02
- duration_sec: 359.1
- diff_bytes: 13115
- untracked_included: (none)
- exit_code: 0

---

P0: none
P1: none
P2 | tests/test_flaresolverr_compat.py:515 | The fixture returns a UTF-8 body (`q=中文`) with `Content-Type: text/html` but no charset. | A client that follows the HTTP default (e.g. `requests` `response.text` → ISO-8859-1) decodes the response as mojibake, so the new UTF-8 assertion fails even though the POST body was sent correctly. | Send `Content-Type: text/html; charset=utf-8` from the fixture response.
P2 | tests/test_flaresolverr_compat.py:1304 | The unprotected-target test records only POST body strings and asserts `posts == ["q=1"]`; the path is never checked. | A regression replaying the body to the wrong path (e.g. `/` instead of `/s`) still passes because the default response is identical. | Record `(path, body)` and assert the POST went to `/s`.
P2 | tests/test_flaresolverr_compat.py:1249 | The 301/302/303 assertions only verify the final GET URL/body; they never assert the initial POST to `/moved302` carried `postData`. | A regression dropping the body before the first POST on redirect-triggering URLs would pass this branch; the 307 branch checks the body, but 301/302/303 do not. | Assert the initial POST entry exists with body `"c=3"`/`"e=5"` and expected headers.
P2 | tests/test_flaresolverr_compat.py:1227 | The new POST redirect tests are same-host only; there is no POST cross-host redirect test mirroring the existing GET cookie-drop test. | A POST-specific redirect path that forwards `cf_clearance` to another host would not be caught by the added tests. | Add a two-server 307/302 cross-host POST test asserting the clearance cookie is dropped on the cross-host hop.

VERDICT: PASS
