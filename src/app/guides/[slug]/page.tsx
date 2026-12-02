import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PortableText, type PortableTextBlock, type PortableTextComponents } from "@portabletext/react";
import {
  getGuide,
  getPublishedGuides,
  getPublishedBustleStyles,
  getMergedSite,
} from "@/lib/sanity.queries";
import { pageMetadata, SITE_URL, jsonLdHtml } from "@/lib/metadata";
import SanityImage from "@/components/ui/SanityImage";
import BustleExplorer from "@/components/sections/BustleExplorer";
import FittingChecklist, { type ChecklistItem } from "@/components/sections/FittingChecklist";
import FittingDates from "@/components/sections/FittingDates";
import { getText, fill } from "@/lib/text";
import { BUILT_IN_GUIDES } from "@/lib/builtInGuides";
import { toolText } from "../toolText";

export const revalidate = 60;

export async function generateStaticParams() {
  const guides = (await getPublishedGuides()) ?? [];
  // A guide built into the site (the trouser hem guide) has its own page
  // folder, which also reads its Studio document. Listing it here too would
  // give the build two pages for one URL.
  const builtIn = new Set(BUILT_IN_GUIDES.map((g) => g.slug));
  return guides.filter((guide) => !builtIn.has(guide.slug)).map((guide) => ({ slug: guide.slug }));
}

// Guides can use headings; they match the trouser hem guide's.
const BODY_COMPONENTS: PortableTextComponents = {
  block: {
    h2: ({ children }) => (
      <h2 className="font-cormorant italic text-charcoal text-3xl leading-snug pt-7">{children}</h2>
    ),
  },
};

export async function generateMetadata(props: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const params = await props.params;
  const guide = await getGuide(params.slug);
  if (!guide) return {};
  return pageMetadata({
    path: `/guides/${guide.slug}`,
    title: guide.seo?.title ?? `${guide.title} | Grace Mae`,
    description: guide.seo?.description ?? guide.summary ?? "",

  });
}

/** Each paragraph becomes one checklist item: its first sentence as the title, the rest below. */
function checklistItems(body: unknown[]): ChecklistItem[] {
  return body
    .map((block) => {
      const b = block as { _type?: string; children?: { text?: string }[] };
      if (b._type !== "block") return "";
      return (b.children ?? []).map((c) => c.text ?? "").join("").trim();
    })
    .filter(Boolean)
    .map((text) => {
      const m = text.match(/^(.+?[.!?])\s+([\s\S]*)$/);
      return m ? { lead: m[1], rest: m[2] } : { lead: text, rest: "" };
    });
}

