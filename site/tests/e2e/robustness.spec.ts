import { test, expect } from "@playwright/test";
import { PAGES } from "../../content/site";

// Guards the three defects the 2026-12-12 architecture audit found on the live
// build: hidden SSR content, subpage H1s rendering like body text, and clipped
// scene labels on narrow static fallbacks.

test.describe("no-JS content visibility", () => {
  test.use({ javaScriptEnabled: false });

  test("capability cards become visible without JavaScript", async ({
    page,
  }) => {
    for (const route of ["/", "/how-it-works/"]) {
      await page.goto(route, { waitUntil: "domcontentloaded" });
      const cards = page.locator(".reveal");
      const count = await cards.count();
      expect(count, `${route}: no capability cards rendered`).toBeGreaterThan(
        0,
      );
      // Scroll-driven animation is CSS-only, so no-JS users still reveal the
      // cards by scrolling; the old motion version kept opacity:0 forever.
      for (let index = 0; index < count; index += 1) {
        await cards.nth(index).scrollIntoViewIfNeeded();
      }
      await page.waitForTimeout(400);
      const opacities = await cards.evaluateAll((elements) =>
        elements.map((element) => getComputedStyle(element).opacity),
      );
      expect(
        opacities.every((value) => Number(value) === 1),
        `${route}: hidden without JS: ${opacities.join(",")}`,
      ).toBe(true);
    }
  });
});

test("WCAG 1.4.12 text spacing does not cause horizontal overflow at 320px", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 720 });
  for (const route of ["/", "/benchmarks/"]) {
    await page.goto(route, { waitUntil: "networkidle" });
    await page.addStyleTag({
      content:
        "* { letter-spacing: 0.12em !important; word-spacing: 0.16em !important; line-height: 1.5 !important; } p { margin-bottom: 2em !important; }",
    });
    const overflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth + 1,
    );
    expect(overflow, `${route}: horizontal overflow with WCAG spacing`).toBe(
      false,
    );
  }
});

test("every route stays inside 320px", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  // Derive from the route manifest so a new page joins this gate automatically.
  const routes = [...new Set(Object.values(PAGES).flatMap((page) => [page.zh, page.en]))];
  for (const route of routes) {
    await page.goto(route, { waitUntil: "networkidle" });
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow, `${route}: horizontal overflow at 320px`).toBeLessThanOrEqual(1);
  }
});

test("200% root font size does not overflow the narrow layout", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  const routes = [...new Set(Object.values(PAGES).flatMap((page) => [page.zh, page.en]))];
  for (const route of routes) {
    await page.goto(route, { waitUntil: "networkidle" });
    await page.addStyleTag({ content: "html { font-size: 32px; }" });
    const applied = await page.evaluate(
      () => getComputedStyle(document.documentElement).fontSize,
    );
    // Guard the guard: :root rules would outrank `html` and silently no-op it.
    expect(applied, `${route}: injected font size did not apply`).toBe("32px");
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow, `${route}: overflow at 200% font size`).toBeLessThanOrEqual(1);
  }
});

test("reveal blocks render when printing", async ({ page }) => {
  await page.emulateMedia({ media: "print" });
  await page.goto("/");
  const cards = page.locator(".reveal");
  const count = await cards.count();
  expect(count).toBeGreaterThan(0);
  const opacities = await cards.evaluateAll((elements) =>
    elements.map((element) => getComputedStyle(element).opacity),
  );
  expect(opacities.every((value) => Number(value) === 1)).toBe(true);
});

test("subpage h1 is larger than body text", async ({ page }) => {
  await page.goto("/benchmarks/");
  const sizes = await page.evaluate(() => {
    const h1 = document.querySelector("main h1");
    const lede = document.querySelector(".section__head p");
    const parse = (element: Element | null) =>
      element ? Number.parseFloat(getComputedStyle(element).fontSize) : null;
    return { h1: parse(h1), body: parse(lede) };
  });
  expect(sizes.h1).not.toBeNull();
  expect(sizes.body).not.toBeNull();
  expect(sizes.h1 as number).toBeGreaterThanOrEqual(28);
  expect(sizes.h1 as number).toBeGreaterThan(sizes.body as number);
});

test.describe("static scene fallback", () => {
  test.use({ reducedMotion: "reduce" });

  test("no visible overlay labels that could clip at 320", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 720 });
    await page.goto("/");
    const visible = await page.locator(".scene__label").evaluateAll(
      (elements) =>
        elements.filter((element) => {
          const rect = element.getBoundingClientRect();
          return getComputedStyle(element).display !== "none" && rect.width > 0;
        }).length,
    );
    expect(visible).toBe(0);
  });
});

test("metric date is never broken across lines", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const date = page.locator(".metric__note .nowrap").first();
  await expect(date).toHaveCount(1);
  const height = await date.evaluate(
    (element) => element.getBoundingClientRect().height,
  );
  expect(height).toBeLessThan(22);
});
