"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useFocusTrap } from "@/lib/useFocusTrap";
import { m as motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import SanityImage from "@/components/ui/SanityImage";
import BeforeAfterSliderView from "@/components/ui/BeforeAfterSliderView";
import CTABanner from "@/components/sections/CTABanner";
import type { SanityPortfolioItem } from "@/lib/sanity.queries";
import type { TextFor } from "@/lib/cta";
import { fill } from "@/lib/text/fill";
import { balanceColumns } from "@/lib/masonry";

interface PortfolioPageDataProps {
  heroLabel: string;
  heroHeading: string;
  heroSubtext: string;
  featuredSectionLabel: string;
  featuredHeading: string;
  featuredBody: string;
  featuredLabel: string | null;
  featuredDescription: string | null;
  beforeImage: import("@/lib/sanity.queries").SanityImage | null;
  afterImage: import("@/lib/sanity.queries").SanityImage | null;
  ctaHeadline: string;
  ctaSubhead: string;
  ctaButton: string;
}

type FilterType = "all" | "bridal" | "tailoring" | "custom";

const TYPE_ORDER = ["bridal", "tailoring"];
const TYPE_RANK = (type?: string) => {
  const rank = TYPE_ORDER.indexOf(type ?? "");
  return rank === -1 ? TYPE_ORDER.length : rank;
};

type PortfolioText = TextFor<"portfolio" | "slider" | "banner">;

/** Each filter button's words live in the Studio under this key. */
const FILTERS: { key: keyof PortfolioText; value: FilterType }[] = [
  { key: "portfolioFilterAll", value: "all" },
  { key: "portfolioFilterBridal", value: "bridal" },
  { key: "portfolioFilterTailoring", value: "tailoring" },
  { key: "portfolioFilterCustom", value: "custom" },
];

const CloseIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
    <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
  </svg>
);
const ChevronLeft = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="15 18 9 12 15 6" />
  </svg>
);
const ChevronRight = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="9 18 15 12 9 6" />
  </svg>
);

interface Props {
  items: SanityPortfolioItem[];
  portfolioPageData: PortfolioPageDataProps;
  availability: { limitedMode: boolean; reopensLabel: string };
  /** The Studio's site-wide words for the filters, labels, slider and banner. */
  text: PortfolioText;
}

