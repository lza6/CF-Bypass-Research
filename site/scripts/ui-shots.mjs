// UI screenshot acceptance for the public site.
// Captures every viewport x theme x key page plus the four interactive states
// that the e2e suite asserts behaviourally; the images are for human review.
// Usage: node scripts/ui-shots.mjs [baseUrl] [outDir]
// Requires a static server on baseUrl (default http://127.0.0.1:3100).
import { chromium } from '@playwright/test';
import { existsSync, mkdirSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const BASE = process.argv[2] || 'http://127.0.0.1:3100';
// Resolve against this script so the output lands in the repo regardless of cwd.
const OUT = process.argv[3] || fileURLToPath(new URL('../../plans/证据/site-v2-2026-12-14', import.meta.url));
mkdirSync(OUT, { recursive: true });

const VIEWPORTS = [
  { name: '320', width: 320, height: 720 },
  { name: '768', width: 768, height: 900 },
  { name: '1024', width: 1024, height: 900 },
  { name: '1440', width: 1440, height: 900 },
];
// Kept as plain data (Node 20 safe); the exported out/ tree is scanned below
// and any route missing from this table aborts the run instead of being silently
// skipped by the screenshot gate.
const PAGES = [
  { name: 'home', path: '/' },
  { name: 'how', path: '/how-it-works/' },
  { name: 'benchmarks', path: '/benchmarks/' },
  { name: 'docs', path: '/docs/' },
  { name: 'security', path: '/security/' },
  { name: 'changelog', path: '/changelog/' },
  { name: 'styleguide', path: '/styleguide/' },
  { name: 'en-home', path: '/en/' },
  { name: 'en-how', path: '/en/how-it-works/' },
  { name: 'en-benchmarks', path: '/en/benchmarks/' },
  { name: 'en-docs', path: '/en/docs/' },
  { name: 'en-security', path: '/en/security/' },
  { name: 'en-changelog', path: '/en/changelog/' },
  { name: 'en-styleguide', path: '/en/styleguide/' },
  // The export emits both the /404/ page and the /_not-found/ alias; the table
  // has to cover every exported index.html or the gate aborts.
  { name: '404', path: '/404/' },
  { name: 'not-found', path: '/_not-found/' },
];

function discoverRoutes(root) {
  const found = [];
  const walk = (dir, prefix) => {
    for (const name of readdirSync(dir)) {
      const full = join(dir, name);
      const stat = statSync(full);
      if (stat.isDirectory()) walk(full, `${prefix}${name}/`);
      else if (name === 'index.html') found.push(prefix || '/');
    }
  };
  if (existsSync(root)) walk(root, '/');
  return found;
}

const OUT_DIR = fileURLToPath(new URL('../out', import.meta.url));
const known = new Set(PAGES.map((page) => page.path));
const missing = discoverRoutes(OUT_DIR).filter((path) => !known.has(path));
if (missing.length) {
  console.error(`ui-shots: ${missing.length} exported route(s) missing from the screenshot table: ${missing.join(', ')}`);
  process.exit(1);
}

// Full-page captures are expensive (7000-9000px tall); keep them only where
// the whole document matters: the two extreme viewports for the home page,
// and the 1024 table page. Everything else is viewport-only.
// Full-page captures: every route at 1024 (the widest review surface), plus the
// two extreme home viewports. Other viewports stay viewport-only to keep the
// matrix light enough to review.
const FULLPAGE = (vpName, pageName) =>
  vpName === '1024' ||
  (pageName === 'home' && (vpName === '320' || vpName === '1440'));

const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || undefined,
});
const shots = [];
let failures = 0;

async function shoot(page, file, fullPage = false) {
  // 900ms clears the hero stagger (280ms delay + 480ms duration): capturing
  // mid-animation leaves the metrics row at opacity 0 because of `both` fill.
  await page.waitForTimeout(900);
  if (fullPage) {
    // Scroll-driven reveals (animation-timeline: view()) stay at their start
    // frame (opacity 0) for content outside the viewport, so a full-page
    // capture would show those blocks blank. Freeze them revealed for this
    // one shot — a real visitor scrolling sees the same end state.
    await page.addStyleTag({
      content:
        '.reveal{animation:none!important;opacity:1!important;transform:none!important}',
    });
    await page.waitForTimeout(60);
  }
  await page.screenshot({ path: join(OUT, file), fullPage, type: 'jpeg', quality: 85 });
  shots.push(file);
}

try {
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
        // Guard: if the theme bootstrap or storage key changes, a "light" shot
        // would silently duplicate the dark one. Refuse to record that.
        const applied = await page.evaluate(() => document.documentElement.dataset.theme);
        if (applied !== theme) {
          failures += 1;
          console.error(`THEME MISMATCH ${theme} ${vp.name} ${p.name}: got ${applied}`);
        }
        const h1Count = await page.locator('h1').count();
        if (h1Count !== 1) {
          failures += 1;
          console.error(`H1 COUNT ${theme} ${vp.name} ${p.name}: ${h1Count}`);
        }
        const full = FULLPAGE(vp.name, p.name);
        await shoot(page, `${theme}-${vp.name}-${p.name}-${full ? 'full' : 'vp'}.jpg`, full);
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

  // Interactive states: captured for human review only; behaviour is asserted
  // once, in tests/e2e/*.spec.ts (single source of truth).
  {
    const context = await browser.newContext({ viewport: { width: 360, height: 800 } });
    const page = await context.newPage();
    await page.goto(BASE + '/', { waitUntil: 'load' });
    // Stable selector by label instead of a hard-coded index.
    const sceneBtn = page.locator('.scene__controls button', { hasText: 'turnstile' }).first();
    if ((await sceneBtn.count()) > 0) {
      await sceneBtn.click();
      await shoot(page, 'interact-360-scene-selected.jpg');
    } else {
      console.error('SCENE BUTTON NOT FOUND (label turnstile)');
      failures += 1;
    }
    await page.click('details.mobile-menu summary');
    await shoot(page, 'interact-360-menu-open.jpg');
    // 关闭菜单再拍 FAQ：菜单浮层会盖住 FAQ；用真实点击展开并断言到 open 态。
    await page.evaluate(() => {
      document.querySelector('details.mobile-menu')?.removeAttribute('open');
    });
    const faq = page.locator('.faq details').first();
    if ((await faq.count()) > 0) {
      await faq.scrollIntoViewIfNeeded();
      await faq.locator('summary').click();
      if (!(await faq.evaluate((d) => d.open))) {
        console.error('FAQ DID NOT OPEN ON CLICK');
        failures += 1;
      }
      await shoot(page, 'interact-360-faq-open.jpg');
    }
    const themeBtn = page.locator('.header-actions button').first();
    await themeBtn.click();
    await shoot(page, 'interact-360-theme-toggled.jpg');
    await context.close();
  }
} finally {
  await browser.close();
  console.log(`ui-shots: ${shots.length} images in ${OUT}, failures=${failures}`);
}
process.exit(failures ? 1 : 0);
