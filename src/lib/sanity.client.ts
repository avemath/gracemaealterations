import { createClient, type SanityClient, type StegaConfig } from "@sanity/client";

const VALID_ID = /^[a-z0-9-]+$/;

/**
 * Server-side reads. With SANITY_API_READ_TOKEN set (a Viewer token, server
 * only, never NEXT_PUBLIC), the dataset can be made private, so nobody can
 * list documents such as care cards straight from Sanity's public API. Reads
 * stay on published content either way, so drafts never reach the site.
 */
function getSanityClient(): SanityClient | null {
  const fixtures = getFixtureClient();
  if (fixtures) return fixtures;
  const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID ?? "";
  if (!projectId || !VALID_ID.test(projectId)) return null;
  const token = process.env.SANITY_API_READ_TOKEN || undefined;
  return createClient({
    projectId,
    dataset: process.env.NEXT_PUBLIC_SANITY_DATASET || "production",
    apiVersion: "2024-01-01",
    useCdn: true,
    perspective: "published",
    ...(token && { token }),
  });
}

/**
 * Tests only: with SANITY_FIXTURES set to a JSON file of published documents
 * (tests/fixtures/sanity.json, refreshed by scripts/export-sanity-fixtures.mjs),
 * every query runs locally against that file with groq-js, the same GROQ the
 * site sends to Sanity. CI uses it so a slow or empty Sanity can't fail the
 * end-to-end tests. Never used on Vercel.
 */
function getFixtureClient(): SanityClient | null {
  const file = process.env.SANITY_FIXTURES;
  if (!file || process.env.VERCEL) return null;
  let dataset: unknown[] | null = null;
  const fixtureClient = {
    async fetch(query: string, params: Record<string, unknown> = {}) {
      const [{ readFileSync }, { resolve }, { parse, evaluate }] = await Promise.all([
        import("node:fs"),
        import("node:path"),
        import("groq-js"),
      ]);
      dataset ??= JSON.parse(readFileSync(resolve(process.cwd(), file), "utf8")) as unknown[];
      const value = await evaluate(parse(query, { params }), { dataset, params });
      return value.get();
    },
  };
  return fixtureClient as unknown as SanityClient;
}

export let sanityClient: SanityClient | null = getSanityClient();

/**
 * Fields whose words the site compares or looks up rather than shows, so the
 * invisible edit links click-to-edit adds to text must stay off them.
 */
const NOT_EDIT_LINKED = new Set(["_edit", "waitlistServices", "source", "bustleStyle", "bustleTrain", "type", "code", "published"]);

/**
 * Click-to-edit (the Studio's "Edit on the page"): the same reads, but of
 * drafts as well as published content, never cached, and with every piece of
 * text carrying an invisible link back to its field in the Studio, so clicking
 * it opens that field. Only ever used while the Studio has turned draft mode
 * on for the person editing; visitors never get it. Null when the server
 * has no SANITY_API_READ_TOKEN (needed to read drafts) or when tests run on
 * fixtures.
 */
export function getPreviewClient(): SanityClient | null {
  const token = process.env.SANITY_API_READ_TOKEN;
  if (!token || !sanityClient || process.env.SANITY_FIXTURES) return null;
  return sanityClient.withConfig({
    token,
    useCdn: false,
    perspective: "previewDrafts",
    stega: {
      enabled: true,
      studioUrl: "/studio",
      filter: stegaFilter,
    },
  });
}

/**
 * Which Sanity strings get click-to-edit's invisible edit links: none under a
 * field in NOT_EDIT_LINKED, anywhere in its path, and otherwise whatever
 * Sanity leaves out by default (ids, slugs, URLs, dates). Exported for
 * unit/stega-filter.test.mts.
 */
export function stegaFilter(props: Parameters<NonNullable<StegaConfig["filter"]>>[0]): boolean {
  if (props.sourcePath.some((part) => typeof part === "string" && NOT_EDIT_LINKED.has(part))) return false;
  return props.filterDefault(props);
}

/** Unit tests only: swap in a mocked client (null for "no project configured"). */
export function setSanityClientForTests(client: Pick<SanityClient, "fetch"> | null) {
  sanityClient = client as SanityClient | null;
}
