// npm script 引用的脚本文件必须存在——避免 package.json 先加入口、脚本后补。
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const pkg = JSON.parse(fs.readFileSync(new URL('../../package.json', import.meta.url), 'utf8'));
const root = fileURLToPath(new URL('../../', import.meta.url));

function fileURLToPath(url) {
  return url.pathname.replace(/^\/([A-Za-z]:)/, '$1');
}

test('every node script referenced by package.json exists', () => {
  for (const [name, command] of Object.entries(pkg.scripts)) {
    for (const m of command.matchAll(/node\s+(scripts\/[\w.-]+\.mjs)/g)) {
      const target = path.join(root, m[1]);
      assert.ok(fs.existsSync(target), `${name}: missing ${m[1]}`);
    }
  }
});
