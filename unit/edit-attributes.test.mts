// Click-to-edit for photos: every image the queries return knows which
// document and field it came from, that becomes a data-sanity attribute only
// in draft mode, and visitors never see any of it.
// Run with `npm run test:unit`.
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parse, evaluate } from "groq-js";

process.env.SANITY_RETRY_DELAY_MS = "1";

const { setSanityClientForTests } = await import("../src/lib/sanity.client");
const q = await import("../src/lib/sanity.queries");
const { withEditAttributes, withoutEditInfo } = await import("../src/lib/editAttributes");

const fixtures = JSON.parse(readFileSync(new URL("../tests/fixtures/sanity.json", import.meta.url), "utf8"));
let dataset: unknown[] = fixtures;

/** A client that runs the real query on the fixtures, keeping what it sent. */
let sent: string[] = [];
async function run(query: string, params: Record<string, unknown> = {}) {
  return (await evaluate(parse(query, { params }), { dataset, params })).get();
}
beforeEach(() => {
  sent = [];
  dataset = fixtures;
  setSanityClientForTests({
    fetch: (async (query: string, params?: Record<string, unknown>) => {
      sent.push(query);
      return run(query, params);
    }) as never,
  });
});

test("each image carries its document's id and type and its field path", async () => {
  await q.getAboutPage();
  const raw = await run(sent[0]);
  assert.deepEqual(raw.heroImage._edit, { id: "aboutPage", type: "aboutPage", path: "heroImage" });
  assert.equal(raw.secondaryImage._edit.path, "secondaryImage");
});

test("photos in a list are addressed by their _key", async () => {
  await q.getPortfolioItems();
  const raw = await run(sent[0]);
  assert.ok(raw.length > 0);
  for (const item of raw) {
    assert.deepEqual(item.image._edit, { id: item._id, type: "portfolioItem", path: "image" });
  }

  dataset = [{ _id: "aboutPage", _type: "aboutPage", fittingPhotos: [{ _key: "k1", alt: "Mirror" }] }];
  await q.getAboutPage();
  const about = await run(sent.at(-1)!);
  assert.equal(about.fittingPhotos[0]._edit.path, 'fittingPhotos[_key=="k1"]');

  dataset = [{ _id: "siteSettings", _type: "siteSettings", instagramPosts: [{ _key: "p1", image: { alt: "Hem" } }] }];
  await q.getSiteSettings();
  const site = await run(sent.at(-1)!);
  assert.deepEqual(site.instagramPosts[0].image._edit, {
    id: "siteSettings",
    type: "siteSettings",
    path: 'instagramPosts[_key=="p1"].image',
  });
});

test("visitors get no _edit at all", async () => {
  const about = await q.getAboutPage();
  const portfolio = await q.getPortfolioItems();
  const site = await q.getSiteSettings();
  assert.doesNotMatch(JSON.stringify([about, portfolio, site]), /_edit/);
});

test("in draft mode _edit becomes the data-sanity value for that field", () => {
  const result = withEditAttributes({
    heroImage: { alt: "Grace", _edit: { id: "drafts.aboutPage", type: "aboutPage", path: "heroImage" } },
    fittingPhotos: [{ _edit: { id: "aboutPage", type: "aboutPage", path: 'fittingPhotos[_key=="k1"]' } }],
  });
  assert.equal(result.heroImage.alt, "Grace");
  assert.match(result.heroImage._edit as unknown as string, /id=aboutPage;type=aboutPage;path=heroImage;base=%2Fstudio/);
  assert.match(result.fittingPhotos[0]._edit as unknown as string, /path=fittingPhotos:k1;/);
});

test("withoutEditInfo leaves everything else untouched", () => {
  const input = { a: [{ b: 1, _edit: { id: "x", type: "y", path: "z" } }], c: null, d: "text" };
  assert.deepEqual(withoutEditInfo(input), { a: [{ b: 1 }], c: null, d: "text" });
});
