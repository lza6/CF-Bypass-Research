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

// --- content anchor -------------------------------------------------------
// Every keyword row must anchor to its own page's copy:
//   - row.page resolves through PAGES to a page key (unknown page fails);
//   - page source = that page's zh+en Dict blocks + the shared meta block +
//     its components/pages/*.tsx component;
//   - every English word (len>=2) must appear on a word boundary;
//   - every zh token (len>=2, not pure digits) must appear as a substring,
//     and at least one such token must exist.
// placement stays free text and is NOT validated here.
const siteSrc = readFileSync('content/site.ts', 'utf8');
const pagesBlock = siteSrc.match(/export const PAGES[^]*?\n\};/);
if (!pagesBlock) {
  console.error('seo/keywords.json: cannot locate PAGES in content/site.ts');
  process.exit(1);
}
const pathToKey = new Map();
for (const m of pagesBlock[0].matchAll(/(\w+):\s*\{\s*zh:\s*"([^"]+)",\s*en:\s*"([^"]+)"/g)) {
  pathToKey.set(m[2], m[1]);
  pathToKey.set(m[3], m[1]);
}
const zhStart = siteSrc.indexOf('const zh: Dict = {');
const enStart = siteSrc.indexOf('const en: Dict = {');
const dictEnd = siteSrc.indexOf('export const DICT');
const zhDict = siteSrc.slice(zhStart, enStart);
const enDict = siteSrc.slice(enStart, dictEnd);
const sliceTop = (dict, key) => {
  const i = dict.indexOf(`\n  ${key}: {`);
  if (i < 0) return '';
  const next = dict.slice(i + 10).search(/\n  [a-zA-Z]+: \{/);
  return dict.slice(i, next < 0 ? dict.length : i + 10 + next);
};
const metaBlock = sliceTop(zhDict, 'meta') + '\n' + sliceTop(enDict, 'meta');
const COMPONENTS = { home: 'Home', how: 'How', benchmarks: 'Benchmarks', docs: 'Docs', security: 'Security', changelog: 'Changelog', styleguide: 'Styleguide' };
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
for (const row of data.rows) {
  const key = pathToKey.get(row.page);
  const componentPath = key && COMPONENTS[key] ? `components/pages/${COMPONENTS[key]}.tsx` : null;
  if (!componentPath || !existsSync(componentPath)) {
    anchorFails.push(`${row.zh} / ${row.en}: unknown page ${row.page}`);
    continue;
  }
  const pageSrc = (
    metaBlock +
    '\n' +
    sliceTop(zhDict, key) +
    '\n' +
    sliceTop(enDict, key) +
    '\n' +
    readFileSync(componentPath, 'utf8')
  ).toLowerCase();
  const enWords = (row.en.toLowerCase().match(/[a-z0-9_]+/g) ?? []).filter((w) => w.length >= 2);
  const missEn = enWords.filter((w) => !hasWord(pageSrc, w));
  const zhTokens = String(row.zh).split(/\s+/).filter((t) => t.length >= 2 && !/^\d+$/.test(t));
  const missZh = zhTokens.filter((t) => !pageSrc.includes(t.toLowerCase()));
  if (missEn.length || missZh.length || zhTokens.length === 0) {
    anchorFails.push(`${row.zh} / ${row.en} (${row.page}): en-miss=${JSON.stringify(missEn)} zh-miss=${JSON.stringify(missZh)}`);
  }
}
if (anchorFails.length) {
  console.error('seo/keywords.json: rows not anchored to their page copy:');
  for (const line of anchorFails) console.error('  - ' + line);
  process.exit(1);
}
