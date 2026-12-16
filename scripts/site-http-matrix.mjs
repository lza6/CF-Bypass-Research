// Live HTTP matrix for the deployed GitHub Pages site: routes, headers,
// content types, 404 fallback, sitemap/robots. Writes evidence/site-http-<date>.json.
// Uses curl (--noproxy '*') because undici fetch intermittently times out
// against the GitHub Pages edge from this host.
// Usage: node scripts/site-http-matrix.mjs [base] [out]
import { writeFileSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { tmpdir } from 'node:os';

const base = (process.argv[2] || 'https://lza6.github.io/CF-Bypass-Research').replace(/\/+$/, '');
const day = new Date().toISOString().slice(0, 10);
const out = process.argv[3] || `evidence/site-http-${day}.json`;

const ROUTES = [
  ['/', 'zh-CN'],
  ['/en/', 'en'],
  ['/how-it-works/', 'zh-CN'],
  ['/en/how-it-works/', 'en'],
  ['/benchmarks/', 'zh-CN'],
  ['/en/benchmarks/', 'en'],
  ['/docs/', 'zh-CN'],
  ['/en/docs/', 'en'],
  ['/security/', 'zh-CN'],
  ['/en/security/', 'en'],
  ['/changelog/', 'zh-CN'],
  ['/en/changelog/', 'en'],
  ['/styleguide/', 'zh-CN'],
  ['/en/styleguide/', 'en'],
];

let seq = 0;
async function get(url) {
  const hdr = join(tmpdir(), `site-http-hdr-${process.pid}-${seq++}.txt`);
  try {
    let outBuf;
    let lastErr;
    for (let attempt = 1; attempt <= 6; attempt++) {
      try {
        outBuf = execFileSync('curl', [
          '-sS', '--noproxy', '*', '--compressed', '-m', '40', '-L',
          '-A', 'cf-site-http-matrix', '-D', hdr, '-o', '-', '-w', '\n%{http_code}', url,
        ], { maxBuffer: 64 * 1024 * 1024 });
        const tailStatus = Number(outBuf.subarray(outBuf.lastIndexOf(0x0a) + 1).toString('ascii').trim());
        if ((tailStatus >= 500 || tailStatus === 429) && attempt < 6) {
          rmSync(hdr, { force: true });
          await new Promise((resolve) => setTimeout(resolve, 300 * attempt));
          outBuf = undefined;
          continue;
        }
        break;
      } catch (err) {
        lastErr = err;
        rmSync(hdr, { force: true });
        await new Promise((resolve) => setTimeout(resolve, 300 * attempt));
      }
    }
    if (!outBuf) throw lastErr;
    const idx = outBuf.lastIndexOf(0x0a);
    const status = Number(outBuf.subarray(idx + 1).toString('ascii').trim());
    const body = outBuf.subarray(0, idx);
    const headerText = readFileSync(hdr, 'utf8');
    const block = headerText.split(/\r?\n\r?\n/).filter((b) => b.trim()).pop() || '';
    const headers = new Map();
    for (const line of block.split(/\r?\n/).slice(1)) {
      const i = line.indexOf(':');
      if (i > 0) {
        const key = line.slice(0, i).trim().toLowerCase();
        headers.set(key, [...(headers.get(key) || []), line.slice(i + 1).trim()]);
      }
    }
    return {
      res: {
        status,
        headers: {
          get: (k) => (headers.get(k.toLowerCase()) || []).join(', ') || null,
          getAll: (k) => headers.get(k.toLowerCase()) || [],
        },
      },
      text: body.toString('utf8'),
      bytes: body.length,
    };
  } finally {
    rmSync(hdr, { force: true });
  }
}

const attr = (tag, name) => {
  const m = tag.match(new RegExp(`${name}\\s*=\\s*["']([^"']*)["']`, 'i'));
  return m ? m[1] : '';
};

const pages = [];
const checks = [];
const failures = [];

for (const [route, expectedLang] of ROUTES) {
  const { res, text } = await get(base + route);
  const html = text.match(/<html\b[^>]*>/i)?.[0] || '';
  const lang = attr(html, 'lang');
  const canonical = (text.match(/<link\b[^>]*rel=["']canonical["'][^>]*>/i)?.[0] || '')
    || (text.match(/<link\b[^>]*href=["'][^"']*["'][^>]*rel=["']canonical["'][^>]*>/i)?.[0] || '');
  const canonicalHref = canonical ? attr(canonical, 'href') : '';
  const csp = Boolean(res.headers.get('content-security-policy'))
    || /http-equiv=["']Content-Security-Policy["']/i.test(text);
  const hasHeader = /<header\b/i.test(text);
  const cacheControl = res.headers.get('cache-control') || '';
  pages.push({ route, status: res.status, lang, canonical: canonicalHref, csp, hasHeader, cacheControl });
  const ok = res.status === 200 && lang === expectedLang && csp && hasHeader
    && (route.includes('styleguide') ? canonicalHref === '' : canonicalHref === base + route);
  checks.push({ name: `route ${route}`, ok, detail: `status=${res.status} lang=${lang} csp=${csp} header=${hasHeader} cache=${cacheControl}` });
  if (!ok) failures.push(`route ${route}`);
}
checks.push({ name: 'all 14 routes html', ok: pages.length === 14 && pages.every((p) => p.status === 200), detail: `${pages.filter((p) => p.status === 200).length}/14` });

// Discover one JS/CSS/font/og asset from the home page.
const home = await get(base + '/');
const js = (home.text.match(/<script\b[^>]*src=["']([^"']*\/_next\/static\/[^"']*\.js)["']/i) || [])[1] || '';
const css = (home.text.match(/<link\b[^>]*href=["']([^"']*\/_next\/static\/[^"']*\.css)["']/i) || [])[1] || '';
const font = (home.text.match(/href=["']([^"']*\/_next\/static\/media\/[^"']*\.woff2)["']/i) || [])[1] || '';
const og = (home.text.match(/property=["']og:image["']\s+content=["']([^"']+)["']/i) || [])[1]
  || (home.text.match(/content=["']([^"']+)["']\s+property=["']og:image["']/i) || [])[1] || '';

const origin = new URL(base).origin;
const prefix = new URL(base).pathname.replace(/\/+$/, '');
const assetUrl = (p) => (p.startsWith('http') ? p : p.startsWith(prefix + '/') ? origin + p : base + p);
for (const [kind, path, typeNeedle] of [
  ['js', js, 'javascript'],
  ['css', css, 'text/css'],
  ['font', font, 'font'],
  ['og', og, 'image/png'],
]) {
  if (!path) {
    checks.push({ name: `asset ${kind}`, ok: false, detail: 'asset not found in home html' });
    failures.push(`asset ${kind}`);
    continue;
  }
  const { res } = await get(assetUrl(path));
  const type = res.headers.get('content-type') || '';
  const enc = res.headers.get('content-encoding') || '';
  const cacheValues = res.headers.getAll('cache-control');
  const cache = cacheValues.join(' | ');
  const ok = res.status === 200 && type.includes(typeNeedle) && cacheValues.length === 1;
  checks.push({ name: `asset ${kind}`, ok, detail: `${path} status=${res.status} type=${type} enc=${enc} cache=${cache} (n=${cacheValues.length})` });
  if (!ok) failures.push(`asset ${kind}`);
}

const missing = await get(base + '/__missing_http_matrix__/');
const missingHeader = /<header\b/i.test(missing.text);
const missingThemed = /<button\b[^>]*class=["'][^"']*icon-button[^"']*["'][^>]*aria-pressed=/i.test(missing.text);
const missingCsp = Boolean(missing.res.headers.get('content-security-policy'))
  || /http-equiv=["']Content-Security-Policy["']/i.test(missing.text);
const ok404 = missing.res.status === 404 && missingHeader && missingThemed && missingCsp;
checks.push({ name: 'custom 404', ok: ok404, detail: `status=${missing.res.status} chrome=${missingHeader} themed=${missingThemed} csp=${missingCsp}` });
if (!ok404) failures.push('custom 404');

const langAnchors = [...missing.text.matchAll(/<a\b[^>]*>/gi)].map((m) => m[0]);
const langAnchor = langAnchors.find((tag) => /\bhreflang=["'](zh-CN|en)["']/i.test(tag));
let langOk = false;
let langDetail = 'missing language link';
if (langAnchor) {
  const hl = attr(langAnchor, 'hreflang');
  const href = attr(langAnchor, 'href');
  const resolved = new URL(href, origin + '/').href;
  const expected = base + (hl.toLowerCase() === 'en' ? '/en/' : '/');
  langOk = resolved === expected;
  langDetail = `hreflang=${hl} href=${href} resolved=${resolved} expected=${expected}`;
}
checks.push({ name: '404 language link', ok: langOk, detail: langDetail });
if (!langOk) failures.push('404 language link');

for (const [name, path, typeNeedle] of [
  ['/sitemap.xml', '/sitemap.xml', 'xml'],
  ['/robots.txt', '/robots.txt', 'text/plain'],
  ['/404.html', '/404.html', 'text/html'],
]) {
  const { res, bytes } = await get(base + path);
  const type = res.headers.get('content-type') || '';
  const ok = res.status === 200 && type.includes(typeNeedle) && bytes > 0;
  checks.push({ name, ok, detail: `status=${res.status} type=${type} bytes=${bytes}` });
  if (!ok) failures.push(name);
}

const doc = {
  schema_version: 1,
  generated_at: new Date().toISOString(),
  base,
  pages,
  assets: { js, css, font, og },
  checks,
  failures,
};
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, JSON.stringify(doc, null, 2) + '\n');
console.log(`http-matrix: ${checks.length} checks, failures=${failures.length} -> ${out}`);
if (failures.length) {
  console.error(failures.join('\n'));
  process.exit(1);
}
