import { expect, test } from "@playwright/test";

// The Related block is the only outbound internal-link surface on subpages;
// a wrong NavKey or locale path here would ship broken or locale-crossing
// links. Assert the exact target set per page (not just count/status): a
// mis-wired RELATED map would pass a count-only check.
const EXPECTED: Record<string, string[]> = {
  "/how-it-works/": ["/benchmarks/", "/docs/", "/security/"],
  "/benchmarks/": ["/how-it-works/", "/docs/", "/changelog/"],
  "/docs/": ["/how-it-works/", "/benchmarks/", "/security/"],
  "/security/": ["/docs/", "/how-it-works/", "/changelog/"],
  "/changelog/": ["/benchmarks/", "/docs/", "/"],
  "/en/how-it-works/": ["/en/benchmarks/", "/en/docs/", "/en/security/"],
  "/en/benchmarks/": ["/en/how-it-works/", "/en/docs/", "/en/changelog/"],
  "/en/docs/": ["/en/how-it-works/", "/en/benchmarks/", "/en/security/"],
  "/en/security/": ["/en/docs/", "/en/how-it-works/", "/en/changelog/"],
  "/en/changelog/": ["/en/benchmarks/", "/en/docs/", "/en/"],
};

for (const [route, expected] of Object.entries(EXPECTED)) {
  test(`related links resolve from ${route}`, async ({ page, request }) => {
    await page.goto(route);
    const links = page.locator(".related__list a");
    await expect(links).toHaveCount(3);
    const hrefs = await links.evaluateAll((elements) =>
      elements.map((element) => element.getAttribute("href") ?? ""),
    );
    expect([...hrefs].sort(), `${route}: related targets`).toEqual(
      [...expected].sort(),
    );
    for (const href of hrefs) {
      expect(href, `${route}: self link`).not.toBe(route);
      const response = await request.get(href);
      expect(response.status(), `${route}: ${href}`).toBe(200);
    }
  });
}
