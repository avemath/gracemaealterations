import type { TextFor } from "@/lib/cta";
import { fill } from "@/lib/text/fill";

interface Props {
  /** Grace's own words from the Studio. When set, the box says exactly this. */
  message?: string;
  /** The Studio's "Hide the gold box". */
  hidden?: boolean;
  limitedMode: boolean;
  reopensLabel: string;
  /** The full canonical availability paragraph, read to screen readers after the label. */
  limitedNote: string;
  /** Fallback line when the whole site is open. */
  bookingNote: string;
  className?: string;
  /** The Studio's words for the two lanes. */
  text: TextFor<"pill">;
}

/**
 * States both lanes at once: what Grace can take today, and when the rest
 * reopens. Static dot, no ping: this is information, not an alert.
 */
export default function AvailabilityPill({
  message = "",
  hidden = false,
  limitedMode,
  reopensLabel,
  limitedNote,
  bookingNote,
  className = "",
  text,
}: Props) {
  if (hidden) return null;

  // Her own words, as written: sentence case, so a whole sentence reads easily.
  if (message) {
    return (
      <p className={`inline-flex items-start gap-2.5 border border-gold/40 bg-gold/5 px-3.5 py-2.5 max-w-md ${className}`}>
        <span className="mt-[0.45em] inline-block h-2 w-2 flex-shrink-0 rounded-full bg-gold" aria-hidden="true" />
        <span className="font-jost text-sm text-charcoal leading-snug">{message}</span>
      </p>
    );
  }

  // One line per lane at every width: on one line, desktop wrapped
  // "waitlist open" onto a line of its own.
  const label = limitedMode ? (
    <>
      <span className="block">{text.pillTailoring}</span>
      <span className="sr-only">. </span>
      <span className="block">{fill(text.pillBridal, { reopens: reopensLabel })}</span>
    </>
  ) : (
    bookingNote
  );

  return (
    <p
      className={`inline-flex items-center gap-2.5 border border-gold/40 bg-gold/5 px-3.5 py-2 ${className}`}
      title={limitedMode ? limitedNote : undefined}
    >
      <span className="inline-block h-2 w-2 flex-shrink-0 rounded-full bg-gold" aria-hidden="true" />
      <span className="font-jost text-[0.6875rem] lg:text-xs text-charcoal tracking-[0.12em] uppercase">
        {label}
      </span>
      {/* In-flow rather than aria-description or aria-describedby: screen
          readers skip descriptions on static text in browse mode. */}
      {limitedMode && <span className="sr-only"> {limitedNote}</span>}
    </p>
  );
}
