/**
 * export-sanity-fixtures.mjs
 * Writes tests/fixtures/sanity.json: every published document the site reads,
 * so CI runs the end-to-end tests against a fixed copy of the content instead
 * of live Sanity (see getFixtureClient in src/lib/sanity.client.ts).
 *
 * Usage:
 *   npm run fixtures:export
 *
 * Re-run it and commit the file when content the tests check changes in the
 * Studio. Care cards are never exported: they carry clients' first names and
 * are private by design. One made-up test card (TEST_CARE_CARD, no client
 * name, photos borrowed from the portfolio) is added instead, so the care
 * pages can be tested. Drafts are never exported either. Uses the public CDN,
 * so no token is needed.
 */

import { createClient } from "@sanity/client";
import { writeFileSync, mkdirSync } from "fs";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const out = resolve(root, "tests/fixtures/sanity.json");

const client = createClient({
  projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || "qv75bufa",
  dataset: process.env.NEXT_PUBLIC_SANITY_DATASET || "production",
  apiVersion: "2024-01-01",
  useCdn: false,
  perspective: "published",
});

const docs = await client.fetch(`*[!(_id in path("drafts.**")) && _type != "careCard"]`);

// Test data only: never in Sanity, never on the site.
const photos = docs.filter((d) => d._type === "portfolioItem" && d.image?.asset?._ref).slice(0, 2);
const TEST_CARE_CARD = {
  _id: "careCard-fixture",
  _type: "careCard",
  code: "fixturecard01",
  active: true,
  garment: "Wedding gown",
  fabric: "Satin with a lace overlay",
  workDone: "Hem shortened, bodice taken in, three-point American bustle added.",
  completedOn: "2026-10-03",
  careNotes: [
    { _key: "n1", _type: "careSection", heading: "Storing it", body: "Test care note: hang it in a breathable bag, out of sunlight." },
    { _key: "n2", _type: "careSection", heading: "Cleaning", body: "Test care note: ask a cleaner who handles bridal fabrics." },
  ],
  ...(photos.length === 2 && {
    beforeImage: { _type: "image", asset: photos[0].image.asset, alt: "Test before photo" },
    afterImage: { _type: "image", asset: photos[1].image.asset, alt: "Test after photo" },
  }),
  bustleStyle: "american",
  bustleTrain: "chapel",
  bustlePoints: 3,
  bustleSteps: "Find the ribbon loops under the train.\nLift each loop to the hook above it.\nFluff the skirt so the folds fall evenly.",
};
docs.push(TEST_CARE_CARD);
docs.sort((a, b) => a._id.localeCompare(b._id));
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, JSON.stringify(docs, null, 1) + "\n");

const types = {};
for (const d of docs) types[d._type] = (types[d._type] ?? 0) + 1;
console.log(`${docs.length} documents written to tests/fixtures/sanity.json`);
console.log(types);
