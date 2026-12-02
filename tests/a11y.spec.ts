import { test, expect, type Page, type TestInfo } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { hydrated } from "./helpers";

/**
 * axe on every route and on the states a page load never shows (the mobile
 * menu, each contact form branch, the portfolio lightbox, the scrolled
 * header), at both widths. Serious and critical issues fail the run.
 * The care page uses the made-up test card in tests/fixtures/sanity.json.
 */
const ROUTES = [
  "/",
  "/about",
  "/services",
  "/portfolio",
  "/contact",
  "/guides",
  "/guides/trouser-hem-length",
  "/guides/wedding-dress-alterations-timeline",
  "/guides/wedding-dress-bustle-types",
  "/guides/what-to-bring-to-your-wedding-dress-fitting",
  "/bridal-party-alterations",
  "/david-s-bridal-dress-alterations",
  "/policies",
  "/care/fixturecard01",
  "/care/fixturecard01/card",
  "/no-such-page",
];

// Scan the settled page. With motion on, axe can catch a reveal halfway
// through its fade and report the blended colour as a contrast failure.
// Reduced motion renders the same final state with no transition.
test.use({ reducedMotion: "reduce" });

async function expectNoBlocking(page: Page, testInfo: TestInfo, label: string, include?: string) {
  let builder = new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag22aa"]);
  if (include) builder = builder.include(include);
  const results = await builder.analyze();
  const blocking = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  const detail = blocking
    .map((v) => `${v.id} (${v.impact}): ${v.help}\n    ${v.nodes.slice(0, 3).map((n) => n.target.join(" ")).join("\n    ")}`)
    .join("\n  ");
  if (blocking.length) testInfo.attach("violations", { body: detail });
  expect(blocking, `${testInfo.project.name} ${label}\n  ${detail}`).toEqual([]);
}

/**
 * Waits until everything the animation library is fading (inline opacity)
 * inside `root` has landed. Reduced motion still fades opacity, and a slow CI
 * runner scanned the menu mid-fade, where blended colours fail contrast.
 * Elements that are see-through on purpose (a disabled arrow) aren't inline.
 */
async function settled(page: Page, root: string) {
  await page.waitForFunction((sel) => {
    const el = document.querySelector(sel);
    if (!el) return false;
    return [el, ...el.querySelectorAll('[style*="opacity"]')].every(
      (node) => !(node as HTMLElement).style.opacity || parseFloat((node as HTMLElement).style.opacity) === 1
    );
  }, root);
}

for (const route of ROUTES) {
  test(`axe: ${route}`, async ({ page }, testInfo) => {
    const response = await page.goto(route);
    // /policies 404s while the singleton is unpublished, by design; the 404
    // page itself is scanned as /no-such-page.
    if (route === "/policies" && response?.status() === 404) {
      test.skip(true, "policies are not published");
      return;
    }
    await expectNoBlocking(page, testInfo, route);
  });
}

// The header deepens its shadow once the page scrolls, a state the route
// scans above never see.
test("axe: header after scrolling", async ({ page }, testInfo) => {
  await page.goto("/");
  await page.mouse.wheel(0, 1200);
  await page.waitForTimeout(800);
  await expectNoBlocking(page, testInfo, "scrolled header", "header");
});

test("axe: the mobile menu, open", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "mobile", "the menu is for phones");
  await page.goto("/");
  await hydrated(page, "header button[aria-controls]");
  await page.locator("header button[aria-controls]").click();
  await expect(page.locator("#mobile-menu")).toBeVisible();
  // Reduced motion still fades opacity in, and a slow CI runner caught the
  // menu mid-fade (blended colours fail contrast). Wait until it has landed.
  await settled(page, "#mobile-menu");
  await expectNoBlocking(page, testInfo, "mobile menu");
});

for (const branch of [/Tailoring or a repair/, /^Bridal \(|Bridal \(/, /Bridal party/]) {
  test(`axe: the contact form, ${branch.source.replace(/\\|\^|\(|\|/g, "")} branch`, async ({ page }, testInfo) => {
    await page.goto("/contact");
    await hydrated(page, "[aria-pressed]");
    await page.locator("[aria-pressed]").filter({ hasText: branch }).first().click();
    await expect(page.getByLabel("Full name")).toBeVisible();
    await page.waitForTimeout(400);
    await expectNoBlocking(page, testInfo, "contact form", "main");
  });
}

test("axe: the portfolio lightbox, open", async ({ page }, testInfo) => {
  await page.goto("/portfolio");
  await hydrated(page, '[role="button"][aria-label^="View "]');
  await page.locator('[role="button"][aria-label^="View "]').first().click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await settled(page, '[role="dialog"]');
  await expectNoBlocking(page, testInfo, "lightbox", '[role="dialog"]');
});
