// Acceptance gate for the public site: evidence pointers must resolve, the
// summary verdict must be legal, and a "passed" overall requires the
// independent claude -p review to end in VERDICT: PASS. Run in site-ci so a
// dangling pointer or a self-declared pass cannot land silently.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const SUMMARY = process.env.ACCEPTANCE_SUMMARY || `${ROOT}evidence/site-acceptance.json`;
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

const TRACKS = ['gate', 'ui', 'realcalls', 'e2e', 'review'];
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

// Freshness: the summary must describe the site code that is actually in this
// checkout, not a previous batch. A stale summary used to pass because only
// pointer existence and VERDICT lines were checked.
function git(args) {
  return execFileSync('git', ['-C', ROOT, ...args], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  }).trim();
}
// Short and full forms of one commit are the same commit. Comparing the raw
// strings made a 7-char export_sha fail against a 40-char code_sha.
function fullSha(sha) {
  if (typeof sha !== 'string' || !/^[0-9a-f]{7,40}$/.test(sha)) return null;
  try {
    return git(['rev-parse', `${sha}^{commit}`]);
  } catch {
    return null;
  }
}
const PROD_PATHS = [
  'site/app',
  'site/components',
  'site/content',
  'site/data',
  'site/lib',
  'site/public',
  'site/scripts',
  'site/seo',
  'site/tests',
  'site/next.config.ts',
  'site/tsconfig.json',
  'site/postcss.config.mjs',
  'site/next-env.d.ts',
  'site/fonts',
  'site/package.json',
  'site/package-lock.json',
  'site/playwright.config.ts',
  'site/eslint.config.mjs',
  'site/lighthouserc.json',
  'site/lighthouserc.mobile.json',
];
const generatedAt = Date.parse(summary.generated_at || '');
if (!summary.generated_at || Number.isNaN(generatedAt)) {
  fail('generated_at is missing or invalid');
} else if (generatedAt > Date.now() + 86_400_000) {
  fail('generated_at is in the future');
}
if (typeof summary.code_sha !== 'string' || !/^[0-9a-f]{7,40}$/.test(summary.code_sha)) {
  fail('code_sha must be a git sha');
} else {
  try {
    git(['cat-file', '-e', `${summary.code_sha}^{commit}`]);
  } catch {
    fail(`checkout lacks code_sha history (needs fetch-depth covering ${summary.code_sha})`);
  }
  try {
    git(['merge-base', '--is-ancestor', summary.code_sha, 'HEAD']);
  } catch {
    fail(`code_sha ${summary.code_sha} is not an ancestor of HEAD`);
  }
  const codeFull = fullSha(summary.code_sha);
  const exportFull = fullSha(summary.export_sha);
  if (!exportFull || exportFull !== codeFull) {
    fail(`export_sha ${summary.export_sha} does not resolve to code_sha ${summary.code_sha}`);
  }
  try {
    const changed = git(['diff', '--name-only', `${summary.code_sha}..HEAD`, '--', ...PROD_PATHS]);
    if (changed) {
      const first = changed.split(String.fromCharCode(10)).slice(0, 5).join(', ');
      fail(`site production files changed after code_sha: ${first}`);
    }
    const dirty = git(['status', '--porcelain', '--', ...PROD_PATHS]);
    if (dirty) {
      const first = dirty.split(String.fromCharCode(10)).slice(0, 5).join(' | ');
      fail(`uncommitted site production changes: ${first}`);
    }
  } catch (error) {
    fail(`cannot diff/status production paths: ${error.message}`);
  }
  if (process.env.ACCEPTANCE_REQUIRE_MASTER === '1') {
    try {
      git(['merge-base', '--is-ancestor', summary.code_sha, 'origin/master']);
    } catch {
      fail(`code_sha ${summary.code_sha} is not on origin/master; acceptance must be merged first`);
    }
  }
  if (!Number.isNaN(generatedAt)) {
    try {
      const commitMs = Date.parse(git(['show', '-s', '--format=%cI', summary.code_sha]));
      // Allow 15 minutes of clock skew between the generating host and git.
      if (generatedAt + 900_000 < commitMs) fail('generated_at predates code_sha by more than 15m');
    } catch {
      fail('cannot read code_sha commit time');
    }
  }
}
if (!summary.deploy || !/^[0-9a-f]{7,40}$/.test(summary.deploy.gh_pages || '')) {
  fail('deploy.gh_pages must be a git sha');
} else {
  try {
    git(['cat-file', '-e', `${summary.deploy.gh_pages}^{commit}`]);
  } catch {
    fail(`checkout lacks the gh-pages ref for ${summary.deploy.gh_pages}; fetch origin gh-pages`);
  }
  // Bind the recorded deploy to the recorded export: deploy-gh-pages.ps1 writes
  // the subject "deploy: static export <sha>", so a summary naming a deploy that
  // does not correspond to its code_sha is caught here instead of only checking
  // that the commit object exists. A dirty-tree deploy fails: its bytes came
  // from somewhere HEAD does not contain.
  const deploySha = fullSha(summary.deploy.gh_pages);
  const exportSha = fullSha(summary.code_sha);
  if (!deploySha) {
    fail(`deploy.gh_pages ${summary.deploy.gh_pages} does not resolve to a commit`);
  } else {
    try {
      // \s*$ because the helper's trim is an implementation detail of git(),
      // not a guarantee this check should depend on.
      const subject = git(['show', '-s', '--format=%s', deploySha]);
      const record = /^deploy: static export ([0-9a-f]{7,40})(-dirty)?\s*$/.exec(subject);
      if (!record) {
        fail(`deploy.gh_pages subject "${subject}" is not a deploy record`);
      } else if (record[2]) {
        fail(`deploy.gh_pages was built from a dirty tree: "${subject}"`);
      } else if (!exportSha || !exportSha.startsWith(record[1])) {
        fail(`deploy.gh_pages subject "${subject}" does not name code_sha ${summary.code_sha}`);
      }
    } catch (error) {
      fail(`cannot read deploy.gh_pages subject: ${error.message}`);
    }
  }
}
if (!Number.isInteger(summary.tests?.e2e_local) || summary.tests.e2e_local < 1) {
  fail('tests.e2e_local must be a positive integer');
}
if (typeof summary.code_sha === 'string' && /^[0-9a-f]{7,40}$/.test(summary.code_sha)) {
  let facts;
  try {
    facts = JSON.parse(
      git(['show', `${summary.code_sha}:docs/facts.json`])
    );
    if (summary.facts?.python_tests !== facts.python_tests) {
      fail(`facts.python_tests ${summary.facts?.python_tests} != docs/facts.json@${summary.code_sha} ${facts.python_tests}`);
    }
  } catch (error) {
    fail(`cannot read docs/facts.json at code_sha: ${error.message}`);
  }
  // The page renders site/data/benchmarks.ts, not facts.json. Assert the
  // rendered number too so this gate alone cannot pass while /benchmarks
  // displays a count that contradicts the facts source.
  let benchmarks;
  try {
    benchmarks = git(['show', `${summary.code_sha}:site/data/benchmarks.ts`]);
  } catch (error) {
    fail(`cannot read site/data/benchmarks.ts at code_sha: ${error.message}`);
  }
  if (benchmarks && facts) {
    // Bound the lookup from this entry's `id:` to the `},`+`{` boundary that
    // starts the next entry, so a reformat (one entry per line) still reads this
    // entry's value and never a neighbouring benchmark's. An entry whose `value`
    // sits before its `id` is reported as unfindable instead of borrowing.
    const anchor = benchmarks.indexOf('id: "tests.python"');
    if (anchor < 0) {
      fail('cannot find id "tests.python" in site/data/benchmarks.ts at code_sha');
    } else {
      const after = benchmarks.slice(anchor);
      const stop = after.search(/\}\s*,\s*\{/);
      const block = stop < 0 ? after : after.slice(0, stop + 1);
      const rendered = block.match(/value:\s*(\d+)/);
      if (!rendered) {
        fail('cannot find tests.python value in site/data/benchmarks.ts at code_sha');
      } else if (Number(rendered[1]) !== facts.python_tests) {
        fail(`rendered tests.python ${rendered[1]} != docs/facts.json@${summary.code_sha} ${facts.python_tests}`);
      }
    }
  }
}
const reviewFull = fullSha(summary.tracks?.review?.covered_sha);
if (!reviewFull || reviewFull !== fullSha(summary.code_sha)) {
  fail('review.covered_sha must resolve to code_sha');
}

if (errors.length) {
  console.error('check-acceptance: FAIL');
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}
console.log(`check-acceptance OK: overall=${summary.overall}, tracks=${TRACKS.join('/')}`);
