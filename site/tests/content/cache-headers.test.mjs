import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { tmpdir } from 'node:os';

const scripts = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'scripts');

function run(script, cwd) {
  return spawnSync(process.execPath, [join(scripts, script)], {
    cwd,
    encoding: 'utf8',
  });
}

test('gen-csp detaches inherited Cache-Control for hashed static assets', () => {
  const dir = mkdtempSync(join(tmpdir(), 'site-cache-headers-'));
  try {
    mkdirSync(join(dir, 'out'));
    writeFileSync(
      join(dir, 'out', 'index.html'),
      '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><title>x</title></head><body><h1>x</h1></body></html>',
    );
    assert.equal(run('gen-csp.mjs', dir).status, 0);

    const headers = readFileSync(join(dir, 'out', '_headers'), 'utf8');
    assert.match(headers, /\/_next\/static\/\*\n\s*! Cache-Control\n\s*Cache-Control: public, max-age=31536000, immutable/);
    assert.equal(run('check-csp.mjs', dir).status, 0);

    writeFileSync(join(dir, 'out', '_headers'), headers.replace('  ! Cache-Control\n', ''));
    const bad = run('check-csp.mjs', dir);
    assert.equal(bad.status, 1);
    assert.match(bad.stderr, /must detach the inherited Cache-Control/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
