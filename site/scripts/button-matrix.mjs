// Button-level UI acceptance matrix: for every interactive control, click it,
// assert the state change, and keep a screenshot. Run against a local export:
//   node scripts/button-matrix.mjs [baseUrl]
// Defaults to http://127.0.0.1:3104 (spawned by this script from out/).
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const PORT = 3104;
const OWN_SERVER = !process.argv[2];
const BASE = process.argv[2] || `http://127.0.0.1:${PORT}`;
const STAMP = new Date().toISOString().slice(0, 10);
const REPO_ROOT = fileURLToPath(new URL('../../', import.meta.url));
const SHOTS = fileURLToPath(new URL(`../../plans/证据/button-matrix-${STAMP}`, import.meta.url));
const EVIDENCE = fileURLToPath(new URL(`../../evidence/button-matrix-${STAMP}.json`, import.meta.url));
mkdirSync(SHOTS, { recursive: true });
mkdirSync(dirname(EVIDENCE), { recursive: true });

let server = null;
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
if (OWN_SERVER) {
  server = spawn(process.execPath, ['scripts/serve-static.mjs', String(PORT), 'out'], { stdio: 'ignore' });
  for (let attempt = 0; attempt < 40; attempt += 1) {
    try {
      const probe = await fetch(`${BASE}/`);
      if (probe.status === 200) break;
    } catch {}
    await sleep(250);
  }
}

const results = [];
const failures = [];
let browser;

async function capture(page, name) {
  const filePath = resolve(SHOTS, `${name}.jpg`);
  await page.screenshot({ path: filePath, fullPage: false });
  return relative(REPO_ROOT, filePath).split('\\').join('/');
}

function record(control, ok, detail, screenshot) {
  results.push({ control, ok, detail, screenshot });
  if (!ok) failures.push(`${control}: ${detail}`);
}

try {
  browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || undefined,
  });
  // 1. Theme toggle: flips data-theme and persists after reload.
  {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
    const toggle = page.locator('button.icon-button[aria-pressed]').first();
    const before = await page.evaluate(() => document.documentElement.dataset.theme);
    await toggle.click();
    const after = await page.evaluate(() => document.documentElement.dataset.theme);
    await page.reload({ waitUntil: 'networkidle' });
    const persisted = await page.evaluate(() => document.documentElement.dataset.theme);
    record('theme-toggle', before !== after && persisted === after, `${before}->${after}, persisted=${persisted}`, await capture(page, 'theme-after-toggle'));
    await page.close();
  }

  // 2. Pipeline stepper: click selects the stage and syncs aria-pressed/list.
  {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
    const nodes = page.locator('.pipeline__node');
    await nodes.nth(4).click();
    const pressed = await nodes.nth(4).getAttribute('aria-pressed');
    const active = (await page.locator('.pipeline__item.is-active strong').innerText()).trim();
    const note = (await page.locator('.pipeline__note').innerText()).trim();
    record('pipeline-stepper', pressed === 'true' && active === 'Camoufox' && note.includes('Camoufox'), `pressed=${pressed} active=${active} note=${note}`, await capture(page, 'stepper-stage-5'));
    await page.close();
  }

  // 3. Challenge wall scene: control buttons drive the panel text.
  {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
    const wall = page.locator('[data-variant="wall"]');
    const buttons = wall.locator('.scene__controls button');
    const count = await buttons.count();
    const before = await wall.locator('.scene__panel').innerText();
    let allPressed = true;
    for (let index = 0; index < count; index += 1) {
      await buttons.nth(index).click();
      allPressed = allPressed && (await buttons.nth(index).getAttribute('aria-pressed')) === 'true';
    }
    const after = await wall.locator('.scene__panel').innerText();
    record('scene-wall', count === 3 && allPressed && after !== before, `buttons=${count} pressed=${allPressed}`, await capture(page, 'scene-wall-selected'));
    await page.close();
  }

  // 4. FAQ details open/close.
  {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
    const first = page.locator('.faq details').first();
    await first.locator('summary').click();
    const open = await first.getAttribute('open');
    const visible = await first.locator('div').first().isVisible();
    record('faq', open !== null && visible, `open=${open !== null} visible=${visible}`, await capture(page, 'faq-open'));
    await page.close();
  }

  // 5. Copy button: clipboard round-trip and 1.6s reset.
  {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    const page = await context.newPage();
    await page.goto(`${BASE}/docs/`, { waitUntil: 'networkidle' });
    const button = page.locator('.code__bar button').first();
    await button.click();
    // React updates the label on the next frame; wait for the state, don't race it.
    await page
      .waitForFunction(
        () => document.querySelector('.code__bar button')?.textContent?.includes('已复制'),
        { timeout: 3000 }
      )
      .catch(() => null);
    const copied = (await button.innerText()).includes('已复制');
    const clip = await page.evaluate(() => navigator.clipboard.readText());
    const hasSnippet = clip.includes('run.ps1');
    await page.waitForTimeout(1800);
    const reset = (await button.innerText()).trim() === '复制';
    record('copy-button', copied && hasSnippet && reset, `copied=${copied} snippet=${hasSnippet} reset=${reset}`, await capture(page, 'copy-copied'));
    await context.close();
  }

  // 6. Mobile menu at 390px.
  {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
    const details = page.locator('details.mobile-menu');
    await details.locator('summary').click();
    const open = await details.getAttribute('open');
    const links = await details.locator('nav a').count();
    record('mobile-menu', open !== null && links === 6, `open=${open !== null} links=${links}`, await capture(page, 'mobile-menu-open'));
    await page.close();
  }
} catch (error) {
  // 单个控件的 locator/等待失败不应吞掉前几个控件的结论：先记录，再照常落盘。
  failures.push(`exception: ${error && error.message ? error.message : String(error)}`);
} finally {
  if (browser) await browser.close();
  if (server) server.kill();
}

const report = {
  base: BASE,
  generatedAt: new Date().toISOString(),
  shots: relative(REPO_ROOT, SHOTS).split('\\').join('/'),
  controls: results,
  failures,
  ok: failures.length === 0,
};
writeFileSync(EVIDENCE, `${JSON.stringify(report, null, 2)}\n`);
console.log(`button-matrix: controls=${results.length} failures=${failures.length}`);
for (const failure of failures) console.error(`  FAIL ${failure}`);
process.exit(report.ok ? 0 : 1);
