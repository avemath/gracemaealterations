import { test, expect } from "@playwright/test";

/**
 * The guides, landing, policies, care and 404 pages after the type change:
 * nothing wider than a phone, one left edge from hero to body, readable
 * labels, and the care page reads naturally. The care page uses the made-up
 * test card in tests/fixtures/sanity.json (see export-sanity-fixtures.mjs).
 */
const PAGES = [
  "/guides",
  "/guides/trouser-hem-length",
  "/guides/wedding-dress-alterations-timeline",
  "/guides/wedding-dress-bustle-types",
  "/guides/what-to-bring-to-your-wedding-dress-fitting",
  "/bridal-party-alterations",
  "/david-s-bridal-dress-alterations",
  "/care/fixturecard01",
  "/no-such-page",
];

for (const path of PAGES) {
  test(`${path}: nothing wider than the screen`, async ({ page }) => {
    await page.goto(path);
    const extra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(extra).toBe(0);
  });
}

for (const path of ["/guides", "/guides/wedding-dress-alterations-timeline", "/bridal-party-alterations", "/david-s-bridal-dress-alterations"]) {
  test(`${path}: the heading and the body start on one left edge`, async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop", "the edge only drifted at lg");
    await page.goto(path);
    // The left edge of the text box in the hero, and in the section after it.
    const edges = await page.evaluate(() => {
      const h1 = document.querySelector("main h1")!;
      const box = (el: Element) => {
        const r = el.getBoundingClientRect();
        return Math.round(r.left + parseFloat(getComputedStyle(el).paddingLeft));
      };
      const hero = h1.closest("section, header")!;
      const body = hero.nextElementSibling!;
      return { hero: box(h1.parentElement!), body: box(body.firstElementChild!) };
    });
    expect(Math.abs(edges.hero - edges.body)).toBeLessThanOrEqual(1);
  });
}

test("eyebrow labels are at least 12px", async ({ page }) => {
  await page.goto("/guides");
  const size = await page.locator(".section-label").first().evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
  expect(size).toBeGreaterThanOrEqual(12);
});

test("the care page: heading mid-sentence, photos, care notes and bustle steps", async ({ page }) => {
  const res = await page.goto("/care/fixturecard01");
  expect(res!.status()).toBe(200);
  await expect(page.locator("h1")).toHaveText("Caring for your wedding gown");
  await expect(page.getByRole("slider", { name: "Before and after comparison" })).toBeVisible();
  await expect(page.getByText("Storing it")).toBeVisible();
  await expect(page.getByText("Find the ribbon loops under the train.")).toBeVisible();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
});

test("the footer's last column is Instagram and Google, never headed Policies", async ({ page }) => {
  await page.goto("/");
  const footer = page.locator("footer");
  await expect(footer.getByRole("heading", { name: "Elsewhere" })).toBeVisible();
  await expect(footer.getByRole("heading", { name: "Policies" })).toHaveCount(0);
});

test("the header is the light one on every page", async ({ page }) => {
  for (const path of ["/", "/guides", "/policies"]) {
    await page.goto(path);
    const color = await page.locator("header nav a").first().evaluate((el) => getComputedStyle(el).color);
    expect(color, path).toBe("rgb(122, 95, 30)");
  }
});
