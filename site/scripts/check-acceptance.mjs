// Acceptance gate for the public site: evidence pointers must resolve, the
// summary verdict must be legal, and a "passed" overall requires the
// independent claude -p review to end in VERDICT: PASS. Run in site-ci so a
// dangling pointer or a self-declared pass cannot land silently.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const SUMMARY = `${ROOT}evidence/site-acceptance.json`;
const errors = [];

function fail(msg) {
  errors.push(msg);
}

if (!existsSync(SUMMARY)) {
  console.error('check-acceptance: evidence/site-acceptance.json missing');
  process.exit(2);
}

const summary = JSON.parse(readFileSync(SUMMARY, 'utf8'));
if (summary.schema_version !== 1) fail(`schema_version must be 1, got ${summary.schema_version}`);
if (!['passed', 'partial', 'failed'].includes(summary.overall)) {
  fail(`overall must be passed|partial|failed, got ${summary.overall}`);
}

const TRACKS = ['gate', 'ui', 'e2e', 'review'];
for (const track of TRACKS) {
  const t = summary.tracks?.[track];
  if (!t) {
    fail(`track "${track}" missing`);
    continue;
  }
  if (!['passed', 'partial', 'failed', 'skipped', 'pending'].includes(t.status)) {
    fail(`track "${track}" has illegal status ${t.status}`);
  }
  const pointers = Array.isArray(t.evidence) ? t.evidence : [t.evidence];
  for (const pointer of pointers) {
    if (!pointer) {
      fail(`track "${track}" has an empty evidence pointer`);
      continue;
    }
    // A pending track may not have produced its evidence yet (e.g. the review
    // is still running); every other status must resolve.
    if (t.status !== 'pending' && !existsSync(ROOT + pointer)) {
      fail(`track "${track}" evidence not found: ${pointer}`);
    }
  }
}

const uiShots = summary.tracks?.ui?.screenshots;
if (uiShots) {
  const dir = ROOT + uiShots;
  if (!existsSync(dir)) fail(`screenshot dir not found: ${uiShots}`);
  else if (readdirSync(dir).filter((f) => /\.(jpg|png)$/.test(f)).length === 0) {
    fail(`screenshot dir empty: ${uiShots}`);
  }
}

if (summary.overall === 'passed') {
  const review = summary.tracks?.review;
  if (review?.status !== 'passed') fail('overall=passed but review track is not passed');
  const pointers = Array.isArray(review?.evidence) ? review.evidence : [review?.evidence];
  if (!pointers.length || pointers.some((p) => !p)) fail('overall=passed but review has no evidence pointers');
  for (const pointer of pointers) {
    const reviewPath = ROOT + pointer;
    if (!existsSync(reviewPath)) {
      fail(`review report not found: ${pointer}`);
      continue;
    }
    const text = readFileSync(reviewPath, 'utf8');
    if (!/^VERDICT:\s*PASS/m.test(text)) {
      fail(`review report lacks a line-start VERDICT: PASS (${pointer})`);
    }
  }
}

if (errors.length) {
  console.error('check-acceptance: FAIL');
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}
console.log(`check-acceptance OK: overall=${summary.overall}, tracks=${TRACKS.join('/')}`);
