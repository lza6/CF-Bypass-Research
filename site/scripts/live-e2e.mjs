// Live acceptance for the deployed public site (post-deploy, real browser).
// Usage: node scripts/live-e2e.mjs [baseUrl] [jsonOut] [shotDir]
// Exit code 1 when any route, axe run, interaction or viewport check fails.
import { chromium } from '@playwright/test';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAW_BASE = process.argv[2] || 'https://lza6.github.io/CF-Bypass-Research';
const BASE = `${RAW_BASE.replace(/\/$/, '')}/`;
const REPO_ROOT = fileURLToPath(new URL('../../', import.meta.url));
const TODAY = new Date().toISOString().slice(0, 10);
const JSON_OUT = process.argv[3]
  ? resolve(process.argv[3])
  : fileURLToPath(new URL(`../../evidence/live-e2e-${TODAY}.json`, import.meta.url));
const SHOT_DIR = process.argv[4]
  ? resolve(process.argv[4])
  : fileURLToPath(new URL(`../../plans/证据/live-e2e-${TODAY}`, import.meta.url));
mkdirSync(SHOT_DIR, { recursive: true });
mkdirSync(dirname(JSON_OUT), { recursive: true });

const ROUTES = [
  '/',
  '/how-it-works/',
  '/benchmarks/',
  '/docs/',
  '/security/',
  '/changelog/',
  '/styleguide/',
  '/en/',
  '/en/how-it-works/',
  '/en/benchmarks/',
  '/en/docs/',
  '/en/security/',
  '/en/changelog/',
  '/en/styleguide/',
];
const VIEWPORT_ROUTES = ['/', '/en/', '/benchmarks/'];
const WIDTHS = [320, 360, 414, 640, 641, 768, 834, 901, 960, 1023, 1024, 1280, 1440];

const url = (path) => `${BASE}${path.replace(/^\//, '')}`;

// Node's fetch intermittently fails to connect to the Pages edge from some
// networks; retry plain link probes so a transient reset is not a site failure.
// The abort timeout is created per attempt: reusing one AbortSignal would leave
// attempts 2..n rejecting immediately after the first timeout fires it.
async function fetchWithRetry(target, timeoutMs = 0, attempts = 4) {
  let lastError;
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      const signal = timeoutMs ? AbortSignal.timeout(timeoutMs) : undefined;
      return await fetch(target, { signal });
    } catch (err) {
      lastError = err;
      await new Promise((resolve) => setTimeout(resolve, 800 * attempt));
    }
  }
  throw lastError;
}

const report = {
  base: BASE,
  generatedAt: new Date().toISOString(),
  routes: [],
  axe: [],
  interactions: {},
  viewports: [],
  reducedMotion: null,
  screenshots: [],
  failures: [],
};
const fail = (message) => {
  report.failures.push(message);
  console.error(`FAIL ${message}`);
};

const axeSource = readFileSync(
  fileURLToPath(new URL('../node_modules/axe-core/axe.min.js', import.meta.url)),
  'utf8'
);
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || undefined,
});

