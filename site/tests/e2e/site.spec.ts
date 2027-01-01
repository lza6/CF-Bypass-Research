import { test, expect } from "@playwright/test";

declare global {
  interface Window {
    __cls: number;
    __CF_SCENE_METRICS?: boolean;
    __sceneFrames?: number;
    __wallMountedAt?: number | null;
  }
}

const ROUTES = [
  "/",
  "/how-it-works/",
  "/benchmarks/",
  "/docs/",
  "/security/",
  "/changelog/",
  "/en/",
  "/en/how-it-works/",
  "/en/benchmarks/",
  "/en/docs/",
  "/en/security/",
  "/en/changelog/",
];

test.describe("runtime", () => {
  for (const route of ROUTES) {
    test(`${route} loads without runtime errors`, async ({ page }) => {
      const errors: string[] = [];
      page.on("pageerror", (error) =>
        errors.push(`pageerror: ${error.message}`),
      );
      page.on("console", (message) => {
        if (message.type() === "error")
          errors.push(`console: ${message.text()}`);
      });
      await page.goto(route, { waitUntil: "networkidle" });
      expect(errors).toEqual([]);
      await expect(page.locator("h1")).toHaveCount(1);
      await expect(page.locator('link[rel="canonical"]')).toHaveCount(1);
    });
  }
});

test("keyboard reaches controls with a visible focus ring", async ({
  page,
}) => {
  await page.goto("/");
  const visited = new Set<string>();
  for (let index = 0; index < 30; index += 1) {
    await page.keyboard.press("Tab");
    const focused = await page.evaluate(() => {
      const element = document.activeElement as HTMLElement | null;
      if (!element || element === document.body) return null;
      const style = getComputedStyle(element);
      return {
        tag: element.tagName,
        label: (element.getAttribute("aria-label") || element.textContent || "")
          .trim()
          .slice(0, 40),
        outlineStyle: style.outlineStyle,
        outlineWidth: style.outlineWidth,
        boxShadow: style.boxShadow,
      };
    });
    if (!focused) continue;
    visited.add(`${focused.tag}:${focused.label}`);
    const hasRing =
      (focused.outlineStyle !== "none" && focused.outlineWidth !== "0px") ||
      focused.boxShadow !== "none";
    expect(
      hasRing,
      `no visible focus ring on ${focused.tag} "${focused.label}"`,
    ).toBe(true);
  }
  expect(visited.size).toBeGreaterThan(3);
});

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("no canvas and no meaningful transitions", async ({ page }) => {
    await page.goto("/", { waitUntil: "networkidle" });
    await expect(page.locator("canvas")).toHaveCount(0);
    const slow = await page.evaluate(() => {
      return [...document.querySelectorAll<HTMLElement>("body *")]
        .map(
          (element) =>
            parseFloat(getComputedStyle(element).transitionDuration) || 0,
        )
        .filter((seconds) => seconds > 0.001);
    });
    expect(slow).toEqual([]);
  });
});

test("scene controls select a node and update the text panel", async ({
  page,
}) => {
  await page.goto("/", { waitUntil: "networkidle" });

  const wall = page.locator('[data-variant="wall"]');
  const wallButtons = wall.locator(".scene__controls button");
  await expect(wallButtons).toHaveCount(3);
  const panel = wall.locator(".scene__panel");
  const before = await panel.innerText();
  // Retry the click until React hydration has taken over the control.
  await expect(async () => {
    await wallButtons.nth(1).click();
    await expect(wallButtons.nth(1)).toHaveAttribute("aria-pressed", "true", {
      timeout: 1000,
    });
  }).toPass({ timeout: 10000 });
  await expect(panel).not.toHaveText(before);
  await wallButtons.nth(0).focus();
  await expect(wallButtons.nth(0)).toBeFocused();

  const pipeline = page.locator('[data-variant="pipeline"]');
  await expect(pipeline.locator(".scene__controls button")).toHaveCount(5);

  // Labels carry the measured value, not just the node name.
  await expect(wall.locator(".scene__label").first()).toContainText(/\d/);
});

test("scene falls back to static but keeps its controls", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/", { waitUntil: "networkidle" });
  await expect(page.locator("canvas")).toHaveCount(0);
  await expect(
    page.locator('[data-variant="wall"] .scene__controls button'),
  ).toHaveCount(3);
  await expect(page.locator('[data-variant="wall"]')).toHaveAttribute(
    "data-scene",
    "static",
  );
});

