import { test, expect } from "@playwright/test";

// Breakpoint regression matrix: the container must never be squeezed by
// same-name utility classes, and no page may overflow horizontally.
// Expected widths are derived from documentElement.clientWidth (what CSS
// percentages resolve against), not the requested viewport width, so the
// assertions stay correct if the runner ever shows classic scrollbars.
const WIDE_VIEWPORTS = [
  320, 360, 414, 768, 834, 901, 960, 1023, 1024, 1280, 1440,
];
const ROUTES = ["/", "/benchmarks/", "/en/"];

function expectedContainer(clientWidth: number): number {
  return Math.min(1120, clientWidth - (clientWidth <= 640 ? 28 : 40));
}

for (const width of WIDE_VIEWPORTS) {
  test(`${width}px: container width, header height, no overflow`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const route of ROUTES) {
      await page.goto(route, { waitUntil: "load" });
      const m = await page.evaluate(() => {
        const doc = document.documentElement;
        const inner = document.querySelector(".site-header__inner")!;
        const header = document.querySelector(".site-header")!;
        return {
          scrollWidth: doc.scrollWidth,
          clientWidth: doc.clientWidth,
          container: Math.round(inner.getBoundingClientRect().width),
          headerH: Math.round(header.getBoundingClientRect().height),
        };
      });
      expect(m.scrollWidth, `${route} overflow @${width}`).toBeLessThanOrEqual(
        m.clientWidth,
      );
      expect(m.container, `${route} container @${width}`).toBe(
        expectedContainer(m.clientWidth),
      );
      expect(m.headerH, `${route} header height @${width}`).toBeLessThanOrEqual(
        65,
      );
    }
  });
}

test("desktop nav links keep a 44px hit area", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/");
  const navHeights = await page.evaluate(() =>
    [...document.querySelectorAll(".site-nav a")].map((a) =>
      Math.round(a.getBoundingClientRect().height),
    ),
  );
  expect(navHeights.length).toBeGreaterThan(0);
  for (const h of navHeights) expect(h).toBeGreaterThanOrEqual(44);
});

test.describe("touch context (pointer: coarse)", () => {
  test.use({ hasTouch: true, viewport: { width: 360, height: 800 } });

  test("hamburger, menu items and footer links meet the tap-size convention", async ({
    page,
  }) => {
    await page.goto("/");
    // Guard: if hasTouch stops affecting the media query, this whole test
    // would silently test the mouse layout instead of the touch one.
    const coarse = await page.evaluate(
      () => matchMedia("(pointer: coarse)").matches,
    );
    expect(coarse).toBe(true);

    const summary = await page.evaluate(() => {
      const r = document
        .querySelector(".mobile-menu summary")!
        .getBoundingClientRect();
      return { w: Math.round(r.width), h: Math.round(r.height) };
    });
    expect(summary.w).toBeGreaterThanOrEqual(44);
    expect(summary.h).toBeGreaterThanOrEqual(44);

    await page.click("details.mobile-menu summary");
    const menuHeights = await page.evaluate(() =>
      [...document.querySelectorAll(".mobile-menu nav a")].map((a) =>
        Math.round(a.getBoundingClientRect().height),
      ),
    );
    expect(menuHeights.length).toBeGreaterThan(0);
    for (const h of menuHeights) expect(h).toBeGreaterThanOrEqual(44);

    // Footer links are secondary navigation; WCAG 2.2 AA (24px) applies, the
    // project convention asks for a comfortable 32px minimum on touch.
    const footerHeights = await page.evaluate(() =>
      [...document.querySelectorAll(".footer p a")].map((a) =>
        Math.round(a.getBoundingClientRect().height),
      ),
    );
    expect(footerHeights.length).toBeGreaterThan(0);
    for (const h of footerHeights) expect(h).toBeGreaterThanOrEqual(32);
  });
});

test("safe-area insets apply to body, sticky header and footer", async ({
  page,
  browserName,
}) => {
  test.skip(
    browserName !== "chromium",
    "CDP safe-area simulation is Chromium-only",
  );
  // env(safe-area-inset-*) is only non-zero with viewport-fit=cover and real
  // hardware; CDP lets us simulate the hardware half in CI.
  await page.setViewportSize({ width: 660, height: 360 });
  await page.goto("/", { waitUntil: "load" });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Emulation.setSafeAreaInsetsOverride", {
    insets: { top: 20, left: 47, bottom: 24, right: 47 },
  });
  const m = await page.evaluate(() => ({
    paddingLeft: getComputedStyle(document.body).paddingLeft,
    paddingRight: getComputedStyle(document.body).paddingRight,
    footerBottom: getComputedStyle(document.querySelector(".footer")!)
      .paddingBottom,
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(m.paddingLeft).toBe("47px");
  expect(m.paddingRight).toBe("47px");
  expect(m.footerBottom).toBe("72px"); // 48px + inset-bottom 24px
  expect(m.scrollWidth).toBeLessThanOrEqual(m.clientWidth);

  // The sticky header must pin below the top inset, not under the notch.
  await page.evaluate(() => window.scrollTo(0, 600));
  await page.waitForTimeout(120);
  const headerTop = await page.evaluate(() =>
    Math.round(
      document.querySelector(".site-header")!.getBoundingClientRect().top,
    ),
  );
  expect(headerTop).toBe(20);
});
