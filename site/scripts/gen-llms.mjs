// Generates out/llms.txt from the static export. The sitemap is the source of
// truth for the indexable surface; each link label comes from the page's own
// <title> (the part before the "— subtitle" separator).
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';

const OUT = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'out');
const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/+$/, '');

const sitemapPath = join(OUT, 'sitemap.xml');
if (!existsSync(sitemapPath)) {
  console.error(`gen-llms: missing ${sitemapPath}; run after next build`);
  process.exit(1);
}
const xml = readFileSync(sitemapPath, 'utf8');
const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
if (locs.length === 0) {
  console.error('gen-llms: sitemap.xml has no <loc> entries');
  process.exit(1);
}

const basePath = (() => {
  try {
    const p = new URL(SITE_URL).pathname;
    return p === '/' ? '' : p.replace(/\/+$/, '');
  } catch {
    return '';
  }
})();
const stripBase = (pathname) =>
  basePath
    ? pathname === basePath
      ? '/'
      : pathname.startsWith(`${basePath}/`)
        ? pathname.slice(basePath.length)
        : pathname
    : pathname;

const decodeEntities = (s) =>
  s
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&amp;/g, '&');

function pageLabel(loc) {
  const pathname = stripBase(new URL(loc).pathname);
  const file = pathname === '/' ? join(OUT, 'index.html') : join(OUT, pathname.replace(/\/$/, ''), 'index.html');
  if (!existsSync(file)) {
    console.error(`gen-llms: sitemap URL has no exported page: ${loc}`);
    process.exit(1);
  }
  const html = readFileSync(file, 'utf8');
  const match = html.match(/<title>([^<]*)<\/title>/i);
  if (!match) {
    console.error(`gen-llms: page has no <title>: ${file}`);
    process.exit(1);
  }
  const title = decodeEntities(match[1]).trim();
  return title.split(/\s+[—|]\s+/)[0].trim() || pathname;
}

const lines = [
  '# CF Solver',
  '',
  '> CF Solver is a self-hosted Cloudflare clearance and Turnstile token service.',
  '> It uses protocol and browser backends, returns tokens or clearance cookies through a local HTTP API,',
  '> and publishes benchmark limits, security boundaries and known limitations alongside the documentation.',
  '',
  '## Pages',
  '',
  ...locs.map((loc) => `- [${pageLabel(loc)}](${loc})`),
  '',
  '## Machine-readable',
  '',
  `- [Sitemap](${SITE_URL}/sitemap.xml)`,
  `- [Robots policy](${SITE_URL}/robots.txt)`,
  '',
  'English and Chinese pages describe the same product. Benchmarks are dated measurements, not guarantees.',
  '',
];

writeFileSync(join(OUT, 'llms.txt'), lines.join('\n'));
console.log(`llms.txt written: ${locs.length} pages`);
