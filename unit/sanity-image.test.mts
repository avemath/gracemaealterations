// Photo addresses. @sanity/image-url 2 replaced its default export with
// createImageUrlBuilder; every photo on the site goes through urlFor.
// Run with `npm run test:unit`.
import { test } from "node:test";
import assert from "node:assert/strict";

process.env.NEXT_PUBLIC_SANITY_PROJECT_ID = "abc123";
process.env.NEXT_PUBLIC_SANITY_DATASET = "production";
const { urlFor } = await import("../src/lib/sanity.image");

const image = { asset: { _ref: "image-0123456789abcdef0123456789abcdef01234567-1200x800-jpg" } };

test("builds a Sanity CDN address for the project and dataset", () => {
  assert.equal(
    urlFor(image).url(),
    "https://cdn.sanity.io/images/abc123/production/0123456789abcdef0123456789abcdef01234567-1200x800.jpg"
  );
});

test("keeps sizing options", () => {
  const url = new URL(urlFor(image).width(600).auto("format").url());
  assert.equal(url.searchParams.get("w"), "600");
  assert.equal(url.searchParams.get("auto"), "format");
});
