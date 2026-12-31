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

// Content anchor: a row must point at copy that actually exists. All words of
// the English phrase must appear in the page corpus, and at least one zh token
// too. components/three is skipped — its strings are canvas labels, not copy.
// This is the gate that would have caught the 2026-12-31 rows whose pages never
// mentioned the term (placement fiction).
const corpusFiles = [];
const walk = (dir) => {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) {
      if (p.replace(/\\/g, '/').includes('components/three')) continue;
      walk(p);
    } else if (/\.(ts|tsx)$/.test(name)) corpusFiles.push(p);
  }
};
for (const dir of ['content', 'components', 'app']) if (existsSync(dir)) walk(dir);
const corpus = corpusFiles.map((f) => readFileSync(f, 'utf8')).join('\n').toLowerCase();
const anchorFails = [];
for (const row of data.rows) {
  const enWords = (row.en.toLowerCase().match(/[a-z0-9_]+/g) ?? []).filter((w) => w.length >= 2);
  const enMissing = enWords.filter((w) => !corpus.includes(w));
  const zhHit = String(row.zh)
    .split(/\s+/)
    .filter(Boolean)
    .some((t) => corpus.includes(t.toLowerCase()));
  if (enMissing.length || !zhHit) {
    anchorFails.push(`${row.zh} / ${row.en} (${row.page}): en-missing=${JSON.stringify(enMissing)} zhHit=${zhHit}`);
  }
}
if (anchorFails.length) {
  console.error('seo/keywords.json: rows whose page copy never mentions the term:');
  for (const line of anchorFails) console.error('  - ' + line);
  process.exit(1);
}