test("pipeline controls stay clickable at 360px", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/", { waitUntil: "networkidle" });
  const pipeline = page.locator('[data-variant="pipeline"]');
  const buttons = pipeline.locator(".scene__controls button");
  await expect(buttons).toHaveCount(5);

  for (let i = 0; i < 5; i += 1) {
    const button = buttons.nth(i);
    const label = (await button.innerText()).trim();
    await button.scrollIntoViewIfNeeded();
    const box = await button.boundingBox();
    expect(box, `${label}: no bounding box`).not.toBeNull();
    const hit = await page.evaluate(
      ({ x, y }) => {
        const el = document.elementFromPoint(x, y);
        return el
          ? ((el.closest("button") as HTMLElement | null)?.innerText.trim() ??
              el.tagName)
          : null;
      },
      { x: box!.x + box!.width / 2, y: box!.y + box!.height / 2 },
    );
    expect(hit, `${label}: covered by another element at its centre`).toBe(
      label,
    );
    await button.click({ timeout: 5000 });
    await expect(button).toHaveAttribute("aria-pressed", "true");
  }
});

test("3D scene renders on pointer input and goes idle when still", async ({
  page,
}) => {
  await page.goto("/", { waitUntil: "networkidle" });
  const tier = await page
    .locator('[data-variant="wall"]')
    .getAttribute("data-scene");
  test.skip(tier !== "full", `scene tier is ${tier} in this environment`);

  const canvas = page.locator('[data-variant="wall"] canvas');
  await canvas.waitFor({ state: "visible", timeout: 15000 });

  await page.evaluate(() => {
    window.__CF_SCENE_METRICS = true;
    window.__sceneFrames = 0;
  });
  // One-shot intro keeps frameloop="demand" honest: bounded frames, then quiet.
  await page.waitForTimeout(800);
  const intro = await page.evaluate(() => window.__sceneFrames ?? 0);
  expect(
    intro,
    "intro animation stays within its frame budget",
  ).toBeLessThanOrEqual(90);

  await page.waitForTimeout(1200);
  await page.evaluate(() => {
    window.__sceneFrames = 0;
  });
  await canvas.hover();
  await page.mouse.move(220, 220);
  await page.mouse.move(320, 280);
  await page.waitForTimeout(300);
  const duringPointer = await page.evaluate(() => window.__sceneFrames ?? 0);
  expect(
    duringPointer,
    "pointer movement should schedule frames",
  ).toBeGreaterThan(0);

  await page.waitForTimeout(1200); // let the camera settle
  await page.evaluate(() => {
    window.__sceneFrames = 0;
  });
  await page.waitForTimeout(1000);
  const settled = await page.evaluate(() => window.__sceneFrames ?? 0);
  expect(settled, "idle scene must stop rendering").toBeLessThanOrEqual(1);
});

test("wall scene arms after load, not during first paint", async ({ page }) => {
  // Record the mount moment inside the page: sampling from the driver after
  // `load` races the 1.5 s window on a loaded runner.
  await page.addInitScript(() => {
    window.__wallMountedAt = null;
    new MutationObserver(() => {
      const wall = document.querySelector('[data-variant="wall"]');
      if (wall?.querySelector("canvas") && window.__wallMountedAt === null) {
        window.__wallMountedAt = performance.now();
      }
    }).observe(document, { childList: true, subtree: true });
  });
  await page.goto("/", { waitUntil: "load" });
  // The SSR tier is always "static"; hydration upgrades it. Reading the
  // attribute right after load raced hydration and skipped the test at random,
  // so wait (briefly) for the tier to settle before deciding to skip.
  await page
    .waitForFunction(
      () => {
        const el = document.querySelector('[data-variant="wall"]');
        return !!el && el.getAttribute("data-scene") !== "static";
      },
      undefined,
      { timeout: 5_000 },
    )
    .catch(() => {});
  const tier = await page
    .locator('[data-variant="wall"]')
    .getAttribute("data-scene");
  test.skip(tier !== "full", `scene tier is ${tier} in this environment`);

  // The deferred chunk must not mount a canvas during first paint; the static
  // diagram covers the gap until the 1.5 s arm delay has passed.
  await expect(page.locator('[data-variant="wall"] canvas')).toHaveCount(1, {
    timeout: 10_000,
  });
  const delta = await page.evaluate(() => {
    const mounted = window.__wallMountedAt;
    const nav = performance.getEntriesByType("navigation")[0] as
      PerformanceNavigationTiming | undefined;
    return mounted == null || !nav ? null : mounted - nav.loadEventEnd;
  });
  expect(delta, "mount time was not recorded").not.toBeNull();
  expect(delta, "canvas mounted before the arm delay").toBeGreaterThanOrEqual(
    1400,
  );
});

test("layout shift stays below 0.05", async ({ page }) => {
  await page.goto("/", { waitUntil: "networkidle" });
  await page.evaluate(() => {
    window.__cls = 0;
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries() as Array<
        PerformanceEntry & { hadRecentInput: boolean; value: number }
      >) {
        if (!entry.hadRecentInput) window.__cls += entry.value;
      }
    }).observe({ type: "layout-shift", buffered: true });
  });
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.waitForTimeout(1500);
  expect(await page.evaluate(() => window.__cls)).toBeLessThan(0.05);
});
test("theme toggle switches, persists, and keeps aria-pressed in sync", async ({
  page,
}) => {
  await page.goto("/", { waitUntil: "networkidle" });
  const toggle = page.locator("button.icon-button[aria-pressed]").first();
  const before = await page.evaluate(
    () => document.documentElement.dataset.theme,
  );
  await toggle.click();
  const after = await page.evaluate(
    () => document.documentElement.dataset.theme,
  );
  expect(after).not.toBe(before);
  await expect(toggle).toHaveAttribute(
    "aria-pressed",
    after === "dark" ? "true" : "false",
  );
  await page.reload({ waitUntil: "networkidle" });
  expect(
    await page.evaluate(() => document.documentElement.dataset.theme),
  ).toBe(after);
  expect(await page.evaluate(() => localStorage.getItem("cf-theme"))).toBe(
    after,
  );
});

