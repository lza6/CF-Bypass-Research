import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

// Per-route first-visit budget. The old metric summed every chunk in the export
// (including the `nomodule` legacy bundle no modern browser fetches and every
// route's chunks), so the number did not answer "what does a first visit cost"
// and hid the real wins. This walks each exported HTML, resolves the scripts and
// stylesheets it actually references, skips `nomodule`, and gzips those files.
// 3D and fonts get their own budgets; export-wide sums are reported for trend
// only (a shared chunk is counted once per route there).
const BUDGETS = {
  maxRouteInitialJsGzipBytes: 155000,
  threeChunkGzipBytes: 266240,
  maxLazyChunkGzipBytes: 48000,
  cssMaxRouteGzipBytes: 12000,
  fontsRawBytes: 90000,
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
// A missing/partial export would otherwise report ~0 bytes per route and pass.
if (htmlPages.length === 0) {
  console.error('check-bundle: no HTML in out/ — the export is empty');
  process.exit(1);
}

const broken = [];
const rows = [];
const referencedScripts = new Set();
let totalExportJsGzipBytes = 0;
for (const html of htmlPages) {
  const doc = readFileSync(html, 'utf8');
  const scripts = [
    ...new Set(
      [...doc.matchAll(/<script\b([^>]*)>/g)]
        .filter(([, attrs]) => /\ssrc=/.test(attrs) && !/nomodule/i.test(attrs))
        .map(([, attrs]) => attrs.match(/src="([^"]+)"/)?.[1])
        .filter(Boolean),
    ),
  ];
  if (scripts.length === 0) broken.push(`${html}: no non-nomodule scripts`);
  const bytes = scripts.reduce((sum, src) => {
    const file = resolveAsset(src);
    if (!file || !existsSync(file)) {
      broken.push(`${html}: unresolved script ${src}`);
      return sum;
    }
    referencedScripts.add(file);
    return sum + gz(file);
  }, 0);

  const linkAttrs = [...doc.matchAll(/<link\b([^>]*)>/g)].map((m) => m[1]);
  // Attribute order is not guaranteed; read the whole tag instead of assuming
  // `rel` comes before `href`.
  const styles = [
    ...new Set(
      linkAttrs
        .filter((attrs) => /rel="stylesheet"/.test(attrs))
        .map((attrs) => attrs.match(/href="([^"]+)"/)?.[1])
        .filter(Boolean),
    ),
  ];
  if (styles.length === 0) broken.push(`${html}: no stylesheet link`);
  const cssBytes = styles.reduce((sum, href) => {
    const file = resolveAsset(href);
    if (!file || !existsSync(file)) {
      broken.push(`${html}: unresolved stylesheet ${href}`);
      return sum;
    }
    return sum + gz(file);
  }, 0);

  // Inline scripts (theme bootstrap + RSC flight data) are not external chunks,
  // so the chunk budget cannot see them growing. Report both so the number is
  // not mistaken for total first-visit script cost.
  const inline = [...doc.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)]
    .filter(([, attrs]) => !/\ssrc=/.test(attrs))
    .map(([, , body]) => body)
    .join('');
  const inlineScriptGzipBytes = gzipSync(Buffer.from(inline), { level: 9 }).length;

  totalExportJsGzipBytes += bytes;
  rows.push({
    route: html.replace(/\\/g, '/').replace(/^out/, ''),
    bytes,
    scripts: scripts.length,
    cssGzipBytes: cssBytes,
    inlineScriptGzipBytes,
    htmlGzipBytes: gzipSync(Buffer.from(doc), { level: 9 }).length,
  });
}
if (broken.length) {
  console.error('check-bundle: export references are broken:');
  for (const line of broken.slice(0, 10)) console.error(`  - ${line}`);
  process.exit(1);
}

