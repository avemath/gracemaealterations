import { stegaClean } from "@sanity/client/stega";
import type { Metadata } from "next";

export const SITE_URL = "https://gracemaealterations.com";
export const SITE_NAME = "Grace Mae Alterations";

/** The home share card, for routes with no opengraph-image of their own. */
/**
 * The landing pages at the site root; the sitemap lists only these. Each one
 * needs its own route folder, src/app/<slug>/page.tsx (see src/app/_landing).
 */
export const LANDING_SLUGS = ["david-s-bridal-dress-alterations", "bridal-party-alterations"];

/**
 * Small print a landing page shows when its Studio "Small print" box is
 * empty. A page named after another company says plainly that it isn't them.
 */
export const LANDING_SMALL_PRINT: Record<string, string> = {
  "david-s-bridal-dress-alterations":
    "Grace Mae Alterations is independent and not affiliated with David's Bridal.",
};

export const FALLBACK_OG_IMAGE = "/opengraph-image";

interface PageMeta {
  title: string;
  description: string;
  /** Route path, e.g. "/services". Use "/" for the home page. */
  path: string;
  /**
   * Share image for routes without their own opengraph-image file. Leave it
   * out on routes that have one: an image set here overrides the file.
   */
  image?: string;
}

const BRAND_TAIL = /\s*\|\s*(?:Grace Mae(?: Alterations)?|Pittsburgh(?:,\s*PA)?)\s*$/i;

/**
 * Every tab title ends in exactly "| Grace Mae". Titles typed in the Studio
 * drift ("| Grace Mae | Pittsburgh", "| Grace Mae Alterations"), so any mix
 * of those endings is trimmed and the one ending put back.
 */
export function brandTitle(title: string): string {
  // stegaClean: in the Studio's "Edit on the page", Sanity text carries
  // invisible edit links, which would stop the ending from matching.
  let t = stegaClean(title).trim();
  while (BRAND_TAIL.test(t)) t = t.replace(BRAND_TAIL, "");
  return `${t} | Grace Mae`;
}

/**
 * Per-page metadata with a self canonical. Share images come from each
 * route's own opengraph-image file; routes without one pass FALLBACK_OG_IMAGE.
 */
export function pageMetadata({ title: rawTitle, description: rawDescription, path, image }: PageMeta): Metadata {
  // Titles and meta tags leave the page, so never with "Edit on the page"'s
  // invisible edit links in them.
  const title = brandTitle(rawTitle);
  const description = stegaClean(rawDescription);
  const url = path === "/" ? SITE_URL : `${SITE_URL}${path}`;
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      locale: "en_US",
      siteName: SITE_NAME,
      title,
      description,
      url,
      ...(image && { images: [{ url: image, width: 1200, height: 630 }] }),
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      ...(image && { images: [image] }),
    },
  };
}

export const PAGE_META: Record<string, PageMeta> = {
  home: {
    path: "/",
    title: "Bridal Alterations & Tailoring in Pittsburgh | Grace Mae",
    description:
      "Former David's Bridal lead alterations specialist. Itemized quotes, honest timelines. Tailoring open now; 2027 bridal waitlist.",
  },
  services: {
    path: "/services",
    title: "Wedding Dress Alterations & Prices in Pittsburgh | Grace Mae",
    description:
      "Hems, bustles, bodice work and everyday tailoring in Pittsburgh, with price ranges and typical timelines.",
  },
  portfolio: {
    path: "/portfolio",
    title: "Real Wedding Dress Alterations, Before & After | Grace Mae",
    description:
      "Bustles, hems, sleeves and fittings on real Pittsburgh brides' gowns, with designer and alteration details.",
  },
  about: {
    path: "/about",
    title: "Meet Grace, Pittsburgh Bridal Seamstress | Grace Mae",
    description:
      "Formally trained designer and former Lead Alterations Specialist at David's Bridal, now fitting one client at a time.",
  },
  contact: {
    path: "/contact",
    title: "Book Tailoring or Join the 2027 Bridal Waitlist | Grace Mae",
    description:
      "Send photos and details and I'll reply personally. Tailoring and repairs open now in Pittsburgh.",
  },
};

/**
 * JSON-LD for a <script> tag. Text from Sanity goes in here, so "<" is escaped:
 * a title containing "</script>" can't end the tag and run as page script.
 */
export function jsonLdHtml(data: unknown): string {
  // Structured data is read by search engines, never edited on the page, so
  // "Edit on the page"'s invisible edit links come out first.
  return JSON.stringify(stegaClean(data)).replace(/</g, "\\u003c");
}

/** Shortens text for a meta description at a word boundary, never mid-word. */
export function shortDescription(text: string | undefined, max = 155): string {
  const t = stegaClean(text ?? "").replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max - 1);
  const sentence = cut.lastIndexOf(". ");
  if (sentence > max * 0.6) return cut.slice(0, sentence + 1);
  return cut.slice(0, cut.lastIndexOf(" ")).replace(/[,;:]$/, "") + "…";
}