const consoleErrors = [];
try {
  // 1. Every route: zero runtime errors, one h1, canonical, axe violations.
  const context = await browser.newContext({
    viewport: { width: 1280, height: 900 },
  });
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], {
    origin: new URL(BASE).origin,
  });
  await context.addInitScript({ content: axeSource });
  const page = await context.newPage();
  page.on('pageerror', (error) => consoleErrors.push(`pageerror: ${error.message}`));
  page.on('console', (message) => {
    if (message.type() === 'error') consoleErrors.push(`console: ${message.text()}`);
  });

  for (const route of ROUTES) {
    consoleErrors.length = 0;
    const entry = { route: url(route), ok: false };
    try {
      const response = await page.goto(url(route), { waitUntil: 'networkidle', timeout: 45_000 });
      entry.status = response ? response.status() : null;
      const h1 = await page.locator('h1').count();
      const canonical = await page.locator('link[rel="canonical"]').count();
      const axe = await page.evaluate(async () => {
        const result = await window.axe.run(document, {
          runOnly: {
            type: 'tag',
            values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'],
          },
        });
        return result.violations.map((violation) => ({
          id: violation.id,
          impact: violation.impact,
          nodes: violation.nodes.length,
        }));
      });
      const expectedCanonical = route.includes('styleguide') ? 0 : 1;
      entry.h1 = h1;
      entry.canonical = canonical;
      entry.axeViolations = axe;
      entry.consoleErrors = [...consoleErrors];
      entry.ok =
        entry.status === 200 &&
        h1 === 1 &&
        canonical === expectedCanonical &&
        axe.length === 0 &&
        consoleErrors.length === 0;
      if (!entry.ok) fail(`${route}: status=${entry.status} h1=${h1} canonical=${canonical}/${expectedCanonical} axe=${JSON.stringify(axe)} errors=${consoleErrors.length}`);
    } catch (error) {
      entry.error = String(error.message || error);
      fail(`${route}: ${entry.error}`);
    }
    report.axe.push({ route: entry.route, violations: entry.axeViolations ?? null });
    report.routes.push(entry);
  }

  // 2. Landing-page interactions on the deployed artifact.
  const i = report.interactions;
  const fetchStatus = async (href) => {
    try {
      const response = await fetchWithRetry(new URL(href, BASE), 10_000);
      return response.status;
    } catch {
      return null;
    }
  };
  try {
    await page.goto(url('/'), { waitUntil: 'networkidle', timeout: 45_000 });
    i.h1Em = (await page.locator('h1 em').first().innerText()).trim();
    i.h1EmOk = i.h1Em === 'Cloudflare 过盾';
    if (!i.h1EmOk) fail(`h1 em text is ${JSON.stringify(i.h1Em)}`);

    // Sub-path deployments (GitHub Pages project pages) break when a hand-written
    // href keeps the domain root; verify every nav link carries the prefix and
    // really lands on a 200 when clicked.
    const basePath = new URL(BASE).pathname.replace(/\/$/, '');
    i.navHrefs = await page
      .locator('.site-nav a')
      .evaluateAll((links) => links.map((link) => link.getAttribute('href')));
    i.navPrefixed = i.navHrefs.every((href) => href && href.startsWith(`${basePath}/`));
    if (!i.navPrefixed) fail(`nav hrefs not prefixed: ${JSON.stringify(i.navHrefs)}`);
    const iconHref = await page.locator('link[rel="icon"]').first().getAttribute('href');
    i.faviconHref = iconHref;
    i.faviconPrefixed =
      !!iconHref && new URL(iconHref, BASE).pathname.startsWith(`${basePath}/`);
    let faviconStatus = null;
    for (let attempt = 0; attempt < 5 && faviconStatus === null; attempt += 1) {
      try {
        const faviconResponse = iconHref ? await fetchWithRetry(new URL(iconHref, BASE)) : null;
        faviconStatus = faviconResponse ? faviconResponse.status : null;
      } catch {
        await page.waitForTimeout(400);
      }
    }
    i.faviconStatus = faviconStatus;
    i.faviconOk = faviconStatus === 200;
    if (!i.faviconPrefixed || !i.faviconOk) {
      fail(`favicon ${JSON.stringify(iconHref)} prefixed=${i.faviconPrefixed} status=${faviconStatus}`);
    }
    i.navClicks = [];
    for (const href of i.navHrefs) {
      if (!href) continue;
      await page.goto(url('/'), { waitUntil: 'networkidle', timeout: 45_000 });
      const link = page.locator(`.site-nav a[href="${href}"]`);
      if ((await link.count()) === 0) {
        i.navClicks.push({ href, status: null, ok: false });
        fail(`nav link disappeared: ${href}`);
        continue;
      }
      const responsePromise = page
        .waitForResponse((response) => response.request().isNavigationRequest(), {
          timeout: 15_000,
        })
        .catch(() => null);
      await link.click();
      const response = await responsePromise;
      const status = response ? response.status() : null;
      const ok = status === 200;
      i.navClicks.push({ href, status, ok });
      if (!ok) fail(`nav click ${href}: ${status}`);
    }
    i.navOk = i.navClicks.every((entry) => entry.ok);

    // 语言切换的目标由 usePathname() 拼出——静态扫描只能看到 SSR href，
    // 看不到水合后的值。真点一次，要求落到本地化 URL 且 200。
    await page.goto(`${BASE}docs/`, { waitUntil: 'networkidle', timeout: 45_000 });
    const langLink = page.locator('header a', { hasText: /^EN$/ }).first();
    i.langHref = await langLink.getAttribute('href');
    const langNav = page
      .waitForResponse((r) => r.request().isNavigationRequest(), { timeout: 15_000 })
      .catch(() => null);
    await langLink.click();
    const langResponse = await langNav;
    // waitForResponse 在响应头就返回，帧可能还没提交：等 URL 真正变更再读。
    await page
      .waitForURL((u) => u.pathname.includes(`${basePath}/en/docs/`), { timeout: 15_000 })
      .catch(() => {});
    i.langUrl = page.url();
    i.langStatus = langResponse ? langResponse.status() : null;
    i.langOk =
      i.langHref === `${basePath}/en/docs/` &&
      i.langUrl.includes(`${basePath}/en/docs/`) &&
      i.langStatus === 200;
    if (!i.langOk) {
      fail(`language toggle href=${i.langHref} landed=${i.langUrl} status=${i.langStatus}`);
    }
    await page.goto(url('/'), { waitUntil: 'networkidle', timeout: 45_000 });

    // 404 page: unknown paths must keep their recovery links inside the deploy
    // prefix (a root-absolute link here strands the user one segment up).
    const missingResponse = await page.goto(`${BASE}does-not-exist-check/`, {
      waitUntil: 'networkidle',
      timeout: 45_000,
    });
    i.notFoundStatus = missingResponse ? missingResponse.status() : null;
    i.notFoundHrefs = await page
      .locator('a[href^="/"]')
      .evaluateAll((links) => links.map((link) => link.getAttribute('href')));
    i.notFoundOk =
      i.notFoundStatus === 404 &&
      i.notFoundHrefs.length > 0 &&
      i.notFoundHrefs.every((href) => href && href.startsWith(`${basePath}/`));
    if (i.notFoundOk) {
      for (const href of i.notFoundHrefs) {
        const target = await fetchWithRetry(new URL(href, BASE)).catch(() => null);
        if (!target || target.status !== 200) {
          i.notFoundOk = false;
          fail(`404 page link ${href}: ${target ? target.status : 'network error'}`);
        }
      }
    }
    if (!i.notFoundOk) {
      fail(`404 page: status=${i.notFoundStatus} hrefs=${JSON.stringify(i.notFoundHrefs)}`);
    }
    await page.goto(url('/'), { waitUntil: 'networkidle', timeout: 45_000 });

    const nodes = page.locator('.pipeline__node');
    i.nodeCount = await nodes.count();
    i.initialPressed =
      (await nodes.first().getAttribute('aria-pressed')) === 'true';
    await nodes.nth(4).click();
    i.clickPressed = (await nodes.nth(4).getAttribute('aria-pressed')) === 'true';
    i.clickActive = (await page.locator('.pipeline__item.is-active strong').innerText()).trim();
    i.noteText = (await page.locator('.pipeline__note').innerText()).trim();
    i.clickOk =
      i.nodeCount === 8 &&
      i.initialPressed &&
      i.clickPressed &&
      i.clickActive === 'Camoufox' &&
      i.noteText.includes('Camoufox');
    if (!i.clickOk) fail('stepper click interaction failed');

    await nodes.nth(1).focus();
    await page.keyboard.press('Enter');
    i.keyPressed = (await nodes.nth(1).getAttribute('aria-pressed')) === 'true';
    i.keyActive = (await page.locator('.pipeline__item.is-active strong').innerText()).trim();
    i.keyOk = i.keyPressed && i.keyActive === 'Detect';
    if (!i.keyOk) fail('stepper keyboard interaction failed');

    const toggle = page.locator('button.icon-button[aria-pressed]').first();
    const before = await page.evaluate(() => document.documentElement.dataset.theme);
    await toggle.click();
    const after = await page.evaluate(() => document.documentElement.dataset.theme);
    await page.reload({ waitUntil: 'networkidle' });
    const persisted = await page.evaluate(() => document.documentElement.dataset.theme);
    i.themeOk = before !== after && persisted === after;
    if (!i.themeOk) fail(`theme toggle ${before}->${after}, persisted=${persisted}`);

    // Every remaining interactive control on the deployed artifact: copy,
    // FAQ, footer/CTA links, scene node, and the mobile menu. Local e2e asserts
    // the same behaviour, but the accepted evidence must come from the host that
    // users actually load.
    await page.goto(url('/docs/'), { waitUntil: 'networkidle', timeout: 45_000 });
    const copyButton = page.locator('.code__bar button').first();
    const expectedCopy = (
      await page.locator('.code pre').first().innerText()
    ).replace(/\r\n/g, '\n').trim();
    i.copyBefore = (await copyButton.innerText()).trim();
    await page.evaluate(() => navigator.clipboard.writeText('')).catch(() => {});
    await copyButton.click();
    await page
      .waitForFunction(
        () => {
          const button = document.querySelector('.code__bar button');
          return button && /已复制|Copied/.test(button.textContent || '');
        },
        undefined,
        { timeout: 5_000 }
      )
      .catch(() => {});
    i.copyAfter = (await copyButton.innerText()).trim();
    const clipboard = (
      await page.evaluate(() => navigator.clipboard.readText()).catch(() => '')
    ).replace(/\r\n/g, '\n').trim();
    i.copyOk =
      /复制|Copy/.test(i.copyBefore) &&
      /已复制|Copied/.test(i.copyAfter) &&
      clipboard === expectedCopy;
    if (!i.copyOk) {
      fail(`copy button before=${i.copyBefore} after=${i.copyAfter} clip=${clipboard.length}/${expectedCopy.length}`);
    }

    // BenchTabs (motion view switcher): the lazy chunk must arrive on the
    // deployed host and the second tab must really switch the panel content.
    await page.goto(url('/benchmarks/'), { waitUntil: 'networkidle', timeout: 45_000 });
    const benchTablist = page.locator('.bench-tabs [role=tablist]');
    await benchTablist
      .first()
      .waitFor({ state: 'visible', timeout: 10_000 })
      .catch(() => {});
    const bench = { visible: (await benchTablist.count()) > 0 };
    if (bench.visible) {
      const benchTabs = benchTablist.locator('[role=tab]');
      bench.count = await benchTabs.count();
      const firstPanelText = await page
        .locator('.bench-tabs [role=tabpanel]')
        .last()
        .innerText()
        .catch(() => '');
      await benchTabs.nth(1).click();
      // wait for the swap to settle: one panel left and its text differs
      await page
        .waitForFunction(
          (first) => {
            const panels = document.querySelectorAll('.bench-tabs [role=tabpanel]');
            return panels.length === 1 && (panels[0].innerText || '').trim() !== first;
          },
          firstPanelText.trim(),
          { timeout: 8_000 }
        )
        .catch(() => {});
      const benchPanelText = await page
        .locator('.bench-tabs [role=tabpanel]')
        .last()
        .innerText()
        .catch(() => '');
      bench.switched = benchPanelText.length > 0 && benchPanelText !== firstPanelText;
      bench.ariaSelected = await benchTabs.nth(1).getAttribute('aria-selected');
    }
    i.benchTabs = bench;
    i.benchTabsOk =
      bench.visible === true && bench.count === 2 && bench.switched === true && bench.ariaSelected === 'true';
    if (!i.benchTabsOk) fail(`bench tabs ${JSON.stringify(bench)}`);

    const relatedLinks = page.locator('.related__list a');
    i.relatedCount = await relatedLinks.count();
    i.relatedOk = i.relatedCount === 3;
    if (!i.relatedOk) fail(`related links on /benchmarks/: ${i.relatedCount}`);

    await page.goto(url('/'), { waitUntil: 'networkidle', timeout: 45_000 });
    const faq = page.locator('.faq details').first();
    await faq.locator('summary').click();
    i.faqOpened = await faq.evaluate((details) => details.open);
    await faq.locator('summary').click();
    i.faqClosed = !(await faq.evaluate((details) => details.open));
    i.faqOk = i.faqOpened && i.faqClosed;
    if (!i.faqOk) fail(`FAQ open=${i.faqOpened} close=${i.faqClosed}`);

    const footerHrefs = await page
      .locator('.footer a[href^="/"]:not([href^="//"])')
      .evaluateAll((links) => links.map((link) => link.getAttribute('href')));
    i.footerHrefs = footerHrefs;
    i.footerPrefixed =
      footerHrefs.length > 0 &&
      footerHrefs.every(
        (href) =>
          href &&
          href.startsWith(`${basePath}/`) &&
          new URL(href, BASE).origin === new URL(BASE).origin,
      );
    i.footerOk = i.footerPrefixed;
    for (const href of footerHrefs) {
      const status = await fetchStatus(href);
      if (status !== 200) {
        i.footerOk = false;
        fail(`footer link ${href}: ${status}`);
      }
    }
    if (!i.footerPrefixed) fail(`footer hrefs not prefixed: ${JSON.stringify(footerHrefs)}`);

    const ctaHrefs = await page
      .locator('.hero__actions a[href^="/"]:not([href^="//"])')
      .evaluateAll((links) => links.map((link) => link.getAttribute('href')));
    i.ctaHrefs = ctaHrefs;
    i.ctaOk =
      ctaHrefs.length >= 2 &&
      ctaHrefs.every(
        (href) =>
          href &&
          href.startsWith(`${basePath}/`) &&
          new URL(href, BASE).origin === new URL(BASE).origin,
      );
    for (const href of ctaHrefs) {
      const status = await fetchStatus(href);
      if (status !== 200) {
        i.ctaOk = false;
        fail(`CTA link ${href}: ${status}`);
      }
    }
    if (!i.ctaOk) fail(`CTA hrefs: ${JSON.stringify(ctaHrefs)}`);

    const sceneButtons = page.locator('.scene__controls button');
    const scenePanel = page.locator('.scene__panel').first();
    i.sceneInitial = (await sceneButtons.first().getAttribute('aria-pressed')) === 'true';
    i.sceneBefore = (await scenePanel.innerText()).trim();
    await sceneButtons.nth(1).click();
    i.scenePressed = (await sceneButtons.nth(1).getAttribute('aria-pressed')) === 'true';
    i.scenePanel = (await scenePanel.innerText()).trim();
    i.sceneOk =
      i.sceneInitial &&
      i.scenePressed &&
      i.scenePanel.length > 0 &&
      i.scenePanel !== i.sceneBefore;
    if (!i.sceneOk) {
      fail(`scene control initial=${i.sceneInitial} pressed=${i.scenePressed} panelChanged=${i.scenePanel !== i.sceneBefore}`);
    }

    {
      const mobile = await browser.newContext({ viewport: { width: 360, height: 800 } });
      const mobilePage = await mobile.newPage();
      await mobilePage.goto(url('/'), { waitUntil: 'networkidle', timeout: 45_000 });
      const menu = mobilePage.locator('details.mobile-menu');
      // Route identity ignores the fragment and trailing slash: a nav link that
      // only differs from the current page by "#section" is not a navigation.
      const routeKey = (href) => {
        const resolved = new URL(href, BASE);
        return resolved.origin + resolved.pathname.replace(/\/+$/, '');
      };
      const startKey = routeKey(mobilePage.url());
      await menu.locator('summary').click();
      i.menuOpen = await menu.evaluate((details) => details.open);
      // Pick the first nav link whose route differs from the current page
      // instead of trusting aria-current or link order: the first item is Home,
      // which is where this context already is, so waiting for it landed on a
      // trivially-satisfied URL and proved nothing.
      const menuHrefs = await menu
        .locator('nav a')
        .evaluateAll((links) => links.map((link) => link.getAttribute('href')));
      const otherIndex = menuHrefs.findIndex((href) => href && routeKey(href) !== startKey);
      const menuHref = otherIndex >= 0 ? menuHrefs[otherIndex] : null;
      const menuTarget = menuHref ? routeKey(menuHref) : null;
      if (!menuHref) {
        fail(`mobile menu has no non-current route link: ${JSON.stringify(menuHrefs)}`);
      } else {
        await menu.locator('nav a').nth(otherIndex).click();
        await mobilePage
          .waitForURL((target) => routeKey(target.href) === menuTarget, { timeout: 15_000 })
          .catch(() => {});
        i.menuHref = menuHref;
        i.menuStatus = await fetchStatus(menuHref);
        i.menuLanded = routeKey(mobilePage.url()) === menuTarget;
        i.menuIsOtherRoute = menuTarget !== startKey;
        i.menuOk =
          i.menuOpen &&
          i.menuIsOtherRoute &&
          menuHref.startsWith(`${basePath}/`) &&
          i.menuStatus === 200 &&
          i.menuLanded;
        if (!i.menuOk) {
          fail(`mobile menu open=${i.menuOpen} otherRoute=${i.menuIsOtherRoute} href=${menuHref} status=${i.menuStatus} landed=${i.menuLanded}`);
        }
      }
      await mobile.close();
    }

    for (const shot of [
      { name: 'live-e2e-1024-dark-home.jpg', width: 1024, height: 900, light: false },
      { name: 'live-e2e-320-light-home.jpg', width: 320, height: 720, light: true },
    ]) {
      const theme = shot.light ? 'light' : 'dark';
      // ThemeScript reads localStorage before prefers-color-scheme, so pin the
      // stored theme and verify the rendered one instead of trusting emulateMedia.
      const shotContext = await browser.newContext({
        viewport: { width: shot.width, height: shot.height },
        colorScheme: theme,
      });
      try {
        await shotContext.addInitScript((value) => {
          try {
            localStorage.setItem('cf-theme', value);
          } catch {}
        }, theme);
        const shotPage = await shotContext.newPage();
        await shotPage.goto(url('/'), { waitUntil: 'networkidle' });
        await shotPage.waitForTimeout(1000);
        const actual = await shotPage.evaluate(() => document.documentElement.dataset.theme);
        if (actual !== theme) {
          fail(`screenshot ${shot.name}: theme is ${actual}, expected ${theme}`);
        } else {
          const path = resolve(SHOT_DIR, shot.name);
          await shotPage.screenshot({ path, fullPage: false });
          report.screenshots.push(relative(REPO_ROOT, path).split('\\').join('/'));
        }
      } catch (error) {
        fail(`screenshot ${shot.name}: ${error.message || error}`);
      } finally {
        await shotContext.close();
      }
    }

    // 3. Viewport matrix: no horizontal overflow, container width, header height.
    for (const width of WIDTHS) {
      for (const route of VIEWPORT_ROUTES) {
        await page.setViewportSize({ width, height: 900 });
        await page.goto(url(route), { waitUntil: 'networkidle', timeout: 45_000 });
        const metrics = await page.evaluate(() => {
          const doc = document.documentElement;
          const inner = document.querySelector('.site-header__inner');
          const cw = doc.clientWidth;
          return {
            cw,
            scrollWidth: doc.scrollWidth,
            containerWidth: inner ? inner.getBoundingClientRect().width : null,
            expected: cw <= 640 ? cw - 28 : Math.min(1120, cw - 40),
            headerHeight: inner ? inner.getBoundingClientRect().height : null,
          };
        });
        const overflow = metrics.scrollWidth > metrics.cw + 1;
        const containerOk =
          metrics.containerWidth !== null &&
          Math.abs(metrics.containerWidth - metrics.expected) <= 1.5;
        const headerOk = width < 901 || (metrics.headerHeight !== null && Math.abs(metrics.headerHeight - 64) <= 0.5);
        const ok = !overflow && containerOk && headerOk;
        report.viewports.push({ width, route: url(route), ...metrics, ok });
        if (!ok) fail(`viewport ${width} ${route}: overflow=${overflow} container=${metrics.containerWidth}/${metrics.expected} header=${metrics.headerHeight}`);
      }
    }
  } catch (error) {
    fail(`interactions: ${error.message || error}`);
  }
  await context.close();

  // 4. Reduced motion: no canvas, transitions effectively disabled.
  try {
    const context = await browser.newContext({
      viewport: { width: 1024, height: 900 },
      reducedMotion: 'reduce',
    });
    const page = await context.newPage();
    await page.goto(url('/'), { waitUntil: 'networkidle', timeout: 45_000 });
    const canvas = await page.locator('canvas').count();
    const slow = await page.evaluate(() =>
      [...document.querySelectorAll('body *')]
        .map((element) => parseFloat(getComputedStyle(element).transitionDuration) || 0)
        .filter((seconds) => seconds > 0.001)
    );
    report.reducedMotion = { canvas, slowTransitions: slow.length, ok: canvas === 0 && slow.length === 0 };
    if (!report.reducedMotion.ok) fail(`reduced-motion: canvas=${canvas} slow=${slow.length}`);
    await context.close();
  } catch (error) {
    fail(`reduced-motion: ${error.message || error}`);
  }
} finally {
  await browser.close();
}

report.ok = report.failures.length === 0;
writeFileSync(JSON_OUT, `${JSON.stringify(report, null, 2)}\n`);
console.log(
  `live-e2e: routes=${report.routes.length} axe-violations=${report.axe.reduce((n, entry) => n + (entry.violations?.length ?? 0), 0)} viewports=${report.viewports.length} failures=${report.failures.length}`
);
console.log(`evidence: ${JSON_OUT}`);
process.exit(report.ok ? 0 : 1);