rows.sort((a, b) => b.bytes - a.bytes);
const maxRouteInitialJsGzipBytes = rows[0].bytes;
const cssMaxRouteGzipBytes = rows.reduce((max, row) => Math.max(max, row.cssGzipBytes), 0);
// Trends outside the external-chunk budget: inline scripts ride inside the HTML
// gzip, so these are diagnostics, not a second budget.
const maxRouteInlineScriptGzipBytes = rows.reduce((max, row) => Math.max(max, row.inlineScriptGzipBytes), 0);
const maxRouteHtmlGzipBytes = rows.reduce((max, row) => Math.max(max, row.htmlGzipBytes), 0);
const cssExportGzipBytes = files.filter((f) => f.endsWith('.css')).reduce((sum, f) => sum + gz(f), 0);
// Async chunks (referenced by no HTML <script>) sit outside the first-visit
// budget; cap the largest non-three one so a growing lazy chunk (e.g. the
// motion bundle) cannot hide in the trend line.
const lazyChunks = jsFiles
  .filter((f) => !referencedScripts.has(f) && !threeChunks.includes(f))
  .map((f) => ({ file: f, gzipBytes: gz(f) }))
  .sort((a, b) => b.gzipBytes - a.gzipBytes);
const maxLazyChunkGzipBytes = lazyChunks[0]?.gzipBytes ?? 0;
// Kept for trend continuity with the old ledger (initialJsGzipBytes). It includes
// the nomodule bundle, so it is not a first-visit cost.
const allChunksJsGzipBytes = jsFiles.reduce((sum, f) => sum + gz(f), 0);
// woff2 is already compressed; this is the on-wire size, not a gzip figure.
const fontsRawBytes = files.filter((f) => f.endsWith('.woff2')).reduce((sum, f) => sum + statSync(f).size, 0);

const report = {
  measuredAt: new Date().toISOString(),
  method:
    'budget: gzip -9 of the external script chunks each out/**/*.html references, nomodule excluded; three = gzip -9 of chunks containing WebGLRenderer; fonts = woff2 raw bytes; inline/HTML gzip are diagnostics',
  maxRouteInitialJsGzipBytes,
  totalExportJsGzipBytes,
  allChunksJsGzipBytes,
  maxRouteInlineScriptGzipBytes,
  maxRouteHtmlGzipBytes,
  routes: rows,
  threeChunkGzipBytes,
  threeChunks,
  maxLazyChunkGzipBytes,
  lazyChunks: lazyChunks.slice(0, 5),
  cssMaxRouteGzipBytes,
  cssExportGzipBytes,
  fontsRawBytes,
  budgets: BUDGETS,
};

console.log(JSON.stringify(report, null, 2));

const over = [
  ['maxRouteInitialJsGzipBytes', maxRouteInitialJsGzipBytes, BUDGETS.maxRouteInitialJsGzipBytes],
  ['threeChunkGzipBytes', threeChunkGzipBytes, BUDGETS.threeChunkGzipBytes],
  ['maxLazyChunkGzipBytes', maxLazyChunkGzipBytes, BUDGETS.maxLazyChunkGzipBytes],
  ['cssMaxRouteGzipBytes', cssMaxRouteGzipBytes, BUDGETS.cssMaxRouteGzipBytes],
  ['fontsRawBytes', fontsRawBytes, BUDGETS.fontsRawBytes],
].filter(([, value, budget]) => value > budget);

console.log('route                 scripts   initial JS (gz)   css (gz)');
for (const row of rows) {
  console.log(
    `${row.route.padEnd(22)}${String(row.scripts).padStart(6)}${String(row.bytes).padStart(17)}${String(row.cssGzipBytes).padStart(11)}`,
  );
}

if (over.length) {
  console.error('bundle budget exceeded:');
  for (const [name, value, budget] of over) console.error(`  - ${name}: ${value} > ${budget}`);
  process.exit(1);
}
console.log(
  `bundle OK: max route ${maxRouteInitialJsGzipBytes} / ${BUDGETS.maxRouteInitialJsGzipBytes} B, three ${threeChunkGzipBytes} / ${BUDGETS.threeChunkGzipBytes} B, lazy ${maxLazyChunkGzipBytes} / ${BUDGETS.maxLazyChunkGzipBytes} B, ` +
    `css ${cssMaxRouteGzipBytes} / ${BUDGETS.cssMaxRouteGzipBytes} B, fonts ${fontsRawBytes} / ${BUDGETS.fontsRawBytes} B, ` +
    `trend: route-sum ${totalExportJsGzipBytes} B, all-chunk ${allChunksJsGzipBytes} B, css-export ${cssExportGzipBytes} B, ` +
    `inline-max ${maxRouteInlineScriptGzipBytes} B, html-max ${maxRouteHtmlGzipBytes} B`,
);
