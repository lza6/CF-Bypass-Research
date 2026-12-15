import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

// Per-route first-visit budget. The old metric summed every chunk in the export
// (including the `nomodule` legacy bundle no modern browser fetches and every
// route's chunks), so the number did not answer "what does a first visit cost"
// and hid the real wins. This walks each exported HTML, resolves the scripts it
// actually references, skips `nomodule`, and gzips those chunks. 3D, CSS and
// fonts get their own budgets; the export-wide sum is reported for trend only.
const BUDGETS = {
  maxRouteInitialJsGzipBytes: 155000,
  threeChunkGzipBytes: 266240,
  cssGzipBytes: 12000,
  fontsGzipBytes: 90000,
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

const gzCache = new Map();
const gz = (file) => {
  if (!gzCache.has(file)) gzCache.set(file, gzipSync(readFileSync(file), { level: 9 }).length);
  return gzCache.get(file);
};

// The deploy build prefixes every asset with basePath (/CF-Bypass-Research);
// strip it by resolving from the /_next/ segment instead of hardcoding it.
function resolveAsset(src) {
  const clean = src.split('?')[0].split('#')[0];
  const at = clean.indexOf('/_next/');
  if (at < 0) return null;
  return join('out', clean.slice(at + 1));
}

const jsFiles = files.filter((f) => f.endsWith('.js'));
let threeChunkGzipBytes = 0;
const threeChunks = [];
for (const file of jsFiles) {
  if (readFileSync(file, 'utf8').includes('WebGLRenderer')) {
    threeChunkGzipBytes += gz(file);
    threeChunks.push(file);
  }
}
// Guard: a classification change that zeroes the 3D bucket would let the
// initial budget silently absorb the whole three.js payload.
if (threeChunkGzipBytes === 0) {
  console.error('check-bundle: no chunk matched WebGLRenderer — 3D/initial split is broken');
  process.exit(1);
}

const htmlPages = walk('out').filter((f) => f.endsWith('.html'));
const rows = [];
let totalExportJsGzipBytes = 0;
for (const html of htmlPages) {
  const doc = readFileSync(html, 'utf8');
  const scripts = [...doc.matchAll(/<script\b([^>]*)>/g)]
    .filter(([, attrs]) => /\ssrc=/.test(attrs) && !/nomodule/i.test(attrs))
    .map(([, attrs]) => attrs.match(/src="([^"]+)"/)?.[1])
    .filter(Boolean);
  const unique = [...new Set(scripts)];
  const bytes = unique.reduce((sum, src) => {
    const file = resolveAsset(src);
    if (!file) return sum;
    gz(file);
    return sum + gzCache.get(file);
  }, 0);
  totalExportJsGzipBytes += bytes;
  rows.push({ route: html.replace(/\\/g, '/').replace(/^out/, ''), bytes, scripts: unique.length });
}
rows.sort((a, b) => b.bytes - a.bytes);
const maxRouteInitialJsGzipBytes = rows.length ? rows[0].bytes : 0;

const cssGzipBytes = files.filter((f) => f.endsWith('.css')).reduce((sum, f) => sum + gz(f), 0);
const fontsGzipBytes = files.filter((f) => f.endsWith('.woff2')).reduce((sum, f) => sum + statSync(f).size, 0);

const report = {
  measuredAt: new Date().toISOString(),
  method:
    'per-route: gzip -9 of the script chunks each out/**/*.html references, nomodule excluded; fonts = woff2 raw bytes',
  maxRouteInitialJsGzipBytes,
  totalExportJsGzipBytes,
  routes: rows,
  threeChunkGzipBytes,
  threeChunks,
  cssGzipBytes,
  fontsGzipBytes,
  budgets: BUDGETS,
};

console.log(JSON.stringify(report, null, 2));

const over = [
  ['maxRouteInitialJsGzipBytes', maxRouteInitialJsGzipBytes, BUDGETS.maxRouteInitialJsGzipBytes],
  ['threeChunkGzipBytes', threeChunkGzipBytes, BUDGETS.threeChunkGzipBytes],
  ['cssGzipBytes', cssGzipBytes, BUDGETS.cssGzipBytes],
  ['fontsGzipBytes', fontsGzipBytes, BUDGETS.fontsGzipBytes],
].filter(([, value, budget]) => value > budget);

console.log('route                 scripts   initial JS (gz)');
for (const row of rows) {
  console.log(`${row.route.padEnd(22)}${String(row.scripts).padStart(6)}${String(row.bytes).padStart(15)}`);
}

if (over.length) {
  console.error('bundle budget exceeded:');
  for (const [name, value, budget] of over) console.error(`  - ${name}: ${value} > ${budget}`);
  process.exit(1);
}
console.log(
  `bundle OK: max route ${maxRouteInitialJsGzipBytes} / ${BUDGETS.maxRouteInitialJsGzipBytes} B, export sum ${totalExportJsGzipBytes} B, ` +
    `three ${threeChunkGzipBytes} / ${BUDGETS.threeChunkGzipBytes} B, css ${cssGzipBytes} / ${BUDGETS.cssGzipBytes} B, ` +
    `fonts ${fontsGzipBytes} / ${BUDGETS.fontsGzipBytes} B`
);
