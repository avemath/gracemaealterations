import { test, expect, type Page } from "@playwright/test";
import { hydrated } from "./helpers";

/**
 * The interactive pieces move smoothly from wherever they are, rather than
 * snapping back and starting over, and they don't move the page around.
 */

async function bustleSection(page: Page) {
  await page.goto("/guides/wedding-dress-bustle-types");
  const section = page.locator('section[aria-label="Try each bustle"]');
  await section.getByRole("img").scrollIntoViewIfNeeded();
  const slider = section.getByRole("slider");
  await expect(slider).toHaveValue("100", { timeout: 6000 });
  return { section, slider, drawing: section.getByTestId("bustle-drawing") };
}

test.describe("bustle explorer moves smoothly", () => {
  test("a new style lets the old one down first, then swaps and bustles", async ({ page }) => {
    const { section, slider, drawing } = await bustleSection(page);
    await section.locator("label", { hasText: "French" }).click();

    // Still on its way down a moment later: it never snaps to the floor.
    await page.waitForTimeout(80);
    expect(Number(await slider.inputValue())).toBeGreaterThan(40);
    await expect(drawing).toHaveAttribute("data-style", "american");
    // The notes follow the choice straight away.
    await expect(section.getByRole("heading", { name: "French" })).toBeVisible();

    // Swapped once the train is down, then bustled.
    await expect(drawing).toHaveAttribute("data-style", "french", { timeout: 3000 });
    await expect(slider).toHaveValue("100", { timeout: 5000 });
    await expect(section.getByRole("button", { name: "Let it down" })).toBeVisible();
  });

  test("a new train length changes the drawing, then bustles again", async ({ page }) => {
    const { section, slider, drawing } = await bustleSection(page);
    await section.locator("label", { hasText: "Cathedral" }).click();
    await expect(slider).toHaveValue("0", { timeout: 3000 });
    await expect(drawing).toHaveAttribute("data-train", "cathedral");
    await expect(slider).toHaveValue("100", { timeout: 5000 });
  });

  test("the button names where the train is headed, even mid-move", async ({ page }) => {
    const { section, slider } = await bustleSection(page);
    await section.getByRole("button", { name: "Let it down" }).click();
    // Halfway down it already offers to bustle again, and doing so turns it round.
    const up = section.getByRole("button", { name: "Bustle it" });
    await expect(up).toBeVisible();
    await page.waitForTimeout(300);
    await up.click();
    await expect(slider).toHaveValue("100", { timeout: 5000 });
  });

  test("a choice made below the drawing on a phone brings the drawing back into view", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "mobile", "phones only");
    const { section, drawing } = await bustleSection(page);
    // Scroll so the top of the gown is under the header, then pick a train.
    const train = section.locator("label", { hasText: "Sweep" });
    await train.scrollIntoViewIfNeeded();
    await page.evaluate(() => window.scrollBy(0, 220));
    await train.click();
    await expect
      .poll(async () => (await drawing.boundingBox())?.y ?? -1, { timeout: 3000 })
      .toBeGreaterThanOrEqual(56);
  });
});

test.describe("before and after slider", () => {
  test("scrolling past it on a phone doesn't move the handle", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "mobile", "touch only");
    await page.goto("/portfolio");
    await hydrated(page, '[role="slider"]');
    const handle = page.getByRole("slider", { name: "Before and after comparison" });
    await handle.scrollIntoViewIfNeeded();
    const frame = handle.locator("xpath=..");
    const box = (await frame.boundingBox())!;

    // A mostly vertical finger drag that starts well left of the handle.
    const cdp = await page.context().newCDPSession(page);
    const x = box.x + box.width * 0.2;
    const y = box.y + box.height * 0.5;
    const touch = (type: "touchStart" | "touchMove" | "touchEnd", dx: number, dy: number) =>
      cdp.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: type === "touchEnd" ? [] : [{ x: x + dx, y: y + dy }],
      });
    await touch("touchStart", 0, 0);
    for (let i = 1; i <= 6; i++) await touch("touchMove", i, -i * 18);
    await touch("touchEnd", 6, -108);

    await expect(handle).toHaveAttribute("aria-valuenow", "50");

    // A sideways drag from the same spot does move it.
    await touch("touchStart", 0, 0);
    for (let i = 1; i <= 6; i++) await touch("touchMove", i * 20, 2);
    await touch("touchEnd", 120, 2);
    const moved = Number(await handle.getAttribute("aria-valuenow"));
    expect(moved).toBeGreaterThan(50);
  });
});

test.describe("testimonials", () => {
  test("the box keeps its height from quote to quote", async ({ page }) => {
    await page.goto("/");
    const region = page.getByRole("region", { name: "Client testimonials" });
    await region.scrollIntoViewIfNeeded();
    await hydrated(page, "#testimonial-slide");
    const heights: number[] = [];
    for (let i = 1; i <= 3; i++) {
      await page.getByRole("button", { name: `Show testimonial ${i} of 3` }).click();
      await expect(page.locator("#testimonial-slide")).toHaveAttribute("aria-label", `${i} of 3`);
      await page.waitForTimeout(450);
      heights.push(Math.round((await region.boundingBox())!.height));
    }
    expect(new Set(heights).size).toBe(1);
  });
});
