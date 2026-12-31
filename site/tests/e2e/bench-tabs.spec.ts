import { expect, test } from "@playwright/test";
import { BENCHMARKS, formatValue } from "../../data/benchmarks";

const solveRow = BENCHMARKS.find((b) => b.id === "solve.cfsolve.same-site");
const pyTests = BENCHMARKS.find((b) => b.id === "tests.python");
if (!solveRow || !pyTests) throw new Error("benchmark fixture ids missing");

test.describe("benchmark tabs (client view switcher)", () => {
  test("clicking a tab switches the panel and ARIA state", async ({ page }) => {
    await page.goto("/benchmarks/", { waitUntil: "networkidle" });
    const tablist = page.locator(".bench-tabs [role=tablist]");
    await expect(tablist).toBeVisible({ timeout: 8000 });
    const tabs = tablist.locator("[role=tab]");
    await expect(tabs).toHaveCount(2);
    await expect(tabs.nth(0)).toHaveAttribute("aria-selected", "true");
    await expect(tabs.nth(1)).toHaveAttribute("aria-selected", "false");

    const panel = page.locator(".bench-tabs [role=tabpanel]");
    const rows = panel.locator(".bench-tabs__row");
    await expect(rows).toHaveCount(4);
    await expect(panel).toContainText(formatValue(solveRow, "zh"));

    // Ratio scale: the fastest row (0.55 s) fills the bar, the slow pair stays
    // small (0.55 / 18.43 ≈ 0.030) instead of a misleadingly long bar.
    const fillScale = async () =>
      page
        .locator(".bench-tabs [role=tabpanel] .bench-tabs__fill")
        .evaluateAll((elements) =>
          elements.map(
            (element) =>
              new DOMMatrixReadOnly(getComputedStyle(element).transform).a,
          ),
        );
    await expect
      .poll(async () => (await fillScale())[3] ?? 0, { timeout: 5000 })
      .toBeGreaterThan(0.95);
    const latencyScales = await fillScale();
    expect(latencyScales[0]).toBeLessThan(0.1);
    await expect(panel).toContainText("最快值");

    await tabs.nth(1).click();
    await expect(tabs.nth(1)).toHaveAttribute("aria-selected", "true");
    await expect(tabs.nth(0)).toHaveAttribute("aria-selected", "false");
    await expect(rows).toHaveCount(3);
    await expect(panel).toContainText(pyTests.label.zh);
    await expect(panel).toContainText(formatValue(pyTests, "zh"));
    // Log scale: 60 and 54 must stay readable around ~0.55 (log10 ratio) —
    // the old linear-to-max ramp crushed both into the same 5% stub.
    await expect
      .poll(async () => (await fillScale())[0] ?? 0, { timeout: 5000 })
      .toBeGreaterThan(0.95);
    await expect.poll(async () => (await fillScale()).length, { timeout: 5000 }).toBe(3);
    const scaleScales = await fillScale();
    expect(scaleScales[1]).toBeGreaterThan(0.4);
    expect(scaleScales[2]).toBeGreaterThan(0.4);
    await expect(panel).toContainText("log10");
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

  test("chunk fetch failure keeps the static chart fallback", async ({
    page,
  }) => {
    await page.goto("/benchmarks/", { waitUntil: "networkidle" });
    await expect(page.locator(".bench-tabs")).toBeVisible({ timeout: 8000 });
    // "bench-tabs__bars" exists only in the BenchTabs chunk (the shell chunk
    // carries just the console.warn text), so content is the reliable marker —
    // Next injects a <script> tag for async chunks, so document.scripts cannot
    // tell initial scripts from lazily-loaded ones.
    const chunkUrl = await page.evaluate(async () => {
      const urls = performance
        .getEntriesByType("resource")
        .map((entry) => entry.name);
      for (const url of urls) {
        if (!url.endsWith(".js")) continue;
        const text = await fetch(url)
          .then((response) => (response.ok ? response.text() : ""))
          .catch(() => "");
        if (text.includes("bench-tabs__bars")) return url;
      }
      return null;
    });
    expect(chunkUrl, "dynamic BenchTabs chunk must be discoverable").toBeTruthy();
    await page.route(chunkUrl as string, (route) => route.abort());
    await page.reload({ waitUntil: "networkidle" });
    await expect(page.locator(".bench-tabs")).toHaveCount(0);
    await expect(page.locator('figure svg[role="img"]').first()).toBeVisible();
  });
});

test.describe("benchmark tabs without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("static chart fallback is still shown", async ({ page }) => {
    await page.goto("/benchmarks/", { waitUntil: "load" });
    await expect(page.locator(".bench-tabs")).toHaveCount(0);
    const figure = page
      .locator("figure", { has: page.locator('svg[role="img"]') })
      .first();
    await expect(figure).toBeVisible();
    await expect(figure.locator("figcaption")).toHaveText(
      "求解延迟（秒，数值越低越好）",
    );
    await expect(figure.locator("svg")).toContainText("18.43 s");
  });
});
