import { test, expect } from "@playwright/test";

/**
 * Speed and search checks that a page load can prove.
 */
const ROUTES = [
  "/",
  "/services",
  "/portfolio",
  "/about",
  "/contact",
  "/guides",
  "/guides/trouser-hem-length",
  "/guides/wedding-dress-alterations-timeline",
  "/guides/wedding-dress-bustle-types",
  "/guides/what-to-bring-to-your-wedding-dress-fitting",
  "/bridal-party-alterations",
  "/david-s-bridal-dress-alterations",
];

test("visitors never download the Studio's click-to-edit code", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "the scripts are the same at every width");
  // Regression: importing next-sanity's main entry from the layout and a
  // server file put about 58 KB (compressed) of Sanity preview code on every
  // page. It belongs in its own chunk, loaded only in draft mode.
  for (const path of ["/", "/services", "/portfolio", "/contact", "/guides/wedding-dress-bustle-types"]) {
    const scripts: Promise<string>[] = [];
    page.on("response", (res) => {
      if (res.url().includes("/_next/static/chunks/") && res.url().endsWith(".js")) scripts.push(res.text());
    });
    await page.goto(path, { waitUntil: "networkidle" });
    const bodies = await Promise.all(scripts);
    expect(bodies.length, path).toBeGreaterThan(0);
    for (const body of bodies) expect(body, path).not.toMatch(/stega|@sanity\/visual-editing|presentation-comlink/);
    page.removeAllListeners("response");
  }
});

test("guessed addresses go to the real pages", async ({ request }) => {
  for (const [from, to] of [
    ["/contact-us", "/contact"],
    ["/contactus", "/contact"],
    ["/get-in-touch", "/contact"],
    ["/sitemap_index.xml", "/sitemap.xml"],
    ["/sitemap-index.xml", "/sitemap.xml"],
  ]) {
    const res = await request.get(from, { maxRedirects: 0 });
    expect(res.status(), from).toBe(308);
    expect(new URL(res.headers().location, "http://x").pathname, from).toBe(to);
  }
});

test("each guide's structured data is a complete article with breadcrumbs", async ({ request }) => {
  for (const path of ROUTES.filter((p) => p.startsWith("/guides/"))) {
    const html = await (await request.get(path)).text();
    const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
    const nodes = blocks.flatMap((b) => b["@graph"] ?? [b]);
    const article = nodes.find((n) => n["@type"] === "Article");
    expect(article, path).toBeTruthy();
    for (const field of ["headline", "description", "image", "datePublished", "author", "publisher"]) {
      expect(article[field], `${path} ${field}`).toBeTruthy();
    }
    expect(article.image).toBe(`https://gracemaealterations.com${path}/opengraph-image`);
    const crumbs = nodes.find((n) => n["@type"] === "BreadcrumbList");
    expect(crumbs.itemListElement.map((i: { position: number }) => i.position)).toEqual([1, 2, 3]);
  }
});

test("every page: its own title and description, one h1, alt on every image, no broken internal links", async ({ page, request }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "markup is the same at every width");
  const titles = new Map<string, string>();
  const descriptions = new Map<string, string>();
  const links = new Set<string>();
  for (const path of ROUTES) {
    await page.goto(path);
    const d = await page.evaluate(() => ({
      title: document.title,
      description: document.querySelector('meta[name="description"]')?.getAttribute("content") ?? "",
      canonical: document.querySelector('link[rel="canonical"]')?.getAttribute("href") ?? "",
      h1: document.querySelectorAll("h1").length,
      noAlt: [...document.querySelectorAll("img")].filter((i) => !i.hasAttribute("alt")).length,
      links: [...document.querySelectorAll("a[href^='/']")].map((a) => a.getAttribute("href")!.split("#")[0]),
    }));
    expect(d.title.length, `${path} title`).toBeLessThanOrEqual(65);
    expect(d.description.length, `${path} description`).toBeGreaterThan(40);
    expect(d.description.length, `${path} description`).toBeLessThanOrEqual(160);
    expect(d.canonical, path).toBe(`https://gracemaealterations.com${path === "/" ? "" : path}`);
    expect(d.h1, `${path} h1`).toBe(1);
    expect(d.noAlt, `${path} images without alt`).toBe(0);
    expect(titles.get(d.title), `${path} shares its title`).toBeUndefined();
    expect(descriptions.get(d.description), `${path} shares its description`).toBeUndefined();
    titles.set(d.title, path);
    descriptions.set(d.description, path);
    d.links.forEach((l) => links.add(l || "/"));
  }
  for (const link of links) {
    if (link.startsWith("/studio") || link.startsWith("/api")) continue;
    const res = await request.get(link);
    expect(res.status(), `link ${link}`).toBeLessThan(400);
  }
});
