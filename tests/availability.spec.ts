import { test, expect, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { hydrated } from "./helpers";

/**
 * One availability message. Site Settings' "The gold box on the home page"
 * (statusMessage) is the one place Grace says what she's taking on: it fills
 * the home gold box and the contact page banner, and nothing else on the site
 * may say more is open than that. Bridal party can be waitlisted on its own,
 * and then every party button and note says so.
 *
 * Runs on tests/fixtures/sanity.json, which carries the live settings
 * (statusMessage set, bridal and bridal party on the waitlist).
 */
const docs = JSON.parse(readFileSync("tests/fixtures/sanity.json", "utf8")) as Record<string, unknown>[];
const settings = docs.find((d) => d._type === "siteSettings") as {
  statusMessage: string;
  waitlistServices: string[];
  reopensLabel: string;
};

test.beforeAll(() => {
  expect(settings.statusMessage, "the fixtures carry the gold box wording").toBeTruthy();
  expect(settings.waitlistServices).toEqual(expect.arrayContaining(["bridal", "party"]));
});

/** Visible text of the page's main content and footer, header excluded. */
async function pageText(page: Page) {
  return page.evaluate(() => document.body.innerText);
}

test("the home gold box says exactly what Site Settings says", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("main").getByText(settings.statusMessage, { exact: true })).toBeVisible();
  // The two lanes it replaces said "Tailoring & repairs: booking now", which
  // promised more than everyday tailoring and small repairs.
  expect(await pageText(page)).not.toMatch(/booking now/i);
});

test("the contact banner shows the same message", async ({ page }) => {
  await page.goto("/contact");
  await expect(page.locator("main").getByText(settings.statusMessage, { exact: true })).toBeVisible();
});

test("nothing on the main pages says bridal party work is open now", async ({ page }) => {
  for (const path of ["/", "/services", "/contact", "/bridal-party-alterations"]) {
    await page.goto(path);
    const text = await pageText(page);
    expect(text, path).not.toMatch(/open now, separate from the bridal waitlist/i);
    expect(text, path).not.toMatch(/send a bridal party request/i);
  }
});

test("the services page's bridal party block points to the waitlist", async ({ page }) => {
  await page.goto("/services");
  await expect(page.getByText(`bridal party alterations reopen with bridal in ${settings.reopensLabel}`)).toBeVisible();
  await expect(page.getByRole("link", { name: "Join the bridal party waitlist" })).toHaveAttribute(
    "href",
    "/contact?service=party"
  );
});

test("a bridal party request joins the waitlist", async ({ page }) => {
  let body: Record<string, unknown> | null = null;
  await page.route("**/api/contact", async (route) => {
    body = route.request().postDataJSON();
    await route.fulfill({ status: 200, json: { success: true } });
  });
  await page.goto("/contact");
  await hydrated(page, "[aria-pressed]");
  const card = page.locator("[aria-pressed]").filter({ hasText: /Bridal party/ });
  await expect(card).toContainText(`${settings.reopensLabel} waitlist`);
  await card.click();
  await expect(page.getByRole("heading", { name: "Join the bridal party waitlist" })).toBeVisible();

  await page.getByLabel("Full name").fill("Mae Party");
  await page.getByLabel("Email address").fill("mae@example.com");
  const submit = page.locator('form button[type="submit"]');
  await expect(submit).toHaveText("Join the waitlist");
  await submit.click();
  await expect(page.locator("form")).toHaveCount(0);
  expect(body).toMatchObject({ serviceType: "party", isWaitlist: true });
});

test("the bridal party page's sticky button is the waitlist", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "mobile", "the phone sticky bar");
  await page.goto("/bridal-party-alterations");
  await page.evaluate(() => window.scrollBy(0, 900));
  await expect(page.getByRole("link", { name: "Join the bridal party waitlist" }).last()).toBeVisible();
});

test("tailoring stays open", async ({ page }) => {
  await page.goto("/contact");
  await hydrated(page, "[aria-pressed]");
  await page.locator("[aria-pressed]").filter({ hasText: /Tailoring or a repair/ }).click();
  await expect(page.getByRole("heading", { name: /waitlist/i })).toHaveCount(0);
  await expect(page.locator('form button[type="submit"]')).toHaveText("Send my request");
});
