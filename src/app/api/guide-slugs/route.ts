import { getPublishedGuides } from "@/lib/sanity.queries";
import { BUILT_IN_GUIDES } from "@/lib/builtInGuides";

/**
 * Every guide URL that exists: the guides Grace publishes in the Studio plus
 * the built-in ones with their own folder. src/middleware.ts reads this to
 * answer an unknown /guides/<slug> with the full static 404 page.
 *
 * Cached like a page (refreshed every minute, and by the publish webhook). A
 * failed Sanity read throws (see safeFetch), so a refresh during an outage
 * keeps the last good list. With no Sanity project configured it answers 503,
 * and the middleware lets every guide URL through.
 */
export const revalidate = 60;

export async function GET() {
  const guides = await getPublishedGuides();
  if (guides === null) return Response.json({ error: "Sanity isn't configured." }, { status: 503 });
  const slugs = Array.from(new Set([...guides.map((g) => g.slug), ...BUILT_IN_GUIDES.map((g) => g.slug)])).sort();
  return Response.json({ slugs });
}
