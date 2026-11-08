import { test, expect } from "@playwright/test";
import { signWebhook } from "./helpers";

/**
 * Guides come from the Studio, so their URLs aren't known in code. An unknown
 * one must still be a real 404 page in the server HTML (src/middleware.ts),
 * and a publish (the webhook) must never knock a live guide or landing page
 * over.
 */

test.describe("an unknown guide, without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("is a 404 with the full 'This page has come undone.' page", async ({ page }) => {
    for (const path of ["/guides/no-such-guide", "/guides/not-a-guide-2026"]) {
      const res = await page.goto(path);
      expect(res?.status(), path).toBe(404);
      await expect(page.getByRole("heading", { level: 1 }), path).toHaveText("This page has come undone.");
      await expect(page.getByRole("navigation", { name: "Recovery navigation" }), path).toBeVisible();
    }
  });

  test("a real guide still renders", async ({ page, request }) => {
    const { slugs } = await (await request.get("/api/guide-slugs")).json();
    expect(slugs.length).toBeGreaterThan(0);
    const res = await page.goto(`/guides/${slugs[0]}`);
    expect(res?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1 })).not.toHaveText("This page has come undone.");
  });
});

test("guides and landing pages still load after the publish webhook refreshes the site", async ({ page, request }, testInfo) => {
  const secret = process.env.SANITY_REVALIDATE_SECRET;
  test.skip(!secret, "SANITY_REVALIDATE_SECRET isn't set for this run");
  test.skip(testInfo.project.name !== "desktop", "one width is enough");

  const { slugs } = await (await request.get("/api/guide-slugs")).json();
  const pages = [...slugs.map((s: string) => `/guides/${s}`), "/david-s-bridal-dress-alterations", "/bridal-party-alterations"];
  const headings: Record<string, string> = {};
  for (const path of pages) {
    expect((await page.goto(path))?.status(), path).toBe(200);
    headings[path] = (await page.getByRole("heading", { level: 1 }).textContent()) ?? "";
  }

  const body = JSON.stringify({ _type: "guide", _id: "webhook-test" });
  const res = await request.post("/api/revalidate", {
    data: body,
    headers: { "content-type": "application/json", "sanity-webhook-signature": signWebhook(body, secret!) },
  });
  expect(res.status()).toBe(200);

  // The first visit after a refresh may serve the old copy while the new one renders; both must be good.
  for (let visit = 1; visit <= 2; visit++) {
    for (const path of pages) {
      expect((await page.goto(path))?.status(), `${path}, visit ${visit} after the webhook`).toBe(200);
      await expect(page.getByRole("heading", { level: 1 }), path).toHaveText(headings[path]);
    }
  }
  await page.goto("/david-s-bridal-dress-alterations");
  await expect(page.getByTestId("landing-small-print")).toContainText("not affiliated with David's Bridal");
  expect((await page.goto("/guides/no-such-guide"))?.status()).toBe(404);
});
