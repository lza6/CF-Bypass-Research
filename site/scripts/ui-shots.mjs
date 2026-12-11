// UI screenshot acceptance for the public site.
// Captures every viewport x theme x key page plus the four interactive states
// that the e2e suite asserts behaviourally; the images are for human review.
// Usage: node scripts/ui-shots.mjs [baseUrl] [outDir]
// Requires a static server on baseUrl (default http://127.0.0.1:3100).
import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const BASE = process.argv[2] || 'http://127.0.0.1:3100';
// Resolve against this script so the output lands in the repo regardless of cwd.
const OUT = process.argv[3] || fileURLToPath(new URL('../../plans/证据/site-v2', import.meta.url));
mkdirSync(OUT, { recursive: true });

const VIEWPORTS = [
  { name: '320', width: 320, height: 720 },
  { name: '768', width: 768, height: 900 },
  { name: '1024', width: 1024, height: 900 },
  { name: '1440', width: 1440, height: 900 },
];
const PAGES = [
  { name: 'home', path: '/' },
  { name: 'benchmarks', path: '/benchmarks/' },
  { name: 'en', path: '/en/' },
];

const browser = await chromium.launch();
const shots = [];
let failures = 0;

async function shoot(page, file) {
  await page.waitForTimeout(220);
  await page.screenshot({ path: join(OUT, file), fullPage: true });
  shots.push(file);
}

for (const theme of ['dark', 'light']) {
  for (const vp of VIEWPORTS) {
    const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
    const page = await context.newPage();
    await page.addInitScript((t) => {
      try {
        localStorage.setItem('cf-theme', t);
      } catch {}
    }, theme);
    for (const p of PAGES) {
      await page.goto(BASE + p.path, { waitUntil: 'load' });
      await shoot(page, `${theme}-${vp.name}-${p.name}.png`);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth
      );
      if (overflow > 0) {
        failures += 1;
        console.error(`OVERFLOW ${theme} ${vp.name} ${p.name}: ${overflow}px`);
      }
    }
    await context.close();
  }
}

// Interactive states at 360px and 1024px (dark theme).
{
  const context = await browser.newContext({ viewport: { width: 360, height: 800 } });
  const page = await context.newPage();
  await page.goto(BASE + '/', { waitUntil: 'load' });
  await page.click('details.mobile-menu summary');
  await shoot(page, 'interact-360-menu-open.png');
  const innerLink = page.locator('.mobile-menu nav a').first();
  const linkText = await innerLink.textContent();
  await innerLink.click();
  await page.waitForLoadState('load');
  if (!(await page.locator('h1').count())) {
    failures += 1;
    console.error(`menu link "${linkText}" did not navigate to a page with an h1`);
  }
  await page.goto(BASE + '/', { waitUntil: 'load' });
  const sceneBtn = page.locator('.scene__controls button').nth(2);
  await sceneBtn.click();
  await shoot(page, 'interact-360-scene-selected.png');
  const pressed = await sceneBtn.evaluate((b) => b.getAttribute('aria-pressed'));
  if (pressed !== 'true') {
    failures += 1;
    console.error('scene button aria-pressed not updated');
  }
  const faq = page.locator('.faq details').first();
  if ((await faq.count()) > 0) {
    await faq.evaluate((d) => {
      d.open = true;
    });
    await shoot(page, 'interact-360-faq-open.png');
  }
  const themeBtn = page.locator('.header-actions button').first();
  await themeBtn.click();
  await shoot(page, 'interact-360-theme-toggled.png');
  const themeNow = await page.evaluate(() => document.documentElement.dataset.theme);
  if (!themeNow) {
    failures += 1;
    console.error('theme toggle did not set data-theme');
  }
  await context.close();
}

await browser.close();
console.log(`ui-shots: ${shots.length} images in ${OUT}, failures=${failures}`);
process.exit(failures ? 1 : 0);
