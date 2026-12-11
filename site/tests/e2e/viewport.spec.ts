import { test, expect } from "@playwright/test";

// Breakpoint regression matrix: the container must never be squeezed by
// same-name utility classes, and no page may overflow horizontally.
const WIDE_VIEWPORTS = [
  320, 360, 414, 768, 834, 901, 960, 1023, 1024, 1280, 1440,
];
const ROUTES = ["/", "/benchmarks/", "/en/"];

function expectedContainer(width: number): number {
  return Math.min(1120, width - (width <= 640 ? 28 : 40));
}

for (const width of WIDE_VIEWPORTS) {
  test(`${width}px: container width, header height, no overflow`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const route of ROUTES) {
      await page.goto(route, { waitUntil: "load" });
      const m = await page.evaluate(() => {
        const inner = document.querySelector(".site-header__inner")!;
        return {
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
          container: Math.round(inner.getBoundingClientRect().width),
          header: Math.round(inner.getBoundingClientRect().height),
        };
      });
      expect(m.scrollWidth, `${route} overflow @${width}`).toBe(m.innerWidth);
      expect(m.container, `${route} container @${width}`).toBe(
        expectedContainer(width),
      );
      expect(m.header, `${route} header height @${width}`).toBeLessThanOrEqual(
        65,
      );
    }
  });
}

test("touch targets meet the 44px convention where it applies", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/");
  const navHeights = await page.evaluate(() =>
    [...document.querySelectorAll(".site-nav a")].map((a) =>
      Math.round(a.getBoundingClientRect().height),
    ),
  );
  expect(navHeights.length).toBeGreaterThan(0);
  for (const h of navHeights) expect(h).toBeGreaterThanOrEqual(42);

  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/");
  await page.click("details.mobile-menu summary");
  const menuHeights = await page.evaluate(() =>
    [...document.querySelectorAll(".mobile-menu nav a")].map((a) =>
      Math.round(a.getBoundingClientRect().height),
    ),
  );
  expect(menuHeights.length).toBeGreaterThan(0);
  for (const h of menuHeights) expect(h).toBeGreaterThanOrEqual(44);

  // Footer links are secondary navigation; WCAG 2.2 AA (24px) applies, the
  // project convention asks for a comfortable 32px minimum on mobile.
  const footerHeights = await page.evaluate(() =>
    [...document.querySelectorAll(".footer p a")].map((a) =>
      Math.round(a.getBoundingClientRect().height),
    ),
  );
  expect(footerHeights.length).toBeGreaterThan(0);
  for (const h of footerHeights) expect(h).toBeGreaterThanOrEqual(32);

  const summary = await page.evaluate(() => {
    const r = document
      .querySelector(".mobile-menu summary")!
      .getBoundingClientRect();
    return { w: Math.round(r.width), h: Math.round(r.height) };
  });
  expect(summary.w).toBeGreaterThanOrEqual(44);
  expect(summary.h).toBeGreaterThanOrEqual(44);
});
