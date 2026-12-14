// withBasePath 的契约：子路径部署前缀只加一次；协议相对 URL 原样返回。
import assert from 'node:assert/strict';
import test from 'node:test';

process.env.NEXT_PUBLIC_BASE_PATH = '/repo';
const { withBasePath, stripBasePath } = await import('../../lib/paths.ts');

test('relative paths get exactly one prefix', () => {
  assert.equal(withBasePath('/docs/'), '/repo/docs/');
  assert.equal(withBasePath('/'), '/repo/');
});

test('already-prefixed paths are idempotent', () => {
  assert.equal(withBasePath('/repo/docs/'), '/repo/docs/');
  assert.equal(withBasePath('/repo'), '/repo');
});

test('prefix boundary: /repository must not be treated as /repo', () => {
  assert.equal(withBasePath('/repository'), '/repo/repository');
});

test('absolute and scheme-relative URLs are left alone', () => {
  assert.equal(withBasePath('https://x.test/a'), 'https://x.test/a');
  assert.equal(withBasePath('//cdn.test/a'), '//cdn.test/a');
});

test('stripBasePath removes exactly one prefix segment', () => {
  assert.equal(stripBasePath('/repo/docs/'), '/docs/');
  assert.equal(stripBasePath('/repo'), '/');
  assert.equal(stripBasePath('/docs/'), '/docs/');
});

test('stripBasePath keeps the segment boundary: /repository is not /repo', () => {
  assert.equal(stripBasePath('/repository'), '/repository');
  assert.equal(stripBasePath('/reports/'), '/reports/');
});
