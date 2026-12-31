import { expect, test } from "@playwright/test";

test.describe("benchmark tabs (client view switcher)", () => {
  test("clicking a tab switches the panel and ARIA state", async ({ page }) => {
    await page.goto("/benchmarks/", { waitUntil: "networkidle" });
    const tablist = page.locator(".bench-tabs [role=tablist]");
    await expect(tablist).toBeVisible({ timeout: 8000 });
    const tabs = tablist.locator("[role=tab]");
    await expect(tabs).toHaveCount(2);
    await expect(tabs.nth(0)).toHaveAttribute("aria-selected", "true");
    await expect(tabs.nth(1)).toHaveAttribute("aria-selected", "false");

    const rows = page.locator(".bench-tabs [role=tabpanel] .bench-tabs__row");
    await expect(rows).toHaveCount(4);

    await tabs.nth(1).click();
    await expect(tabs.nth(1)).toHaveAttribute("aria-selected", "true");
    await expect(tabs.nth(0)).toHaveAttribute("aria-selected", "false");
    await expect(rows).toHaveCount(3);
    const panelId = await tabs.nth(1).getAttribute("aria-controls");
    expect(panelId, "active tab must control the rendered panel").toBeTruthy();
    await expect(page.locator(`[role=tabpanel][id="${panelId}"]`)).toBeVisible();
  });

  test("arrow / Home / End keys move between tabs", async ({ page }) => {
    await page.goto("/benchmarks/", { waitUntil: "networkidle" });
    const tabs = page.locator(".bench-tabs [role=tab]");
    await expect(tabs.nth(0)).toBeVisible({ timeout: 8000 });
    await tabs.nth(0).focus();

    await page.keyboard.press("ArrowRight");
    await expect(tabs.nth(1)).toBeFocused();
    await expect(tabs.nth(1)).toHaveAttribute("aria-selected", "true");

    await page.keyboard.press("ArrowRight");
    await expect(tabs.nth(0)).toBeFocused();
    await expect(tabs.nth(0)).toHaveAttribute("aria-selected", "true");

    await page.keyboard.press("End");
    await expect(tabs.nth(1)).toBeFocused();
    await page.keyboard.press("Home");
    await expect(tabs.nth(0)).toBeFocused();
  });

  test("without JavaScript the static chart fallback is still shown", async ({
    browser,
  }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto("/benchmarks/", { waitUntil: "load" });
    await expect(page.locator(".bench-tabs")).toHaveCount(0);
    await expect(page.locator("figure svg[role=img]").first()).toBeVisible();
    await context.close();
  });
});
