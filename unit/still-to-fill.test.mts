// "Still to fill in" on the Studio's Start here page: the real query against
// the fixtures, then each rule on its own. Run with `npm run test:unit`.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parse, evaluate } from "groq-js";
import { STILL_TO_FILL_QUERY, stillToFill, SHARP_WIDTH, type StillToFillData } from "../sanity/lib/stillToFill";

const dataset = JSON.parse(readFileSync(new URL("../tests/fixtures/sanity.json", import.meta.url), "utf8"));
const run = async (docs: unknown[]) => (await evaluate(parse(STILL_TO_FILL_QUERY), { dataset: docs })).get() as Promise<StillToFillData>;

const doc = (id: string, type = id) => ({ _id: id, _type: type });
const ALL_FILLED: StillToFillData = {
  servicesPage: { ...doc("servicesPage"), hasHero: true },
  aboutPage: { ...doc("aboutPage"), hasSecondary: true, secondaryWidth: 1600, fittingPhotos: 2 },
  siteSettings: { ...doc("siteSettings"), instagramPhotos: 4, googleBusinessUrl: "https://g.page/x", googleReviewUrl: "https://g.page/x/review" },
  bridal: { ...doc("service-bridal", "service"), gowns: 3 },
};

test("the query reads the live documents and each item points at a real field", async () => {
  const items = stillToFill(await run(dataset));
  const fields: Record<string, string[]> = {
    servicesPage: ["heroImage"],
    aboutPage: ["secondaryImage", "fittingPhotos"],
    siteSettings: ["instagramPosts", "googleBusinessUrl", "googleReviewUrl"],
    service: ["worksWith"],
  };
  for (const item of items) {
    assert.ok(fields[item.type]?.includes(item.path), `${item.key}: ${item.type}.${item.path}`);
    assert.ok(dataset.some((d: { _id: string }) => d._id === item.id), `${item.key} links to ${item.id}`);
  }
  // Today: nobody has added fittings photos, designers or Google links yet.
  const keys = items.map((i) => i.key);
  for (const key of ["fitting", "gowns", "googleBusiness", "googleReview"]) assert.ok(keys.includes(key), key);
});

test("nothing to show once everything is filled in", () => {
  assert.deepEqual(stillToFill(ALL_FILLED), []);
});

test("each empty field adds exactly its own item", () => {
  const cases: [string, StillToFillData][] = [
    ["servicesHero", { ...ALL_FILLED, servicesPage: { ...doc("servicesPage"), hasHero: false } }],
    ["aboutSecondary", { ...ALL_FILLED, aboutPage: { ...ALL_FILLED.aboutPage!, hasSecondary: false, secondaryWidth: null } }],
    ["instagram", { ...ALL_FILLED, siteSettings: { ...ALL_FILLED.siteSettings!, instagramPhotos: 0 } }],
    ["fitting", { ...ALL_FILLED, aboutPage: { ...ALL_FILLED.aboutPage!, fittingPhotos: 0 } }],
    ["gowns", { ...ALL_FILLED, bridal: { ...ALL_FILLED.bridal!, gowns: null } }],
    ["googleBusiness", { ...ALL_FILLED, siteSettings: { ...ALL_FILLED.siteSettings!, googleBusinessUrl: "  " } }],
    ["googleReview", { ...ALL_FILLED, siteSettings: { ...ALL_FILLED.siteSettings!, googleReviewUrl: null } }],
  ];
  for (const [key, data] of cases) assert.deepEqual(stillToFill(data).map((i) => i.key), [key], key);
});

test(`a second About photo under ${SHARP_WIDTH}px wide asks for a sharper one, with its width`, () => {
  const soft = stillToFill({ ...ALL_FILLED, aboutPage: { ...ALL_FILLED.aboutPage!, secondaryWidth: 900 } });
  assert.deepEqual(soft.map((i) => i.key), ["aboutSecondarySharper"]);
  assert.match(soft[0].why, /900 pixels wide/);
  assert.deepEqual(stillToFill({ ...ALL_FILLED, aboutPage: { ...ALL_FILLED.aboutPage!, secondaryWidth: SHARP_WIDTH } }), []);
});

test("no em dashes in anything Grace reads", () => {
  const all = stillToFill({ servicesPage: { ...doc("servicesPage") }, aboutPage: { ...doc("aboutPage"), hasSecondary: true, secondaryWidth: 500 }, siteSettings: doc("siteSettings"), bridal: doc("service-bridal", "service") });
  for (const item of all) assert.doesNotMatch(item.title + item.why, /—/);
});
