import { test, expect } from "@playwright/test";

/**
 * Photos become clickable in the Studio's "Edit on the page" through
 * data-sanity attributes, added only in draft mode (see editAttributes.ts and
 * unit/edit-attributes.test.mts). Visitors' pages must not carry them, nor
 * any of the edit information behind them.
 */
for (const path of ["/", "/about", "/services", "/portfolio", "/contact"]) {
  test(`${path}: visitors get no click-to-edit attributes or edit data`, async ({ request }) => {
    const html = await (await request.get(path)).text();
    expect(html).not.toContain("data-sanity");
    expect(html).not.toContain("_edit");
  });
}
