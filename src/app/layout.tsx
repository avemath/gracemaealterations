import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { draftMode } from "next/headers";
import { stegaClean } from "@sanity/client/stega";
import { VisualEditing } from "next-sanity";
import PreviewBar from "@/components/layout/PreviewBar";
import { Analytics } from "@vercel/analytics/react";
import "@/styles/globals.css";
import SiteChrome from "@/components/layout/SiteChrome";
import StickyMobileCTA from "@/components/layout/StickyMobileCTA";
import StickyDesktopCTA from "@/components/layout/StickyDesktopCTA";
import MotionProvider from "@/components/layout/MotionProvider";
import RevealObserver from "@/components/layout/RevealObserver";
import {
  getMergedSite,
  getMergedServices,
  getPublishedGuides,
  getPublishedLandingPages,
  getPolicies,
} from "@/lib/sanity.queries";
import { SITE_URL, jsonLdHtml, LANDING_SLUGS } from "@/lib/metadata";
import { BUILT_IN_GUIDES } from "@/lib/builtInGuides";
import { getText } from "@/lib/text";
import { pickText } from "@/lib/cta";

// Self-hosted, so nothing is fetched from Google. Gelasio is drawn to
// Georgia's shapes and widths (Georgia was the site's heading font until
// September 2026), so it reads the same on every phone and computer, and
// Georgia itself is a near-exact stand-in while it loads. Figtree is a warm,
// open sans for the body. Newsreader, and before it Cormorant Garamond and
// Jost, were tried and dropped. The constants' names become the font family
// names (tests/brand.spec.ts checks them). The CSS variable names are
// historical: every font-cormorant and font-jost class on the site picks
// these up.
const gelasio = localFont({
  src: [
    { path: "../fonts/gelasio-latin-wght-normal.woff2", style: "normal", weight: "400 700" },
    { path: "../fonts/gelasio-latin-wght-italic.woff2", style: "italic", weight: "400 700" },
  ],
  variable: "--font-cormorant",
  display: "swap",
  fallback: ["Georgia", "Times New Roman", "serif"],
  // Gelasio shares Georgia's metrics, so no size-adjusted fallback is needed.
  adjustFontFallback: false,
});
const figtree = localFont({
  src: [
    { path: "../fonts/figtree-latin-wght-normal.woff2", style: "normal", weight: "300 900" },
    { path: "../fonts/figtree-latin-wght-italic.woff2", style: "italic", weight: "300 900" },
  ],
  variable: "--font-jost",
  display: "swap",
  fallback: ["system-ui", "-apple-system", "Segoe UI", "Helvetica Neue", "Arial", "sans-serif"],
  adjustFontFallback: "Arial",
});

/** First dollar figure in a range like "$75 – $450+", or null when quoted. */
function minPrice(range?: string): number | null {
  const match = range?.match(/\$\s?([\d,]+)/);
  return match ? Number(match[1].replace(/,/g, "")) : null;
}

// Colors the phone's browser bar to match the dark header.
export const viewport: Viewport = { themeColor: "#242020" };

