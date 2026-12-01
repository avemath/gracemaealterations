interface Props {
  /** Site Settings' Google Business Profile link: where her reviews are read. */
  businessUrl?: string;
  /** Site Settings' Google review link: straight to writing one. */
  reviewUrl?: string;
  text: { reviewsReadOnGoogle: string; reviewsLeave: string };
}

/**
 * Under the testimonials: where to read every review and where to leave one.
 * Each link appears only once its Site Settings link is filled in, and the
 * block is gone when neither is. Links only: no stars, ratings or quoted
 * reviews (Google shows no stars for a business's own reviews anyway).
 */
export default function ReviewLinks({ businessUrl, reviewUrl, text }: Props) {
  const links = [
    businessUrl && { href: businessUrl, label: text.reviewsReadOnGoogle },
    reviewUrl && { href: reviewUrl, label: text.reviewsLeave },
  ].filter((link): link is { href: string; label: string } => !!link && !!link.label);
  if (links.length === 0) return null;

  return (
    <ul className="mt-10 flex flex-wrap justify-center gap-x-8 gap-y-3" data-review-links>
      {links.map((link) => (
        <li key={link.href}>
          <a
            href={link.href}
            target="_blank"
            rel="noopener noreferrer"
            className="group inline-flex min-h-[44px] items-center gap-2 font-jost text-xs tracking-[0.16em] uppercase text-gold_ink hover:text-charcoal transition-colors duration-300"
          >
            {link.label}
            <span aria-hidden="true" className="transition-transform duration-300 group-hover:translate-x-1">
              &rarr;
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}
