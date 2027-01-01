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
// For each row: load the exported HTML at out/<row.page>index.html (requires
// a build — CI runs this step after Build), keep the <body> and strip scripts,
// styles and tags (so <head>/meta, source code and class names cannot satisfy
// the check), lower-case the text, then require:
//   - every English word (len>=2) on a word boundary,
//   - every zh token (len>=2, not purely numeric) as a substring — at least
//     one such token must exist.
// Rows whose copy does not cover the target query yet must carry
// "gap": true; they are counted and reported so uncovered targets stay
// visible instead of being edited away to fit the checker.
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
for (const row of data.rows) {
  const file = outFileFor(row.page);
  if (!existsSync(file)) {
    anchorFails.push(row.zh + ' / ' + row.en + ': ' + file + ' missing (run npm run build first)');
    continue;
  }
  const text = visibleText(file);
  const enWords = (row.en.toLowerCase().match(/[a-z0-9_]+/g) ?? []).filter((w) => w.length >= 2);
  const missEn = enWords.filter((w) => !hasWord(text, w));
  const zhTokens = String(row.zh).split(/\s+/).filter((t) => t.length >= 2 && !/^\d+$/.test(t));
  const missZh = zhTokens.filter((t) => !text.includes(t.toLowerCase()));
  const ok = missEn.length === 0 && missZh.length === 0 && zhTokens.length > 0;
  if (row.gap === true) {
    gaps += 1;
    continue;
  }
  if (!ok) {
    anchorFails.push(
      row.zh + ' / ' + row.en + ' (' + row.page + '): en-miss=' + JSON.stringify(missEn) + ' zh-miss=' + JSON.stringify(missZh) + ' — cover it in the page copy or mark "gap": true'
    );
  } else {
    anchored += 1;
  }
}
if (anchorFails.length) {
  console.error('seo/keywords.json: rows not anchored to their rendered page copy:');
  for (const line of anchorFails) console.error('  - ' + line);
  process.exit(1);
}
console.log('SEO anchor OK: ' + anchored + ' anchored, ' + gaps + ' gap-acknowledged');