export default async function GuidePage(props: { params: Promise<{ slug: string }> }) {
  const params = await props.params;
  const guide = await getGuide(params.slug);
  if (!guide) notFound();

  // The bustle guide renders the bustle style cards.
  const isBustleGuide = guide.slug === "wedding-dress-bustle-types";
  const bustleStyles = isBustleGuide ? (await getPublishedBustleStyles()) ?? [] : [];
  // The "what to bring" guide is a list, so it reads as a packing checklist.
  const checklist =
    guide.slug === "what-to-bring-to-your-wedding-dress-fitting" && guide.body?.length
      ? checklistItems(guide.body)
      : [];

  // The timeline guide gets a "Your dates" calculator above its steps.
  const isTimelineGuide = guide.slug === "wedding-dress-alterations-timeline";
  const site = isTimelineGuide ? await getMergedSite() : null;
  const text = await getText("tools");

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
          { "@type": "ListItem", position: 2, name: "Guides", item: `${SITE_URL}/guides` },
          {
            "@type": "ListItem",
            position: 3,
            name: guide.title,
            item: `${SITE_URL}/guides/${guide.slug}`,
          },
        ],
      },
      {
        "@type": "Article",
        headline: guide.title,
        description: guide.summary,
        mainEntityOfPage: `${SITE_URL}/guides/${guide.slug}`,
        // Google recommends an image for articles; each guide has its own
        // share card.
        image: `${SITE_URL}/guides/${guide.slug}/opengraph-image`,
        ...(guide._createdAt && { datePublished: guide._createdAt }),
        dateModified: guide._updatedAt,
        author: { "@type": "Person", name: "Grace Mae" },
        publisher: { "@id": `${SITE_URL}/#business` },
      },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdHtml(jsonLd) }} />

      <article>
        <section className="bg-near_black" aria-label="Guide hero">
          <div className="max-w-3xl mx-auto px-6 lg:px-12 pt-36 lg:pt-44 pb-14">
            <nav aria-label="Breadcrumb" className="mb-6">
              <Link href="/guides" className="inline-block py-2 section-label text-gold hover:text-gold_light transition-colors">
                {text.guideBackLink}
              </Link>
            </nav>
            <h1 className="font-cormorant italic text-[clamp(2.75rem,6vw,5.5rem)] leading-[1.02] tracking-[-0.01em] text-ivory">
              {guide.title}
            </h1>
            {guide.summary && (
              <p className="font-jost text-ivory/75 text-base leading-[1.65] max-w-[65ch] mt-6">
                {guide.summary}
              </p>
            )}
          </div>
        </section>

        {guide.heroImage && (
          <div className="relative w-full aspect-[16/7]">
            <SanityImage image={guide.heroImage} fill placeholderLabel="GUIDE_HERO" sizes="100vw" />
          </div>
        )}

        {isBustleGuide && (
          <section className="bg-ivory pt-14 lg:pt-20 px-6" aria-label="Try each bustle">
            <div className="max-w-6xl mx-auto">
              <BustleExplorer
                copy={bustleStyles.map((style) => ({ ...style, slug: style.slug ?? "" }))}
                text={toolText(text, "bustle")}
              />
            </div>
          </section>
        )}

        <section className="bg-ivory py-14 lg:py-20">
          <div className="max-w-3xl mx-auto px-6 lg:px-12">
            {checklist.length > 0 ? (
              <FittingChecklist items={checklist} text={toolText(text, "bag")} />
            ) : guide.body && guide.body.length > 0 && (
              <div className="font-jost text-charcoal/75 text-base leading-[1.65] max-w-[65ch] space-y-5">
                <PortableText value={guide.body as PortableTextBlock[]} components={BODY_COMPONENTS} />
              </div>
            )}

            {site && (
              <div className="mt-14">
                <FittingDates
                  steps={guide.timelineSteps}
                  limitedMode={site.limitedMode}
                  bridalWaitlisted={site.limitedMode && site.waitlistServices.includes("bridal")}
                  reopensLabel={site.reopensLabel}
                  text={toolText(text, "date")}
                />
              </div>
            )}

            {guide.timelineSteps && guide.timelineSteps.length > 0 && (
              <ol className="mt-14 space-y-8 border-t border-blush pt-10">
                {guide.timelineSteps.map((step, i) => (
                  <li key={i} className="grid grid-cols-1 sm:grid-cols-[10rem_1fr] gap-2 sm:gap-6">
                    <p className="font-jost font-medium text-gold_ink text-xs tracking-[0.22em] uppercase pt-1">
                      {step.weeksOut}
                    </p>
                    <div>
                      <h2 className="font-cormorant italic text-charcoal text-2xl leading-snug">
                        {step.title}
                      </h2>
                      {step.detail && (
                        <p className="font-jost text-charcoal/80 text-base leading-[1.7] mt-1 max-w-[65ch]">
                          {step.detail}
                        </p>
                      )}
                    </div>
                  </li>
                ))}
              </ol>
            )}

            {/* The explorer above already carries every style's details; the
                cards only earn their place once there are real photos. */}
            {bustleStyles.some((style) => style.image) && (
              <div className="mt-14 border-t border-blush pt-10">
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-8">
                  {bustleStyles.map((style) => (
                    <li key={style._id} className="border border-blush p-6">
                      {style.image && (
                        <div className="relative w-full aspect-[4/3] overflow-hidden mb-4">
                          <SanityImage
                            image={style.image}
                            fill
                            placeholderLabel="BUSTLE_IMAGE"
                            sizes="(min-width:640px) 50vw, 100vw"
                          />
                        </div>
                      )}
                      <h3 className="font-cormorant italic text-charcoal text-xl">{style.name}</h3>
                      {style.alsoCalled && (
                        <p className="font-jost text-charcoal/75 text-xs mt-1">
                          {fill(text.bustleAlsoCalled, { names: style.alsoCalled })}
                        </p>
                      )}
                      <dl className="mt-3 space-y-1.5 font-jost text-sm text-charcoal/75 leading-[1.65]">
                        {style.typicalPoints && (
                          <div>
                            <dt className="inline font-medium text-charcoal">{text.bustleTypicalPoints}: </dt>
                            <dd className="inline">{style.typicalPoints}</dd>
                          </div>
                        )}
                        {style.bestFor && (
                          <div>
                            <dt className="inline font-medium text-charcoal">{text.bustleBestFor}: </dt>
                            <dd className="inline">{style.bestFor}</dd>
                          </div>
                        )}
                        {style.fabricNotes && (
                          <div>
                            <dt className="inline font-medium text-charcoal">{text.bustleFabric}: </dt>
                            <dd className="inline">{style.fabricNotes}</dd>
                          </div>
                        )}
                      </dl>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <p className="mt-14 pt-8 border-t border-blush font-jost text-charcoal/75 text-sm leading-[1.65]">
              {text.guideQuestions}{" "}
              <Link href="/contact" className="text-gold_ink underline">
                {text.guideQuestionsLink}
              </Link>
              .
            </p>
          </div>
        </section>
      </article>
    </>
  );
}
