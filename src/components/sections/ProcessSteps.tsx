import Link from "next/link";

export interface ProcessStep {
  title: string;
  body: string;
  note?: string | null;
}

interface ProcessStepsProps {
  sectionLabel: string;
  heading: string;
  ctaText: string;
  ctaLabel: string;
  ctaHref: string;
  steps: ProcessStep[];
}

/**
 * "What to expect": the six steps from first message to pickup.
 *
 * Computers get a calm 3 by 2 grid with a big numeral per step. A sewn thread
 * used to wander across the grid as you scrolled, but at rest it read as a
 * stray line through the headings, so it is gone. Phones get a still,
 * deliberate timeline: one running stitch down the left with a gold knot at
 * each step. Nothing here moves with the scroll.
 */
export default function ProcessSteps({
  sectionLabel,
  heading,
  ctaText,
  ctaLabel,
  ctaHref,
  steps,
}: ProcessStepsProps) {
  const numeral = (i: number) => String(i + 1).padStart(2, "0");
  const note = (text?: string | null) =>
    text ? (
      <span className="font-jost text-[0.65rem] leading-none tracking-[0.18em] uppercase text-gold border border-gold/35 px-1.5 py-1">
        {text}
      </span>
    ) : null;

  return (
    <section className="bg-near_black py-16 lg:py-24 px-6" aria-labelledby="process-heading">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div data-reveal className="text-center mb-14 lg:mb-20">
          <p className="section-label text-gold mb-4">{sectionLabel}</p>
          <h2 id="process-heading" className="font-cormorant italic text-ivory text-4xl lg:text-5xl mb-5">
            {heading}
          </h2>
          <div className="w-12 h-px bg-gold mx-auto" aria-hidden="true" />
        </div>

        {/* ── Computers: 3×2 grid ─────────────────────────── */}
        <ol className="hidden md:grid grid-cols-3 gap-px bg-ivory/8">
          {steps.map((step, i) => (
            <li
              data-reveal
              key={i}
              className="group bg-near_black p-8 lg:p-10 flex flex-col gap-4 transition-colors duration-300 hover:bg-ivory/[0.04]"
            >
              <p
                className="font-cormorant font-light leading-none text-[4.5rem] text-gold/45 transition-colors duration-300 group-hover:text-gold/55"
                aria-hidden="true"
                data-numeral={numeral(i)}
              />
              {/* Same height with or without a note, so the headings in a
                  row line up. */}
              <div className="flex items-center gap-2 h-5">
                <div
                  className="h-px w-6 bg-gold transition-[width] duration-300 group-hover:w-10"
                  aria-hidden="true"
                />
                {note(step.note)}
              </div>
              <h3 className="font-cormorant italic text-ivory text-2xl leading-snug">{step.title}</h3>
              <p className="font-jost text-ivory/80 text-base leading-relaxed">{step.body}</p>
            </li>
          ))}
        </ol>

        {/* ── Phones: a still, sewn timeline ──────────────── */}
        <div className="md:hidden relative">
          {/* One running stitch from the first knot to the last. */}
          <div
            className="absolute left-3 top-3 bottom-3 w-px"
            style={{
              backgroundImage:
                "repeating-linear-gradient(to bottom, rgba(201,168,76,0.55) 0 7px, transparent 7px 12px)",
            }}
            aria-hidden="true"
          />
          <ol className="pl-10">
          {steps.map((step, i) => (
            <li data-reveal key={i} className={`relative ${i > 0 ? "mt-10" : ""}`}>
              <span
                className="absolute -left-10 top-1.5 ml-[7px] w-3 h-3 rounded-full bg-gold ring-4 ring-near_black"
                aria-hidden="true"
              />
              <div className="flex items-center gap-3 mb-2">
                <p
                  className="font-cormorant text-gold/45 text-3xl font-light leading-none"
                  aria-hidden="true"
                  data-numeral={numeral(i)}
                />
                {note(step.note)}
              </div>
              <h3 className="font-cormorant italic text-ivory text-2xl mb-2">{step.title}</h3>
              <p className="font-jost text-ivory/80 text-base leading-relaxed">{step.body}</p>
            </li>
          ))}
          </ol>
        </div>

        {/* CTA */}
        <div data-reveal className="text-center mt-14 lg:mt-16">
          <p className="font-jost text-ivory/75 text-sm tracking-[0.18em] uppercase mb-6">{ctaText}</p>
          <Link href={ctaHref} className="btn-outline-ivory">
            {ctaLabel}
          </Link>
        </div>
      </div>
    </section>
  );
}
