// 线上站点截图验收（部署后）：首页 / 中文 changelog / 英文 changelog，双视口双主题。
// 用法：node scripts/live-shots.mjs [baseUrl] [outDir]
import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const BASE = (process.argv[2] || 'https://lza6.github.io/CF-Bypass-Research').replace(/\/$/, '');
const OUT = process.argv[3] || fileURLToPath(new URL('../../plans/证据/site-6.8.1', import.meta.url));
mkdirSync(OUT, { recursive: true });

const PAGES = [
  { name: 'home', path: '/' },
  { name: 'changelog', path: '/changelog/' },
  { name: 'en-changelog', path: '/en/changelog/' },
];
const VIEWPORTS = [
  { name: '1024', width: 1024, height: 900 },
  { name: '320', width: 320, height: 720 },
];

const browser = await chromium.launch();
let failures = 0;
try {
  for (const vp of VIEWPORTS) {
    for (const sheet of ['dark', 'light']) {
      const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, colorScheme: sheet });
      try {
        const page = await context.newPage();
        for (const target of PAGES) {
          const url = BASE + target.path;
          let status = 0, overflow = null, hasVersion = null, file = null, ok = false, error = null;
          try {
            const resp = await page.goto(url, { waitUntil: 'networkidle', timeout: 60000 });
            status = resp?.status() ?? 0;
            overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
            hasVersion = await page.evaluate(() => document.body.innerText.includes('6.8.1'));
            const expectVersion = target.name !== 'home';
            ok = status === 200 && !overflow && (!expectVersion || hasVersion);
            const prefix = status === 200 ? 'live' : 'failed';
            file = join(OUT, `${prefix}-${vp.name}-${sheet}-${target.name}.jpg`);
            await page.screenshot({ path: file, fullPage: false, type: 'jpeg', quality: 80 });
          } catch (e) {
            error = String(e && e.message || e);
            ok = false;
          }
          if (!ok) failures += 1;
          console.log(JSON.stringify({ page: target.name, vp: vp.name, sheet, status, overflow, hasVersion, file, ok, error }));
        }
      } finally {
        await context.close();
      }
    }
  }
} finally {
  await browser.close();
}
console.log(`failures=${failures}`);
process.exit(failures === 0 ? 0 : 1);
