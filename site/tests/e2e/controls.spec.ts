import { expect, test } from "@playwright/test";

const SHOT = "../plans/证据/site-v2";

test.describe("control matrix", () => {
  test("wall scene selection drives the equivalence table and panel", async ({
    page,
  }) => {
    await page.goto("/", { waitUntil: "networkidle" });
    const wall = page.locator('[data-variant="wall"]');
    const buttons = wall.locator(".scene__controls button");
    await expect(buttons).toHaveCount(3);
    const rows = page.locator(".pipeline__extra tbody tr");
    await expect(rows).toHaveCount(3);
    await expect(rows.first()).toHaveAttribute("aria-current", "true");

    await buttons.nth(2).click();
    await expect(buttons.nth(2)).toHaveAttribute("aria-pressed", "true", {
      timeout: 5000,
    });
    await expect(rows.nth(2)).toHaveAttribute("aria-current", "true");
    await expect(rows.first()).not.toHaveAttribute("aria-current", "true");
    await page.screenshot({ path: `${SHOT}/matrix-wall-link.jpg` });
  });

  test("cross-page links land on their targets", async ({ page }) => {
    const cases = [
      ["/docs/", "各方法的实测延迟数据", "/benchmarks/"],
      ["/en/security/", "Integration and auth docs", "/en/docs/"],
      ["/benchmarks/", "机制与局限说明", "/how-it-works/"],
    ];
    for (const [from, text, target] of cases) {
      await page.goto(from, { waitUntil: "networkidle" });
      await page.locator("a", { hasText: text }).first().click();
      await page.waitForLoadState("networkidle");
      expect(new URL(page.url()).pathname).toBe(target);
    }
  });

  test("copy button reports failure instead of staying silent", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, "clipboard", { value: undefined });
      document.execCommand = () => false;
    });
    await page.goto("/docs/", { waitUntil: "networkidle" });
    const button = page.locator(".code__bar button").first();
    await expect(button).toHaveText("复制");
    await button.click();
    await expect(button).toHaveText("复制失败");
    await expect(button).toHaveText("复制", { timeout: 4000 });
  });

  test("declared keyword rows are carried by real page content", async ({
    page,
  }) => {
    await page.goto("/how-it-works/", { waitUntil: "networkidle" });
    for (const term of [
      "bot management",
      "puppeteer",
      "nodriver",
      "curl_cffi",
      "JA3",
    ]) {
      await expect(page.locator("body")).toContainText(term);
    }
    await page.goto("/docs/", { waitUntil: "networkidle" });
    await expect(page.locator("body")).toContainText("cf_clearance");
    await page.goto("/", { waitUntil: "networkidle" });
    await expect(page.locator(".faq details")).toHaveCount(8);
    await expect(page.locator("body")).toContainText("ScraperAPI");
  });

  test("skip link first and controls survive a theme switch", async ({
    page,
  }) => {
    await page.goto("/", { waitUntil: "networkidle" });
    await page.keyboard.press("Tab");
    await expect(page.locator(".skip-link")).toBeFocused();
    const toggle = page.locator("button.icon-button[aria-pressed]").first();
    await toggle.click();
    const wallButtons = page.locator(
      '[data-variant="wall"] .scene__controls button',
    );
    await wallButtons.nth(1).click();
    await expect(wallButtons.nth(1)).toHaveAttribute("aria-pressed", "true", {
      timeout: 5000,
    });
    await page.screenshot({ path: `${SHOT}/matrix-theme-controls.jpg` });
  });
});
