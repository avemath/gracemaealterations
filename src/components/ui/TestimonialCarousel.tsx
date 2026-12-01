"use client";

import { useRef, useState } from "react";
import { m as motion, AnimatePresence } from "framer-motion";
import type { SanityTestimonial } from "@/lib/sanity.queries";
import type { TextFor } from "@/lib/cta";
import { fill } from "@/lib/text/fill";

type ReviewsText = TextFor<"reviews">;

const ChevronLeft = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <polyline points="15 18 9 12 15 6" />
  </svg>
);
const ChevronRight = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <polyline points="9 18 15 12 9 6" />
  </svg>
);

/** "Sarah M. · Married August 2024 · Allure · Bustle and hem · Springwood" */
function credentialLine(t: SanityTestimonial, text: ReviewsText): string {
  return [
    t.name,
    t.month ? fill(text.reviewsMarried, { month: t.month }) : null,
    t.dressDesigner,
    t.alterations,
    t.venue,
  ]
    .filter(Boolean)
    .join(" · ");
}

export default function TestimonialCarousel({
  testimonials,
  text,
}: {
  testimonials: SanityTestimonial[];
  /** The Studio's words for the labels and the line under each review. */
  text: ReviewsText;
}) {
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const count = testimonials.length;

  // No autoplay: nothing moves unless the reader asks for it.
  const go = (next: number) => {
    setDirection(next > index ? 1 : -1);
    setIndex((next + count) % count);
  };
  const prev = () => go(index - 1);
  const next = () => go(index + 1);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowLeft") { e.preventDefault(); prev(); }
    if (e.key === "ArrowRight") { e.preventDefault(); next(); }
  };

  const onTouchStart = (e: React.TouchEvent) => {
    touchStart.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  };
  // A sideways swipe changes the quote; a scroll that drifts sideways doesn't.
  const onTouchEnd = (e: React.TouchEvent) => {
    const start = touchStart.current;
    touchStart.current = null;
    if (!start) return;
    const dx = e.changedTouches[0].clientX - start.x;
    const dy = e.changedTouches[0].clientY - start.y;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.5) (dx < 0 ? next : prev)();
  };

  const current = testimonials[index];
  if (!current) return null;

  const variants = {
    enter: (dir: number) => ({ opacity: 0, x: dir * 40 }),
    center: { opacity: 1, x: 0 },
    exit: (dir: number) => ({ opacity: 0, x: dir * -40 }),
  };

  const arrowClass =
    "hidden lg:flex items-center justify-center absolute top-1/2 -translate-y-1/2 w-11 h-11 text-gold_ink hover:text-charcoal transition-colors duration-200";

  return (
    <div
      className="relative"
      role="region"
      aria-roledescription="carousel"
      aria-label={text.reviewsLabel}
      onKeyDown={onKeyDown}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
    >
      {count > 1 && (
        <button
          type="button"
          onClick={prev}
          className={`${arrowClass} -left-14`}
          aria-label={text.reviewsPrevious}
          aria-controls="testimonial-slide"
        >
          <ChevronLeft />
        </button>
      )}

      {/* Every quote is laid out, invisibly, in the same grid cell, so the box
          is always as tall as the longest one: changing quotes never moves the
          page. The visible quote crossfades over it, the old one sliding out
          while the new one slides in, rather than waiting for each other. */}
      <div className="relative grid overflow-hidden">
        {/* Decorative giant quote mark */}
        <span
          className="absolute top-0 left-1/2 -translate-x-1/2 font-cormorant text-gold_ink/10 select-none pointer-events-none leading-none"
          style={{ fontSize: "14rem", lineHeight: 1 }}
          aria-hidden="true"
        >
          &ldquo;
        </span>

        {testimonials.map((t) => (
          <div key={t._id} className="invisible [grid-area:1/1]" aria-hidden="true">
            <Slide testimonial={t} text={text} />
          </div>
        ))}

        {/* The live region announces the new quote when someone changes slide. */}
        <div
          id="testimonial-slide"
          className="relative [grid-area:1/1]"
          role="group"
          aria-roledescription="slide"
          aria-label={fill(text.reviewsSlide, { number: index + 1, total: count })}
          aria-live="polite"
        >
          {/* initial={false} so the first slide is present in the server HTML. */}
          <AnimatePresence custom={direction} initial={false}>
            <motion.div
              key={current._id}
              custom={direction}
              variants={variants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
              className="absolute inset-x-0 top-0"
            >
              <Slide testimonial={current} text={text} />
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {count > 1 && (
        <button
          type="button"
          onClick={next}
          className={`${arrowClass} -right-14`}
          aria-label={text.reviewsNext}
          aria-controls="testimonial-slide"
        >
          <ChevronRight />
        </button>
      )}

      {count > 1 && (
        <div className="flex items-center justify-center gap-1 mt-8">
          {testimonials.map((_, i) => (
            <button
              key={i}
              type="button"
              aria-label={fill(text.reviewsDot, { number: i + 1, total: count })}
              aria-current={i === index ? "true" : undefined}
              onClick={() => go(i)}
              className="w-11 h-11 flex items-center justify-center group"
            >
              <span
                className={`block rounded-full transition-all duration-300 ${
                  i === index
                    ? "w-7 h-1.5 bg-gold forced-colors:bg-[Highlight]"
                    : "w-1.5 h-1.5 bg-charcoal/25 group-hover:bg-gold/70 forced-colors:bg-[CanvasText]"
                }`}
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function Slide({ testimonial, text }: { testimonial: SanityTestimonial; text: ReviewsText }) {
  return (
    <div className="relative z-10 flex flex-col items-center text-center px-4 lg:px-20 pt-12">
      <blockquote className="font-cormorant italic text-charcoal text-xl lg:text-2xl xl:text-[1.65rem] leading-relaxed mb-8 max-w-2xl">
        &ldquo;{testimonial.quote}&rdquo;
      </blockquote>
      <div className="w-8 h-px bg-gold mb-5" aria-hidden="true" />
      <p className="font-jost text-charcoal text-sm font-medium tracking-wide max-w-[48ch]">
        {credentialLine(testimonial, text)}
      </p>
      {testimonial.occasion && (
        <p className="font-jost text-charcoal/75 text-xs tracking-[0.18em] uppercase mt-1">
          {testimonial.occasion}
        </p>
      )}
      {testimonial.source && testimonial.source !== "Direct" && (
        <p className="mt-3 border border-gold/40 px-2.5 py-1 font-jost text-[10px] tracking-[0.16em] uppercase text-gold_ink">
          {fill(text.reviewsVia, { source: testimonial.source })}
        </p>
      )}
    </div>
  );
}
