import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

// Same method as plans/证据/ui-v1/bundle.json: walk out/_next/static, gzip -9,
// the chunk whose source contains WebGLRenderer is the lazily-loaded 3D chunk.
// "initial" here means all non-3D JS in the export (includes route chunks), not
// only what a first visit downloads — the ledger has always used this shape.
const BUDGETS = {
  initialJsGzipBytes: 256000,
  threeChunkGzipBytes: 266240,
  cssGzipBytes: 25600,
};

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    const st = statSync(path);
    if (st.isDirectory()) walk(path, out);
    else out.push(path);
  }
  return out;
}

let files;
try {
  files = walk(join('out', '_next', 'static'));
} catch {
  console.error('check-bundle: out/_next/static not found — run `npm run build` first.');
  process.exit(2);
}

const gz = (file) => gzipSync(readFileSync(file), { level: 9 }).length;
const cssFiles = files.filter((f) => f.endsWith('.css'));
const jsFiles = files.filter((f) => f.endsWith('.js'));

let initialJsGzipBytes = 0;
let threeChunkGzipBytes = 0;
let initialJsFiles = 0;
const threeChunks = [];
for (const file of jsFiles) {
  const source = readFileSync(file, 'utf8');
  if (source.includes('WebGLRenderer')) {
    threeChunkGzipBytes += gz(file);
    threeChunks.push(file);
  } else {
    initialJsGzipBytes += gz(file);
    initialJsFiles += 1;
  }
}
// Guard: a classification change that zeroes the 3D bucket would let the
// initial budget silently absorb the whole three.js payload.
if (threeChunkGzipBytes === 0) {
  console.error('check-bundle: no chunk matched WebGLRenderer — 3D/initial split is broken');
  process.exit(1);
}
const cssGzipBytes = cssFiles.reduce((sum, f) => sum + gz(f), 0);

const report = {
  measuredAt: new Date().toISOString(),
  method: 'node:zlib gzipSync level 9 over out/_next/static (WebGLRenderer chunk = 3D)',
  initialJsGzipBytes,
  initialJsFiles,
  threeChunkGzipBytes,
  threeChunks,
  cssGzipBytes,
  budgets: BUDGETS,
};

const over = [
  ['initialJsGzipBytes', initialJsGzipBytes, BUDGETS.initialJsGzipBytes],
  ['threeChunkGzipBytes', threeChunkGzipBytes, BUDGETS.threeChunkGzipBytes],
  ['cssGzipBytes', cssGzipBytes, BUDGETS.cssGzipBytes],
].filter(([, value, budget]) => value > budget);

console.log(JSON.stringify(report, null, 2));
if (over.length) {
  console.error('bundle budget exceeded:');
  for (const [name, value, budget] of over) console.error(`  - ${name}: ${value} > ${budget}`);
  process.exit(1);
}
console.log(
  `bundle OK: initial ${initialJsGzipBytes} / ${BUDGETS.initialJsGzipBytes} B, three ${threeChunkGzipBytes} / ${BUDGETS.threeChunkGzipBytes} B, css ${cssGzipBytes} / ${BUDGETS.cssGzipBytes} B`
);
