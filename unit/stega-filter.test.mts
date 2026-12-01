// "Edit on the page" hides edit links in Sanity text (stega). Fields the site
// compares or uses as values must never carry them, and anything that leaves
// the page (titles, meta tags, structured data) is cleaned.
// Run with `npm run test:unit`.
import { test } from "node:test";
import assert from "node:assert/strict";
// The encoder @sanity/client itself uses for stega.
import { vercelStegaCombine } from "@vercel/stega";

const { stegaFilter } = await import("../src/lib/sanity.client");
const { brandTitle, jsonLdHtml, shortDescription, pageMetadata } = await import("../src/lib/metadata");

const STEGA = /[​‌‍⁢⁣﻿]|[\u{E0000}-\u{E007F}]/u;
const edit = (text: string) => vercelStegaCombine(text, { origin: "sanity.io", href: "/studio/intent/edit/id=x" });

function filter(sourcePath: (string | number)[], value = "bridal") {
  let askedDefault = false;
  const result = stegaFilter({
    sourcePath,
    sourceDocument: { _id: "x", _type: "siteSettings" },
    resultPath: sourcePath,
    value,
    filterDefault: () => {
      askedDefault = true;
      return true;
    },
  } as never);
  return { result, askedDefault };
}

test("values the site compares or looks up never get edit links", () => {
  for (const field of ["waitlistServices", "source", "bustleStyle", "bustleTrain", "type", "code", "published", "_edit"]) {
    assert.equal(filter([field]).result, false, `${field} on its own`);
    assert.equal(filter([field, 0]).result, false, `${field} in a list`);
    assert.equal(filter(["parent", field]).result, false, `${field} nested`);
    assert.equal(filter([field, "id"]).result, false, `under ${field}`);
  }
});

test("everything else follows Sanity's own rules", () => {
  const words = filter(["statusMessage"], "Taking small repairs only.");
  assert.equal(words.result, true);
  assert.equal(words.askedDefault, true);
  assert.equal(filter(["processSteps", 2, "title"]).askedDefault, true);
});

test("a stega string really carries hidden characters (so the tests below mean something)", () => {
  assert.match(edit("Guides"), STEGA);
});

test("titles keep one brand ending, with or without edit links", () => {
  const raw = edit("Wedding Dress Alteration Guides | Grace Mae | Pittsburgh");
  assert.equal(brandTitle(raw), "Wedding Dress Alteration Guides | Grace Mae");
  const meta = pageMetadata({ title: raw, description: edit("Timelines and bustles."), path: "/guides" });
  assert.doesNotMatch(JSON.stringify(meta), STEGA);
  assert.equal(meta.description, "Timelines and bustles.");
});

test("structured data and descriptions come out clean", () => {
  const html = jsonLdHtml({ "@type": "LocalBusiness", name: edit("Grace Mae Alterations"), nested: [{ description: edit("Bridal") }] });
  assert.doesNotMatch(html, STEGA);
  assert.match(html, /"name":"Grace Mae Alterations"/);
  assert.equal(shortDescription(edit("A short line.")), "A short line.");
});
