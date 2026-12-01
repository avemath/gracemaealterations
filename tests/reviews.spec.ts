import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";

/**
 * "Read reviews on Google" and "Leave a review" sit under the testimonials
 * once Site Settings has the Google links (unit/review-links.test.mts covers
 * both states). The site never marks up star ratings or reviews.
 */
const settings = (JSON.parse(readFileSync("tests/fixtures/sanity.json", "utf8")) as Record<string, unknown>[]).find(
  (d) => d._type === "siteSettings"
) as { googleBusinessUrl?: string; googleReviewUrl?: string };

test("the Google links follow Site Settings", async ({ page }) => {
  await page.goto("/");
  const section = page.locator("section", { has: page.locator("#testimonials-heading") });
  const read = section.getByRole("link", { name: "Read reviews on Google" });
  const leave = section.getByRole("link", { name: "Leave a review" });
  if (settings.googleBusinessUrl) await expect(read).toHaveAttribute("href", settings.googleBusinessUrl);
  else await expect(read).toHaveCount(0);
  if (settings.googleReviewUrl) await expect(leave).toHaveAttribute("href", settings.googleReviewUrl);
  else await expect(leave).toHaveCount(0);
});

test("no star ratings or review markup in the structured data", async ({ page }) => {
  for (const path of ["/", "/services", "/about"]) {
    await page.goto(path);
    const blocks = await page.locator('script[type="application/ld+json"]').allTextContents();
    for (const json of blocks) expect(json, path).not.toMatch(/AggregateRating|"Review"|ratingValue/);
  }
});
