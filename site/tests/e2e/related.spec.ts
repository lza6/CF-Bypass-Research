import { expect, test } from "@playwright/test";

// The Related block is the only outbound internal-link surface on subpages;
// a wrong NavKey or locale path here would ship broken or locale-crossing links.
const RELATED_PAGES = [
  "/how-it-works/",
  "/benchmarks/",
  "/docs/",
  "/security/",
  "/changelog/",
  "/en/how-it-works/",
  "/en/benchmarks/",
  "/en/docs/",
  "/en/security/",
  "/en/changelog/",
];

for (const route of RELATED_PAGES) {
  test(`related links resolve from ${route}`, async ({ page, request }) => {
    await page.goto(route);
    const links = page.locator(".related__list a");
    await expect(links).toHaveCount(3);
    const hrefs = await links.evaluateAll((elements) =>
      elements.map((element) => element.getAttribute("href") ?? ""),
    );
    for (const href of hrefs) {
      expect(
        href.startsWith("/"),
        `${route}: related href ${href} must be root-relative`,
      ).toBe(true);
      if (route.startsWith("/en/")) {
        expect(
          href.startsWith("/en/"),
          `${route}: ${href} must stay in the en locale`,
        ).toBe(true);
      } else {
        expect(
          href.startsWith("/en/"),
          `${route}: ${href} must stay in the zh locale`,
        ).toBe(false);
      }
      const response = await request.get(href);
      expect(response.status(), `${route}: ${href}`).toBe(200);
    }
  });
}
