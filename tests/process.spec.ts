import { test, expect } from "@playwright/test";

/**
 * "What to expect" on the home page. A sewn thread used to wander across the
 * desktop grid and, at rest, read as a stray line through the headings. The
 * section is now still: a plain grid on computers and a sewn timeline with a
 * knot per step on phones.
 */
const section = (page: import("@playwright/test").Page) =>
  page.locator("section", { has: page.locator("#process-heading") });

test("no thread, needle or scroll drawing in the section", async ({ page }) => {
  await page.goto("/");
  const s = section(page);
  await s.scrollIntoViewIfNeeded();
  await expect(s.locator("svg")).toHaveCount(0);
});

test("six steps, read as one list", async ({ page }, testInfo) => {
  await page.goto("/");
  const list = section(page).locator("ol:visible");
  await expect(list).toHaveCount(1);
  await expect(list.locator("> li")).toHaveCount(6);
  // On phones the stitch line sits outside the list, so it isn't a seventh step.
  if (testInfo.project.name === "mobile") {
    await expect(list.getByRole("listitem")).toHaveCount(6);
  }
});

test("on computers each row's headings line up, note or not", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "the grid");
  await page.goto("/");
  const tops = await section(page)
    .locator("ol:visible > li h3")
    .evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().top + scrollY)));
  expect(tops).toHaveLength(6);
  expect(new Set(tops.slice(0, 3)).size).toBe(1);
  expect(new Set(tops.slice(3)).size).toBe(1);
});

test("on phones the stitch runs through a knot at every step and stays still", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "mobile", "the timeline");
  await page.goto("/");
  const s = section(page);
  const stitch = s.locator('div[aria-hidden="true"][style*="repeating-linear-gradient"]');
  await expect(stitch).toHaveCount(1);
  const before = await stitch.boundingBox();
  await s.scrollIntoViewIfNeeded();
  await page.mouse.wheel(0, 600);
  await page.waitForTimeout(300);
  const after = await stitch.boundingBox();
  expect(after!.height).toBeCloseTo(before!.height, 0);

  const knots = s.locator("ol:visible > li > span.rounded-full");
  await expect(knots).toHaveCount(6);
  const line = after!.x + after!.width / 2;
  for (const box of await knots.evaluateAll((els) => els.map((el) => el.getBoundingClientRect().toJSON()))) {
    expect(Math.abs(box.x + box.width / 2 - line)).toBeLessThanOrEqual(1.5);
  }
});