test("language switch maps zh and en routes both ways", async ({ page }) => {
  await page.goto("/how-it-works/", { waitUntil: "networkidle" });
  let link = page.locator(".header-actions a[hrefLang]").first();
  await expect(link).toHaveAttribute("href", "/en/how-it-works/");
  await Promise.all([page.waitForURL(/\/en\/how-it-works\/$/), link.click()]);
  expect(new URL(page.url()).pathname).toBe("/en/how-it-works/");
  link = page.locator(".header-actions a[hrefLang]").first();
  await expect(link).toHaveAttribute("href", "/how-it-works/");
  await page.waitForLoadState("networkidle");
  await Promise.all([page.waitForURL(/\/how-it-works\/$/), link.click()]);
  expect(new URL(page.url()).pathname).toBe("/how-it-works/");
});

test("mobile menu expands and its links are clickable at 360px", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/", { waitUntil: "networkidle" });
  const details = page.locator("details.mobile-menu");
  expect(await details.getAttribute("open")).toBeNull();
  await details.locator("summary").click();
  expect(await details.getAttribute("open")).not.toBeNull();
  const links = details.locator("nav a");
  await expect(links).toHaveCount(6);
  for (let index = 0; index < 6; index += 1) {
    const box = await links.nth(index).boundingBox();
    expect(box).not.toBeNull();
    expect(box!.height).toBeGreaterThan(24);
  }
});

test("copy button writes the snippet and announces it", async ({ page }) => {
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/docs/", { waitUntil: "networkidle" });
  const button = page.locator(".code__bar button").first();
  const box = await button.boundingBox();
  expect(box).not.toBeNull();
  // 44px is the site-wide touch target contract; the copy control used to be 36px.
  expect(box!.height).toBeGreaterThanOrEqual(44);
  // The button is the live region itself (aria-live=polite); exact text matches
  // are required because "已复制" contains "复制".
  await expect(button).toHaveAttribute("aria-live", "polite");
  await expect(button).toHaveText("复制");
  await button.click();
  await expect(button).toHaveText("已复制");
  const clip = await page.evaluate(() => navigator.clipboard.readText());
  expect(clip).toContain("run.ps1 start");
  await expect(button).toHaveText("复制", { timeout: 4000 });
});

test("FAQ items expand and collapse", async ({ page }) => {
  await page.goto("/", { waitUntil: "networkidle" });
  const first = page.locator(".faq details").first();
  expect(await first.getAttribute("open")).toBeNull();
  await first.locator("summary").click();
  expect(await first.getAttribute("open")).not.toBeNull();
  await expect(first.locator("div").first()).toBeVisible();
  await first.locator("summary").click();
  expect(await first.getAttribute("open")).toBeNull();
});

test("pipeline stepper selects a stage and keeps aria-pressed in sync", async ({
  page,
}) => {
  await page.goto("/", { waitUntil: "networkidle" });
  const stepper = page.locator(".pipeline");
  const buttons = stepper.locator(".pipeline__node");
  await expect(buttons).toHaveCount(8);
  await expect(buttons.first()).toHaveAttribute("aria-pressed", "true");
  await buttons.nth(4).click();
  await expect(buttons.nth(4)).toHaveAttribute("aria-pressed", "true");
  await expect(buttons.first()).toHaveAttribute("aria-pressed", "false");
  await expect(stepper.locator(".pipeline__item.is-active strong")).toHaveText(
    "Camoufox",
  );
  await expect(stepper.locator(".pipeline__note")).toContainText("Camoufox");
});

test("pipeline stepper works from the keyboard", async ({ page }) => {
  await page.goto("/", { waitUntil: "networkidle" });
  const button = page.locator(".pipeline__node").nth(1);
  await button.focus();
  await expect(button).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(button).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".pipeline__item.is-active strong")).toHaveText(
    "Detect",
  );
});

test("header gains its scrolled treatment after scroll", async ({ page }) => {
  await page.goto("/", { waitUntil: "networkidle" });
  const header = page.locator(".site-header");
  await expect(header).not.toHaveClass(/site-header--scrolled/);
  await page.mouse.wheel(0, 600);
  await expect(header).toHaveClass(/site-header--scrolled/);
  const bg = await header.evaluate(
    (el) => getComputedStyle(el).backgroundColor,
  );
  expect(bg).not.toBe("rgba(0, 0, 0, 0)");
});
