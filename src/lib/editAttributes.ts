// next-sanity re-exports this same function, but importing next-sanity's main
// entry from a server file put its live-preview client code (about 58 KB
// compressed) on every visitor's page.
import { createDataAttribute } from "@sanity/visual-editing/create-data-attribute";

/**
 * Click-to-edit for photos. Every image the queries return carries `_edit`:
 * the id and type of the document it belongs to and its field's path there
 * (see `image()` in sanity.queries.ts). Words get their edit links from stega,
 * which only works on text, so photos need a data-sanity attribute instead.
 *
 * While the Studio's "Edit on the page" is on, `_edit` becomes that attribute
 * (a string, read by SanityImage and the before/after slider). For everyone
 * else it is removed before the page sees it, so visitors' pages stay exactly
 * as they were.
 */

interface EditInfo {
  id: string;
  type: string;
  path: string;
}

function isEditInfo(value: unknown): value is EditInfo {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  return typeof v.id === "string" && typeof v.type === "string" && typeof v.path === "string";
}

function mapEdit(value: unknown, toEdit: (info: EditInfo) => string | undefined): unknown {
  if (Array.isArray(value)) return value.map((item) => mapEdit(item, toEdit));
  if (!value || typeof value !== "object") return value;
  const out: Record<string, unknown> = {};
  for (const [key, child] of Object.entries(value)) {
    if (key === "_edit") {
      const attr = isEditInfo(child) ? toEdit(child) : undefined;
      if (attr) out._edit = attr;
      continue;
    }
    out[key] = mapEdit(child, toEdit);
  }
  return out;
}

/** Draft mode: each image's `_edit` becomes the data-sanity value for its field. */
export function withEditAttributes<T>(result: T): T {
  return mapEdit(result, ({ id, type, path }) =>
    createDataAttribute({
      id: id.replace(/^drafts\./, ""),
      type,
      path,
      baseUrl: "/studio",
    }).toString()
  ) as T;
}

/** Everyone else: no trace of `_edit`. */
export function withoutEditInfo<T>(result: T): T {
  return mapEdit(result, () => undefined) as T;
}
