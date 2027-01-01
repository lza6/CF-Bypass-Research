import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const DAY = 86_400_000;
const data = JSON.parse(readFileSync('seo/keywords.json', 'utf8'));
const reviewed = Date.parse(data.lastReviewed);
if (!Number.isFinite(reviewed)) {
  console.error('seo/keywords.json: invalid lastReviewed');
  process.exit(1);
}
const days = Math.floor((Date.now() - reviewed) / DAY);
const limit = data.reviewIntervalDays ?? 120;
// A date written as "today" is parsed at UTC midnight, so any timezone west of
// UTC makes it look a day ahead. One day of slack keeps that legal while still
// rejecting genuinely future dates.
if (days < -1) {
  console.error(`seo/keywords.json: lastReviewed is in the future (${-days} days ahead); fix the date`);
  process.exit(1);
}
if (!Array.isArray(data.rows) || data.rows.length < 10) {
  console.error('seo/keywords.json: need at least 10 rows');
  process.exit(1);
}
for (const row of data.rows) {
  if (!row.zh || !row.en || !row.page || !row.tier) {
    console.error('seo/keywords.json: row missing zh/en/page/tier', row);
    process.exit(1);
  }
}
if (days > limit) {
  console.error(`seo/keywords.json: lastReviewed ${days} days ago (> ${limit}); refresh keywords`);
  process.exit(1);
}
console.log(`SEO freshness OK: ${data.rows.length} rows, reviewed ${days} days ago (limit ${limit})`);

// --- content anchor: rows must appear in the rendered page copy ------------
// resolve row.page through PAGES (unknown page fails) to its zh/en pair, then
// compare against the *rendered* export per locale: zh tokens against the zh
// route's <body> text, en words against the /en/ counterpart — out/<path>/
// index.html, scripts/styles/tags and <head> stripped (so meta, source code
// and class names cannot satisfy the check). Requires a build (CI runs this
// step after Build).
//   - every English word (len>=2) must appear on a word boundary;
//   - every zh token (len>=2, not purely numeric) as a substring; >=1 token.
// Rows the copy does not cover yet must carry "gap": true; they are counted
// and reported. Coverage has a floor: anchored < MIN_ANCHORED fails, so gap
// flags cannot silently swallow the table.
const MIN_ANCHORED = 12;
const siteSrc = readFileSync('content/site.ts', 'utf8');
const pagesBlock = siteSrc.match(/export const PAGES[^]*?\n\};/);
if (!pagesBlock) {
  console.error('seo/keywords.json: cannot locate PAGES in content/site.ts');
  process.exit(1);
}
const zhToEn = new Map();
const enToZh = new Map();
// Tolerant object scan: field order or extra fields inside a PAGES entry do not
// matter. A formatter pass that breaks the shape is caught by the count check.
for (const m of pagesBlock[0].matchAll(/(\w+):\s*\{([^{}]*)\}/g)) {
  const zh = /zh:\s*"([^"]+)"/.exec(m[2])?.[1];
  const en = /en:\s*"([^"]+)"/.exec(m[2])?.[1];
  if (zh && en) {
    zhToEn.set(zh, en);
    enToZh.set(en, zh);
  }
}
const declaredPairs = (pagesBlock[0].match(/\bzh:\s*"/g) ?? []).length;
if (declaredPairs === 0 || zhToEn.size !== declaredPairs) {
  console.error('seo/keywords.json: cannot parse PAGES (' + zhToEn.size + '/' + declaredPairs + ' pairs) — refusing to guess');
  process.exit(1);
}
const outFileFor = (pagePath) => {
  const clean = String(pagePath).replace(/^\//, '').replace(/\/$/, '');
  return clean === '' ? 'out/index.html' : 'out/' + clean + '/index.html';
};
const visibleText = (file) => {
  let html = readFileSync(file, 'utf8');
  const bodyAt = html.search(/<body[\s>]/i);
  if (bodyAt >= 0) html = html.slice(bodyAt);
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .toLowerCase();
};
const hasWord = (hay, word) => {
  let at = -1;
  while ((at = hay.indexOf(word, at + 1)) >= 0) {
    const before = at === 0 ? '' : hay[at - 1];
    const after = hay[at + word.length] ?? '';
    if (!/[a-z0-9_]/.test(before) && !/[a-z0-9_]/.test(after)) return true;
  }
  return false;
};
const anchorFails = [];
let anchored = 0;
let gaps = 0;
let staleGaps = 0;
for (const row of data.rows) {
  const zhPath = zhToEn.has(row.page) ? row.page : enToZh.get(row.page);
  const enPath = zhPath ? zhToEn.get(zhPath) : null;
  if (!zhPath || !enPath) {
    anchorFails.push(row.zh + ' / ' + row.en + ': unknown page ' + row.page);
    continue;
  }
  const zhFile = outFileFor(zhPath);
  const enFile = outFileFor(enPath);
  if (!existsSync(zhFile) || !existsSync(enFile)) {
    anchorFails.push(row.zh + ': missing export ' + (existsSync(zhFile) ? enFile : zhFile) + ' (run npm run build first)');
    continue;
  }
  const zhText = visibleText(zhFile);
  const enText = visibleText(enFile);
  const enWords = (row.en.toLowerCase().match(/[a-z0-9_]+/g) ?? []).filter((w) => w.length >= 2);
  const missEn = enWords.filter((w) => !hasWord(enText, w));
  const zhTokens = String(row.zh).split(/\s+/).filter((t) => t.length >= 2 && !/^\d+$/.test(t));
  const missZh = zhTokens.filter((t) => !zhText.includes(t.toLowerCase()));
  const ok = missEn.length === 0 && missZh.length === 0 && zhTokens.length > 0;
  if (row.gap === true) {
    gaps += 1;
    if (ok) staleGaps += 1;
    continue;
  }
  if (!ok) {
    anchorFails.push(
      row.zh + ' / ' + row.en + ' (' + row.page + '): zh-miss=' + JSON.stringify(missZh) + ' en-miss=' + JSON.stringify(missEn) + ' — cover it in the page copy or mark "gap": true'
    );
  } else {
    anchored += 1;
  }
}
if (anchored < MIN_ANCHORED) {
  anchorFails.push('anchored rows ' + anchored + ' < floor ' + MIN_ANCHORED + ' — copy coverage shrank');
}
if (staleGaps > 0) {
  console.log('note: ' + staleGaps + ' gap flags are now covered by copy — remove them');
}
if (anchorFails.length) {
  console.error('seo/keywords.json: rows not anchored to their rendered page copy:');
  for (const line of anchorFails) console.error('  - ' + line);
  process.exit(1);
}
console.log('SEO anchor OK: ' + anchored + ' anchored (floor ' + MIN_ANCHORED + '), ' + gaps + ' gap-acknowledged');
