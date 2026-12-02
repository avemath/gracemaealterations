import { NextResponse, type NextRequest } from "next/server";

/**
 * An unknown guide, /guides/<slug>, gets the full "This page has come undone."
 * page in the server HTML, so it reads right without JavaScript.
 *
 * Why this is a proxy (Next.js 16's name for middleware; it runs on Node.js):
 * in Next.js (14 through 16) a page that calls
 * notFound() while rendering on request answers 404 with an empty error shell
 * and draws the 404 page in the browser. Only a URL that matches no route gets
 * the prerendered 404 page. So an unknown guide slug is rewritten to such a
 * URL before the guide route renders. Guide slugs still come from Sanity
 * (via /api/guide-slugs), so a new guide needs no code change.
 *
 * It never blocks a real guide: if the list can't be read, the request goes
 * through as before (the guide route still 404s an unknown slug, just without
 * the server-rendered page).
 */

const LIST_TTL_MS = 60_000;
// A slug missing from a list this old is checked against a fresh list first,
// so a guide published a moment ago never 404s.
const RECHECK_AFTER_MS = 5_000;
let list: { at: number; slugs: Set<string> } | null = null;

async function loadSlugs(req: NextRequest): Promise<Set<string> | null> {
  try {
    const res = await fetch(new URL("/api/guide-slugs", req.url), { headers: { accept: "application/json" } });
    if (!res.ok) return null;
    const { slugs } = (await res.json()) as { slugs?: unknown };
    if (!Array.isArray(slugs)) return null;
    list = { at: Date.now(), slugs: new Set(slugs.map(String)) };
    return list.slugs;
  } catch {
    return null;
  }
}

export async function proxy(req: NextRequest) {
  const parts = req.nextUrl.pathname.split("/").filter(Boolean);
  // Only /guides/<slug> itself: not /guides, and not /guides/<slug>/opengraph-image.
  if (parts.length !== 2 || parts[0] !== "guides") return NextResponse.next();
  const slug = decodeURIComponent(parts[1]);

  let slugs = list && Date.now() - list.at < LIST_TTL_MS ? list.slugs : await loadSlugs(req);
  if (slugs && !slugs.has(slug) && list && Date.now() - list.at > RECHECK_AFTER_MS) slugs = await loadSlugs(req);
  if (!slugs || slugs.has(slug)) return NextResponse.next();

  // No route matches this path, so Next.js serves its prerendered 404 page, status 404.
  return NextResponse.rewrite(new URL("/_unknown-guide/404", req.url));
}

export const config = {
  // :path+ matches /guides/<slug> (a bare "/guides/:slug" missed it in Next.js 14),
  // and the function above keeps to exactly two segments.
  matcher: ["/guides/:path+"],
};
