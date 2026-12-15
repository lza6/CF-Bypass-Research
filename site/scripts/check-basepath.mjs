// Gate for sub-path deployments (GitHub Pages project pages). Next's basePath
// rewrites framework assets but never hand-written <a href>; this script rebuilds
// with SITE_BASE_PATH, serves the export under that prefix, and follows every
// internal link from the rendered HTML. A bare /docs/ href fails here.
// Usage: node scripts/check-basepath.mjs [prefix]
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const PREFIX = (process.argv[2] || '/CF-Bypass-Research').replace(/\/+$/, '');
const PORT = Number(process.env.BASEPATH_PORT || 3103);
const BASE = `http://127.0.0.1:${PORT}${PREFIX}/`;
const PAGES = [
  '/',
  '/how-it-works/',
  '/benchmarks/',
  '/docs/',
  '/security/',
  '/changelog/',
  '/styleguide/',
  '/en/',
  '/en/how-it-works/',
  '/en/benchmarks/',
  '/en/docs/',
  '/en/security/',
  '/en/changelog/',
  '/en/styleguide/',
];
const failures = [];

function run(command, args, env) {
  return new Promise((done) => {
    const child = spawn(command, args, {
      shell: process.platform === 'win32',
      env: { ...process.env, ...env },
      stdio: 'inherit',
    });
    child.on('exit', (code) => done(code ?? 1));
  });
}

// 这个 gate 会原地重建 out/（带前缀、canonical 指向 ci 主机）。不恢复的话，
// 后续 serve:out / test:load / test:matrix 会消费错误产物（本轮实测：本地矩阵 4 项
// 伪失败）。构建前快照，任何退出路径都恢复。
const OUT_DIR = 'out';
const OUT_BACKUP = 'out.__basepath_backup';
// An interrupted earlier run leaves the real export in the backup and the
// prefixed build in out/. Restore it before taking a fresh snapshot; otherwise
// this run would delete the only good copy.
if (existsSync(OUT_BACKUP)) {
  rmSync(OUT_DIR, { recursive: true, force: true });
  renameSync(OUT_BACKUP, OUT_DIR);
}
const hadOut = existsSync(OUT_DIR);
if (hadOut) renameSync(OUT_DIR, OUT_BACKUP);
let restored = false;
function restoreOut() {
  if (restored) return;
  restored = true;
  rmSync(OUT_DIR, { recursive: true, force: true });
  if (hadOut) renameSync(OUT_BACKUP, OUT_DIR);
}

const build = await run('npm', ['run', 'build'], {
  NODE_ENV: 'production',
  NEXT_PUBLIC_SITE_URL: `https://ci.cf-solver.dev${PREFIX}`,
  SITE_BASE_PATH: PREFIX,
});
if (build !== 0) {
  console.error(`check-basepath: build failed (${build})`);
  restoreOut();
  process.exit(1);
}

const server = spawn(process.execPath, ['scripts/serve-static.mjs', String(PORT), 'out', PREFIX], {
  stdio: 'inherit',
});
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
let ready = false;
for (let attempt = 0; attempt < 40; attempt += 1) {
  try {
    const probe = await fetch(`http://127.0.0.1:${PORT}${PREFIX}/`);
    if (probe.status === 200) {
      ready = true;
      break;
    }
  } catch {}
  await sleep(250);
}

const report = {
  prefix: PREFIX,
  base: BASE,
  generatedAt: new Date().toISOString(),
  pages: [],
  links: [],
  failures,
};

