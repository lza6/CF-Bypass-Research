// check-env 的路径规则必须可执行地钉住：
// NEXT_PUBLIC_SITE_URL 允许带前缀，但必须与 SITE_BASE_PATH 一致（GitHub Pages）。
import assert from 'node:assert/strict';
import test from 'node:test';
import { resolveSiteUrl } from '../../scripts/check-env.mjs';

test('origin-only URL is accepted', () => {
  const r = resolveSiteUrl({ NEXT_PUBLIC_SITE_URL: 'https://example.dev' });
  assert.equal(r.placeholder, false);
});

test('matching path prefix and SITE_BASE_PATH are accepted', () => {
  const r = resolveSiteUrl({
    NEXT_PUBLIC_SITE_URL: 'https://example.dev/repo',
    SITE_BASE_PATH: '/repo',
  });
  assert.equal(r.placeholder, false);
});

test('mismatch between URL path and SITE_BASE_PATH is rejected', () => {
  assert.throws(
    () => resolveSiteUrl({
      NEXT_PUBLIC_SITE_URL: 'https://example.dev/repo',
      SITE_BASE_PATH: '/other',
    }),
    /disagrees with the path/,
  );
});

test('path URL with empty SITE_BASE_PATH is rejected', () => {
  assert.throws(
    () => resolveSiteUrl({
      NEXT_PUBLIC_SITE_URL: 'https://example.dev/repo',
    }),
    /SITE_BASE_PATH is empty/,
  );
});
