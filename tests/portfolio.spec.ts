import { test, expect, type Page } from "@playwright/test";
import { hydrated } from "./helpers";

const THUMBS = '[role="button"][aria-label^="View "]';

/** Distinct left edges of the photos in view order: one per column. */
async function columnLefts(page: Page) {
  return page.locator(THUMBS).evaluateAll((els) =>
    [...new Set(els.map((el) => Math.round(el.getBoundingClientRect().left)))].sort((a, b) => a - b)
  );
}

test.describe("portfolio on a phone", () => {
  test.beforeEach(async ({}, testInfo) => {
    test.skip(testInfo.project.name !== "mobile", "phone layout only");
  });

  test("shows two photos a row, not one", async ({ page }) => {
    await page.goto("/portfolio");
    const lefts = await columnLefts(page);
    expect(lefts).toHaveLength(2);
    // Regression: one photo per row made the page about 15,000px tall.
    const height = await page.evaluate(() => document.documentElement.scrollHeight);
    expect(height).toBeLessThan(10_000);
  });

  test("captions sit under each photo, dark on ivory and readable", async ({ page }) => {
    await page.goto("/portfolio");
    const item = page.locator(THUMBS).first().locator("xpath=../..");
    const thumb = await item.locator(THUMBS).boundingBox();
    const caption = item.locator("div.sm\\:hidden p").first();
    await expect(caption).toBeVisible();
    const box = (await caption.boundingBox())!;
    expect(box.y).toBeGreaterThanOrEqual(thumb!.y + thumb!.height - 1);
    const style = await caption.evaluate((el) => {
      const cs = getComputedStyle(el);
      return { size: parseFloat(cs.fontSize), color: cs.color };
    });
    expect(style.size).toBeGreaterThanOrEqual(13);
    expect(style.color).toBe("rgb(28, 28, 28)");
    // The words laid over the photo are for wider screens only.
    await expect(item.locator(".hidden.sm\\:block")).toBeHidden();
  });

  test("filters keep two columns and the lightbox opens on a tap", async ({ page }) => {
    await page.goto("/portfolio");
    await hydrated(page, THUMBS);
    const all = await page.locator(THUMBS).count();
    await page.getByRole("button", { name: "Bridal", exact: true }).click();
    await expect.poll(() => page.locator(THUMBS).count()).toBeLessThan(all);
    expect(await columnLefts(page)).toHaveLength(2);

    await page.locator(THUMBS).first().click();
    const dialog = page.getByRole("dialog", { name: /Lightbox:/ });
    await expect(dialog).toBeVisible();
    await page.getByRole("button", { name: "Close lightbox" }).click();
    await expect(dialog).toBeHidden();
  });
});

test("desktop keeps three columns with captions over the photos", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "desktop layout only");
  await page.goto("/portfolio");
  expect(await columnLefts(page)).toHaveLength(3);
  await expect(page.locator("div.sm\\:hidden").first()).toBeHidden();
});
