import { test, expect } from "@playwright/test";

/**
 * Type: Newsreader headings and Figtree body copy, self-hosted with the site
 * (Cormorant Garamond and Jost were tried and dropped as harder to read).
 * Nothing is fetched from a font service.
 */
test("headings use Newsreader and body copy Figtree, both served by the site itself", async ({ page }, testInfo) => {
  const fontFiles: string[] = [];
  page.on("request", (r) => {
    if (/\.(woff2?|ttf|otf)(\?|$)/.test(r.url())) fontFiles.push(r.url());
  });
  await page.goto("/", { waitUntil: "networkidle" });
  const fonts = await page.evaluate(async () => {
    await document.fonts.ready;
    return {
      h1: getComputedStyle(document.querySelector("h1")!).fontFamily,
      body: getComputedStyle(document.body).fontFamily,
    };
  });
  // next/font names the families after the variables in app/layout.tsx.
  expect(fonts.h1).toMatch(/display/);
  expect(fonts.body).toMatch(/body/);
  const origin = new URL(testInfo.project.use.baseURL ?? "http://127.0.0.1:3000").origin;
  for (const file of fontFiles) expect(new URL(file).origin).toBe(origin);
});

test("on a phone the headline sits right under the portrait", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "mobile", "mobile layout only");
  await page.goto("/");
  // Regression: a min-h-screen, vertically centred copy block left roughly
  // half a screen of empty ivory between the photo and the headline.
  const top = await page.locator("h1").evaluate((el) => el.getBoundingClientRect().top + window.scrollY);
  expect(top).toBeLessThan(700);
});

test("the stats bar shows big gold figures and counts the garments up", async ({ page }) => {
  await page.goto("/");
  const bar = page.getByRole("region", { name: "Experience and credentials" });
  const counter = page.locator("[data-countup]");
  await expect(counter).toHaveCount(1);

  // Screen readers get the real figure even before the count has run.
  const spoken = await bar.evaluate((el) => {
    const clone = el.cloneNode(true) as HTMLElement;
    clone.querySelectorAll('[aria-hidden="true"]').forEach((n) => n.remove());
    return clone.textContent ?? "";
  });
  expect(spoken).toMatch(/[1-9]\d*\+/);

  // Large and gold, not body-sized text.
  const style = await counter.evaluate((el) => {
    const cs = getComputedStyle(el);
    return { size: parseFloat(cs.fontSize), color: cs.color };
  });
  expect(style.size).toBeGreaterThanOrEqual(28);
  expect(style.color).toBe("rgb(168, 136, 46)");

  // The bar starts below the first screen, so the count plays on scroll and
  // lands on the real figure.
  await bar.scrollIntoViewIfNeeded();
  await expect(counter).toHaveText(/^[1-9]\d*\+$/, { timeout: 5000 });
});

test("footer contact links sit on their own lines", async ({ page }) => {
  await page.goto("/");
  const footer = page.locator("footer");
  const email = await footer.locator('a[href^="mailto:"]').boundingBox();
  const request = await footer.getByRole("link", { name: "Send a request" }).boundingBox();
  expect(email && request).toBeTruthy();
  expect(request!.y).toBeGreaterThanOrEqual(email!.y + email!.height - 1);
});