export default function PortfolioPageContent({ items, portfolioPageData, availability, text }: Props) {
  const [activeFilter, setActiveFilter] = useState<FilterType>("all");
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const filteredRef = useRef<SanityPortfolioItem[]>(items);
  // Focus goes back to the thumbnail that opened the dialog.
  const thumbRefs = useRef<(HTMLDivElement | null)[]>([]);
  const closeLightbox = useCallback(() => setLightboxIndex(null), []);
  /** Which way the photos are moving, so the next one slides in from that side. */
  const [direction, setDirection] = useState(1);
  const step = useCallback((by: -1 | 1) => {
    setDirection(by);
    setLightboxIndex((i) => {
      if (i === null) return i;
      const next = i + by;
      return next < 0 || next >= filteredRef.current.length ? i : next;
    });
  }, []);
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const lightboxRef = useFocusTrap<HTMLDivElement>(lightboxIndex !== null, closeLightbox);

  // "All" leads with bridal work, then tailoring, then everything else.
  // Split into three columns that end level; the lightbox follows the same
  // order, down each column in turn.
  const columns = balanceColumns(
    activeFilter === "all"
      ? [...items].sort((a, b) => TYPE_RANK(a.type) - TYPE_RANK(b.type))
      : items.filter((i) => i.type === activeFilter)
  );
  const filtered = columns.flat();
  const offsets = columns.map((_, c) => columns.slice(0, c).reduce((n, col) => n + col.length, 0));
  filteredRef.current = filtered;

  // Close lightbox when filter changes
  useEffect(() => { setLightboxIndex(null); }, [activeFilter]);

  // Keyboard navigation for lightbox
  const handleKey = useCallback((e: KeyboardEvent) => {
    if (lightboxIndex === null) return;
    if (e.key === "ArrowLeft") step(-1);
    if (e.key === "ArrowRight") step(1);
  }, [lightboxIndex, step]);

  useEffect(() => {
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [handleKey]);

  const lightboxItem = lightboxIndex !== null ? filtered[lightboxIndex] : null;

  return (
    <>
      {/* ── HERO ───────────────────────────────────────────────── */}
      <section
        className="relative flex items-end overflow-hidden bg-near_black"
        style={{ minHeight: "42vh" }}
        aria-label={text.portfolioHeroRegion}
      >
        {/* Subtle texture gradient so the dark bg has depth */}
        <div className="absolute inset-0 bg-gradient-to-br from-near_black via-near_black to-charcoal/60 pointer-events-none" aria-hidden="true" />
        <div className="relative z-10 w-full max-w-7xl mx-auto px-6 lg:px-12 pb-14 pt-36 lg:pt-44">
          <div
            >
            <p className="section-label text-gold mb-4">{portfolioPageData.heroLabel}</p>
              <h1 className="font-cormorant italic text-[clamp(2.75rem,6vw,5.5rem)] leading-[1.02] tracking-[-0.01em] text-ivory mb-5">{portfolioPageData.heroHeading}</h1>
            <div className="w-12 h-px bg-gold mb-5" aria-hidden="true" />
            <p className="font-jost text-ivory/50 text-base max-w-lg leading-relaxed">
              {portfolioPageData.heroSubtext}
            </p>
          </div>
        </div>
      </section>

      {/* ── FILTER PILLS ───────────────────────────────────────── */}
      <section className="bg-ivory px-6 py-6 border-b border-blush" aria-label={text.portfolioFilterRegion}>
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label={text.portfolioFilterGroup}>
            {FILTERS.map((f) => (
              <button
                key={f.value}
                type="button"
                aria-pressed={activeFilter === f.value}
                onClick={() => setActiveFilter(f.value)}
                className={`px-5 min-h-[44px] font-jost font-medium text-xs tracking-[0.16em] uppercase transition-all duration-300 rounded-none ${
                  activeFilter === f.value
                    ? "bg-gold text-charcoal forced-colors:outline forced-colors:outline-2 forced-colors:outline-offset-2"
                    : "border border-blush text-charcoal/75 hover:border-gold/40 hover:text-charcoal"
                }`}
              >
                {text[f.key]}
              </button>
            ))}
            <p className="sr-only" aria-live="polite">
              {fill(filtered.length === 1 ? text.portfolioCountOne : text.portfolioCountMany, { count: filtered.length })}
            </p>
          </div>
        </div>
      </section>

      {/* ── FEATURED TRANSFORMATION (before/after slider) ─────── */}
      <section className="bg-ivory px-6 pt-12 pb-0" aria-label={text.portfolioFeaturedRegion}>
        <div className="max-w-7xl mx-auto">
          <div data-reveal
              className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-16 items-center"
            >
            {/* Slider */}
            <BeforeAfterSliderView
              beforeImage={portfolioPageData.beforeImage}
              afterImage={portfolioPageData.afterImage}
              label={portfolioPageData.featuredLabel ?? undefined}
              description={portfolioPageData.featuredDescription ?? undefined}
              text={text}
            />

            {/* Text callout */}
            <div>
              <p className="section-label mb-4">{portfolioPageData.featuredSectionLabel}</p>
              <h2 className="font-cormorant italic text-charcoal text-3xl lg:text-4xl mb-5 leading-snug">
                {portfolioPageData.featuredHeading}
              </h2>
              <div className="w-10 h-px bg-gold mb-6" aria-hidden="true" />
              <p className="font-jost text-charcoal/80 text-base leading-relaxed">
                {portfolioPageData.featuredBody}
              </p>
            </div>
          </div>

          {/* Divider */}
          <div className="mt-12 border-t border-blush" aria-hidden="true" />
        </div>
      </section>

      {/* ── MASONRY GRID ───────────────────────────────────────── */}
      <section className="bg-ivory px-6 py-8 lg:py-12" aria-label={text.portfolioGalleryRegion}>
        <div className="max-w-7xl mx-auto">
          <AnimatePresence mode="wait">
            <div data-reveal
              key={activeFilter}
              className="columns-2 gap-2.5 sm:gap-3 lg:columns-auto lg:flex lg:items-start lg:gap-4"
            >
              {/* Three real columns from lg up. Below that the column wrappers
                  step aside (display: contents) and the photos flow through
                  two CSS columns in the same order, phones included (one
                  photo per row made the page about 15,000px tall). */}
              {columns.map((col, c) => (
              <div key={c} className="contents lg:block lg:flex-1 lg:min-w-0">
              {col.map((item, j) => { const i = offsets[c] + j; return (
                // The case study link sits beside the photo button, not inside
                // it: a link nested in a role="button" is an interactive
                // element inside another, which screen readers mangle.
                <div
                  data-reveal
                  key={item._id}
                  style={{ "--reveal-delay": `${Math.min(i, 8) * 60}ms` } as React.CSSProperties}
                  className="group relative break-inside-avoid mb-4 sm:mb-3 lg:mb-4"
                >
                  {/* The photo and its case study link share a box, so the link
                      sits on the photo, never over the caption under it. */}
                  <div className="relative">
                  <div
                    ref={(el) => { thumbRefs.current[i] = el; }}
                    className="relative overflow-hidden cursor-pointer"
                    onClick={() => setLightboxIndex(i)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key !== "Enter" && e.key !== " ") return;
                      // Without this, the browser delivers the key's default
                      // activation to whatever holds focus once the dialog opens,
                      // which is the close button, so the lightbox shut itself
                      // instantly for keyboard users.
                      e.preventDefault();
                      setLightboxIndex(i);
                    }}
                    aria-label={fill(text.portfolioView, { item: item.label })}
                  >
                    <SanityImage
                      image={item.image}
                      placeholderLabel={`PORTFOLIO_IMAGE_${i + 1}`}
                      placeholderRatio={i % 3 === 1 ? "landscape" : "portrait"}
                      alt={item.image?.alt ?? item.label}
                      sizes="(min-width: 1024px) 33vw, 50vw"
                    />
                    {/* Hover and keyboard-focus overlay */}
                    <div className="absolute inset-0 bg-charcoal/0 group-hover:bg-charcoal/50 group-focus-within:bg-charcoal/50 transition-all duration-500" aria-hidden="true" />
                    {/* Label, slides up on hover; always shown on touch screens.
                        Phones show it under the photo instead (below). */}
                    <div className="hidden sm:block absolute bottom-0 left-0 right-0 p-4 translate-y-full group-hover:translate-y-0 group-focus-within:translate-y-0 transition-transform duration-400 ease-out touch:translate-y-0 touch:pt-12 touch:bg-gradient-to-t touch:from-near_black/85 touch:via-near_black/50 touch:to-transparent">
                      <p className="font-cormorant italic text-ivory text-lg leading-tight">{item.label}</p>
                      {item.caption && (
                        <p className="font-jost text-ivory/75 text-xs leading-snug mt-1">{item.caption}</p>
                      )}
                      <div className="w-5 h-px bg-gold mt-1.5" aria-hidden="true" />
                    </div>
                    {/* Expand icon */}
                    <div className="absolute top-3 right-3 w-7 h-7 bg-ivory/0 group-hover:bg-ivory/20 flex items-center justify-center opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-all duration-400">
                      <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                        <line x1="7" y1="0" x2="7" y2="14" stroke="white" strokeWidth="1.25" />
                        <line x1="0" y1="7" x2="14" y2="7" stroke="white" strokeWidth="1.25" />
                      </svg>
                    </div>
                  </div>
                  {item.slug && (
                    <Link
                      href={`/portfolio/${item.slug}`}
                      className="absolute bottom-3 right-3 z-10 font-jost text-[10px] tracking-[0.16em] uppercase text-ivory bg-near_black/70 px-2.5 py-1.5 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 focus-visible:opacity-100 transition-opacity duration-300 touch:opacity-100 touch:top-3 touch:bottom-auto touch:py-2.5"
                    >
                      {text.portfolioCaseStudy}
                      <span className="sr-only">: {item.label}</span>
                    </Link>
                  )}
                  </div>
                  {/* Phones: two photos a row is too narrow to lay words over
                      a photo, so the label and caption sit underneath. */}
                  <div className="sm:hidden pt-2">
                    <p className="font-cormorant italic text-charcoal text-[15px] leading-tight">{item.label}</p>
                    {item.caption && (
                      <p className="font-jost text-charcoal/75 text-[13px] leading-snug mt-1">{item.caption}</p>
                    )}
                  </div>
                </div>
              ); })}
              </div>
              ))}
            </div>
          </AnimatePresence>

          {filtered.length === 0 && (
            <div className="text-center py-24">
              <p className="font-cormorant italic text-charcoal/75 text-2xl">{text.portfolioEmpty}</p>
            </div>
          )}
        </div>
      </section>

      {/* ── LIGHTBOX ───────────────────────────────────────────── */}
      <AnimatePresence>
        {lightboxItem && lightboxIndex !== null && (
          <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              ref={lightboxRef}
              className="fixed inset-0 z-50 flex items-center justify-center bg-near_black/96 p-4 lg:p-8"
              onClick={closeLightbox}
              // Phones: swipe sideways for the next photo, down to close.
              onTouchStart={(e) => { swipe.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }; }}
              onTouchEnd={(e) => {
                const start = swipe.current;
                swipe.current = null;
                if (!start) return;
                const dx = e.changedTouches[0].clientX - start.x;
                const dy = e.changedTouches[0].clientY - start.y;
                if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.5) step(dx < 0 ? 1 : -1);
                else if (dy > 90 && dy > Math.abs(dx) * 1.5) closeLightbox();
              }}
              role="dialog"
              aria-modal="true"
              aria-label={fill(text.portfolioLightbox, { item: lightboxItem.label })}
            >
            {/* Close, first in tab order */}
            <button
              type="button"
              className="absolute top-5 right-5 w-11 h-11 flex items-center justify-center text-ivory hover:text-gold transition-colors z-10"
              onClick={closeLightbox}
              aria-label={text.portfolioClose}
            >
              <CloseIcon />
            </button>

            {/* Prev / Next stay mounted at either end (aria-disabled, not
                removed or disabled), so focus never falls out of the dialog. */}
            <button
              type="button"
              className="absolute left-4 lg:left-6 w-11 h-11 flex items-center justify-center text-ivory hover:text-gold transition-colors z-10 aria-disabled:opacity-25 aria-disabled:hover:text-ivory aria-disabled:cursor-default"
              onClick={(e) => { e.stopPropagation(); step(-1); }}
              aria-label={text.portfolioPrevious}
              aria-disabled={lightboxIndex === 0}
            >
              <ChevronLeft />
            </button>

            <button
              type="button"
              className="absolute right-4 lg:right-6 w-11 h-11 flex items-center justify-center text-ivory hover:text-gold transition-colors z-10 aria-disabled:opacity-25 aria-disabled:hover:text-ivory aria-disabled:cursor-default"
              onClick={(e) => { e.stopPropagation(); step(1); }}
              aria-label={text.portfolioNext}
              aria-disabled={lightboxIndex === filtered.length - 1}
            >
              <ChevronRight />
            </button>

            {/* Image */}
            {/* The whole photo, at its own shape: most of the work is portrait,
                and a fixed landscape frame cropped gowns to the waist. */}
            <motion.div
              key={lightboxIndex}
              initial={{ x: direction * 36, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="relative max-w-3xl w-full"
              onClick={(e) => e.stopPropagation()}
            >
              <SanityImage
                image={lightboxItem.image}
                placeholderLabel={lightboxItem.label}
                placeholderRatio="landscape"
                alt={lightboxItem.image?.alt ?? lightboxItem.label}
                sizes="(min-width: 1024px) 768px, 100vw"
                className="!object-contain !w-auto !h-auto max-w-full max-h-[calc(100svh-9rem)] mx-auto"
              />
              {/* Caption bar */}
              <div className="flex items-start justify-between gap-6 mt-4 px-1">
                <div>
                  <p className="font-cormorant italic text-ivory/80 text-base">{lightboxItem.label}</p>
                  {lightboxItem.caption && (
                    <p className="font-jost text-ivory/75 text-sm leading-relaxed mt-1">
                      {lightboxItem.caption}
                    </p>
                  )}
                </div>
                <p className="font-jost text-ivory/70 text-xs tracking-widest flex-shrink-0 mt-1">
                  {lightboxIndex + 1} / {filtered.length}
                </p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <CTABanner
        headline={portfolioPageData.ctaHeadline}
        subhead={portfolioPageData.ctaSubhead}
        buttonLabel={portfolioPageData.ctaButton}
        limitedMode={availability.limitedMode}
        reopensLabel={availability.reopensLabel}
        text={text}
      />
    </>
  );
}