try {
  if (!ready) {
    failures.push(`server did not become ready at ${BASE}`);
    throw new Error('not ready');
  }
  const seen = new Set();
  for (const route of PAGES) {
    const url = `${BASE}${route.replace(/^\//, '')}`;
    const response = await fetch(url);
    const entry = { route, url, status: response.status, links: 0 };
    report.pages.push(entry);
    if (response.status !== 200) {
      failures.push(`${route}: status ${response.status}`);
      continue;
    }
    const html = await response.text();
    const hrefs = [...html.matchAll(/(?:href|src)="([^"]+)"/g)].map((match) => match[1]);
    const pageSeen = new Set();
    for (const href of hrefs) {
      if (!href.startsWith('/') || href.startsWith('//')) continue;
      if (href.startsWith(`${PREFIX}/`) || href === PREFIX) {
        if (pageSeen.has(href)) continue;
        pageSeen.add(href);
        entry.links += 1;
        if (seen.has(href)) continue;
        seen.add(href);
        const target = `http://127.0.0.1:${PORT}${href}`;
        const check = await fetch(target);
        report.links.push({ href, status: check.status });
        if (check.status !== 200) failures.push(`${route} -> ${href}: ${check.status}`);
        continue;
      }
      failures.push(`${route}: unprefixed internal href ${href}`);
    }
  }

  // Metadata must carry the deploy prefix as well: canonical/og:url/sitemap and
  // the JSON-LD url all ship in the same export that the links live in.
  const siteOrigin = `https://ci.cf-solver.dev${PREFIX}`;
  const homeResponse = await fetch(BASE);
  const homeHtml = await homeResponse.text();
  const canonical = homeHtml.match(/<link rel="canonical" href="([^"]+)"/)?.[1] ?? null;
  const ogUrl = homeHtml.match(/property="og:url" content="([^"]+)"/)?.[1] ?? null;
  const jsonLdPrefixed =
    homeHtml.includes(`"url":"${siteOrigin}/`) || homeHtml.includes(`"url": "${siteOrigin}/`);
  report.metadata = { canonical, ogUrl, jsonLdPrefixed };
  if (!canonical || !canonical.startsWith(siteOrigin)) failures.push(`canonical: ${canonical}`);
  if (!ogUrl || !ogUrl.startsWith(siteOrigin)) failures.push(`og:url: ${ogUrl}`);
  if (!jsonLdPrefixed) failures.push('JSON-LD url missing deploy prefix');
  const sitemapResponse = await fetch(`${BASE}sitemap.xml`);
  const sitemapXml = sitemapResponse.status === 200 ? await sitemapResponse.text() : '';
  const locs = [...sitemapXml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
  report.metadata.sitemapLocs = locs.length;
  if (sitemapResponse.status !== 200 || locs.length === 0) {
    failures.push(`sitemap: status ${sitemapResponse.status}, locs ${locs.length}`);
  } else {
    for (const loc of locs) {
      if (!loc.startsWith(siteOrigin)) failures.push(`sitemap loc without prefix: ${loc}`);
    }
  }
  const missingUrl = `${BASE}does-not-exist-check/`;
  const missing = await fetch(missingUrl);
  const notFound = { url: missingUrl, status: missing.status, hrefs: [] };
  report.notFound = notFound;
  if (missing.status !== 404) {
    failures.push(`404 page: status ${missing.status}`);
  } else {
    const html = await missing.text();
    const hrefs = [...html.matchAll(/(?:href|src)="([^"]+)"/g)].map((match) => match[1]);
    const seenHere = new Set();
    for (const href of hrefs) {
      if (!href.startsWith('/') || href.startsWith('//') || seenHere.has(href)) continue;
      seenHere.add(href);
      notFound.hrefs.push(href);
      if (!href.startsWith(`${PREFIX}/`) && href !== PREFIX) {
        failures.push(`404 page: unprefixed internal href ${href}`);
        continue;
      }
      const check = await fetch(`http://127.0.0.1:${PORT}${href}`);
      if (check.status !== 200) failures.push(`404 page -> ${href}: ${check.status}`);
    }
  }
} catch (error) {
  failures.push(String(error.message || error));
} finally {
  server.kill();
  restoreOut();
}

report.ok = failures.length === 0;
report.measuredAt = new Date().toISOString();
const out = fileURLToPath(new URL('../../plans/证据/ui-v1/basepath-check.json', import.meta.url));
mkdirSync(fileURLToPath(new URL('../../plans/证据/ui-v1', import.meta.url)), { recursive: true });
writeFileSync(out, `${JSON.stringify(report, null, 2)}\n`);
console.log(
  `basepath-check: pages=${report.pages.length} links=${report.links.length} failures=${failures.length}`
);
for (const failure of failures.slice(0, 10)) console.error(`  FAIL ${failure}`);
process.exit(report.ok ? 0 : 1);