// ── METADATA ──────────────────────────────────────────────────
export async function generateMetadata(): Promise<Metadata> {
  // Meta tags leave the page, so never with "Edit on the page"'s invisible
  // edit links in them.
  const site = stegaClean(await getMergedSite());
  return {
    metadataBase: new URL("https://gracemaealterations.com"),
    title: {
      default: `${site.name} | Bridal & Clothing Alterations | Pittsburgh, PA`,
      template: "%s | Grace Mae",
    },
    description: site.metaDescription,
    openGraph: {
      type: "website",
      locale: "en_US",
      url: "https://gracemaealterations.com",
      siteName: site.businessName,
      title: `${site.name} | Bridal & Clothing Alterations | Pittsburgh, PA`,
      description: site.metaDescription,
      // No images here on purpose: Next resolves the opengraph-image route.
    },
    twitter: {
      card: "summary_large_image",
      title: `${site.name} | Bridal Alterations | Pittsburgh, PA`,
      description: site.metaDescription,
    },
    robots: {
      index: true,
      follow: true,
      googleBot: { index: true, follow: true },
    },
  };
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [site, services, guides, policies, landingPages, text] = await Promise.all([
    getMergedSite(),
    getMergedServices(),
    getPublishedGuides(),
    getPolicies(),
    getPublishedLandingPages(),
    getText("site"),
  ]);
  // The header, footer and sticky buttons are client components: each gets
  // only its own words from the Studio.
  const ctaText = pickText(text, "cta");
  const partyWaitlisted = site.limitedMode && site.waitlistServices.includes("party");
  // Guides (the Studio's, then the built-in ones), then the landing pages,
  // which otherwise nothing on the site links to.
  const builtInSlugs = new Set(BUILT_IN_GUIDES.map((guide) => guide.slug));
  const guideLinks = [
    ...(guides ?? [])
      .filter((guide) => !builtInSlugs.has(guide.slug))
      .map((guide) => ({ title: guide.title, slug: guide.slug })),
    ...BUILT_IN_GUIDES.map((guide) => ({ title: guide.title, slug: guide.slug })),
    ...(landingPages ?? [])
      .filter((page) => LANDING_SLUGS.includes(page.slug))
      .map((page) => ({ title: page.title, slug: page.slug, href: `/${page.slug}` })),
  ];

  // ── STRUCTURED DATA (one @graph) ─────────────────────────────
  // Street address intentionally omitted: home based, appointment only.
  // No telephone: the contact form is the only channel.
  const BUSINESS_ID = `${SITE_URL}/#business`;

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "LocalBusiness",
        "@id": BUSINESS_ID,
        name: site.businessName,
        alternateName: site.name,
        description: site.metaDescription,
        url: SITE_URL,
        email: site.email,
        image: `${SITE_URL}/opengraph-image`,
        priceRange: "$$",
        address: {
          "@type": "PostalAddress",
          addressLocality: "Pittsburgh",
          addressRegion: "PA",
          addressCountry: "US",
        },
        areaServed: "Pittsburgh, PA",
        sameAs: [site.instagramUrl, site.googleBusinessUrl].filter(Boolean),
        knowsAbout: [
          "Bridal Alterations",
          "Wedding Dress Alterations",
          "Clothing Tailoring",
          "Seamstress Services",
          "Garment Repair",
        ],
        founder: {
          "@type": "Person",
          name: site.name,
          jobTitle: "Bridal seamstress and designer",
          alumniOf: {
            "@type": "EducationalOrganization",
            name: "Indiana University of Pennsylvania",
          },
          hasCredential: {
            "@type": "EducationalOccupationalCredential",
            credentialCategory: "degree",
            educationalLevel: "Bachelor of Science",
            name: "B.S. Fashion & Apparel Design",
            recognizedBy: {
              "@type": "EducationalOrganization",
              name: "Indiana University of Pennsylvania",
            },
          },
        },
      },
      ...services.map((service) => ({
        "@type": "Service",
        "@id": `${SITE_URL}/services#${service.id}`,
        name: service.title,
        description: service.shortDescription,
        serviceType: service.title,
        provider: { "@id": BUSINESS_ID },
        areaServed: "Pittsburgh, PA",
        ...(minPrice(service.priceRange) !== null && {
          offers: {
            "@type": "Offer",
            priceSpecification: {
              "@type": "PriceSpecification",
              minPrice: minPrice(service.priceRange),
              priceCurrency: "USD",
            },
          },
        }),
      })),
    ],
  };

  return (
    <html lang="en" className={`${gelasio.variable} ${figtree.variable}`}>
      <head>
        {/* Every hero and portfolio image comes from here; opening the
            connection early saves a round trip on the LCP image. */}
        <link rel="preconnect" href="https://cdn.sanity.io" crossOrigin="anonymous" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: jsonLdHtml(jsonLd) }}
        />
      </head>
      <body className="bg-ivory text-charcoal antialiased">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[100] focus:bg-ivory focus:text-charcoal focus:px-5 focus:py-3 focus:border focus:border-charcoal focus:font-jost focus:text-sm"
        >
          {text.navSkip}
        </a>
        <RevealObserver />
        <MotionProvider>
        <SiteChrome
          site={{
            siteName: site.name,
            businessName: site.businessName,
            location: site.location,
            availability: site.availability,
            instagram: site.instagram,
            instagramUrl: site.instagramUrl,
            email: site.email,
            googleReviewUrl: site.googleReviewUrl || undefined,
            guides: guideLinks,
            hasPolicies: !!policies,
            limitedMode: site.limitedMode,
            reopensLabel: site.reopensLabel,
          }}
          text={pickText(text, "nav", "footer", "cta")}
        >
          <main id="main-content">{children}</main>
        </SiteChrome>
        </MotionProvider>
        {/* The bridal party page's sticky button follows the party lane. */}
        <StickyMobileCTA limitedMode={site.limitedMode} reopensLabel={site.reopensLabel} partyWaitlisted={partyWaitlisted} text={ctaText} />
        <StickyDesktopCTA limitedMode={site.limitedMode} reopensLabel={site.reopensLabel} partyWaitlisted={partyWaitlisted} text={ctaText} />
        <Analytics />
        {/* The Studio's "Edit on the page": outlines on every editable piece
            of text, and a refresh as soon as a change is made. Only for the
            person editing; visitors never load it. */}
        {draftMode().isEnabled && (
          <>
            <VisualEditing />
            <PreviewBar />
          </>
        )}
      </body>
    </html>
  );
}
