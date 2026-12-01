import Button from "@/components/ui/Button";
import { reopenYear, type TextFor } from "@/lib/cta";
import { fill } from "@/lib/text/fill";

interface CTABannerProps {
  /** Every page passes its own wording from its Studio document. */
  headline: string;
  subhead: string;
  buttonLabel: string;
  buttonHref?: string;
  /** In limited mode the banner speaks to next year's brides instead. */
  limitedMode?: boolean;
  reopensLabel?: string;
  /** The Studio's words for that limited mode version. */
  text: TextFor<"banner">;
}

export default function CTABanner({
  headline,
  subhead,
  buttonLabel,
  buttonHref = "/contact",
  limitedMode = false,
  reopensLabel = "",
  text,
}: CTABannerProps) {
  const year = reopenYear(reopensLabel);

  const copy = limitedMode
    ? {
        headline: year ? fill(text.bannerHeadlineYear, { year }) : text.bannerHeadline,
        subhead: fill(text.bannerSubhead, { reopens: reopensLabel }),
        buttonLabel: text.bannerButton,
        buttonHref: "/contact?service=bridal",
      }
    : { headline, subhead, buttonLabel, buttonHref };

  return (
    <section className="relative bg-near_black py-20 lg:py-28 px-6 overflow-hidden" aria-labelledby="cta-heading">
      {/* Thin gold lines — top and bottom edges */}
      <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-gold/30 to-transparent" aria-hidden="true" />
      <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-gold/30 to-transparent" aria-hidden="true" />

      <div className="relative z-10 max-w-3xl mx-auto text-center">
        <div data-reveal
            >
          <div className="flex justify-center mb-8">
            <div className="w-16 h-px bg-gold" aria-hidden="true" />
          </div>

          <h2
            id="cta-heading"
            className="font-cormorant italic text-ivory text-[clamp(2rem,3.5vw,3.25rem)] leading-[1.1] mb-5"
          >
            {copy.headline}
          </h2>

          <p className="font-jost text-ivory/80 text-base lg:text-lg leading-[1.65] max-w-[52ch] mx-auto mb-10">
            {copy.subhead}
          </p>

          <Button variant="outline-ivory" href={copy.buttonHref}>
            {copy.buttonLabel}
          </Button>
        </div>
      </div>
    </section>
  );
}
