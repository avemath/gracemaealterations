import Image from "next/image";
import { urlFor } from "@/lib/sanity.image";
import { sanityLoader } from "@/lib/sanity.loader";
import ImagePlaceholder from "./ImagePlaceholder";
import type { SanityImage as SanityImageType } from "@/lib/sanity.queries";

interface SanityImageProps {
  image?: SanityImageType | null;
  placeholderLabel: string;
  placeholderRatio?: "portrait" | "landscape" | "square" | "tall";
  alt?: string;
  className?: string;
  fill?: boolean;
  width?: number;
  height?: number;
  priority?: boolean;
  sizes?: string;
  /** Overrides the hotspot's vertical position, for frames that must keep the top of the photo (a face). */
  keepTop?: boolean;
  "aria-hidden"?: boolean;
}

export default function SanityImage({
  image,
  placeholderLabel,
  placeholderRatio = "landscape",
  alt,
  className = "",
  fill = false,
  width,
  height,
  priority = false,
  sizes,
  keepTop = false,
  "aria-hidden": ariaHidden,
}: SanityImageProps) {
  // Show real image if Sanity asset exists
  if (image?.asset) {
    // Base URL only: the loader appends w, q, auto and fit, so the file is
    // compressed once rather than by Sanity and then again by Next.
    //
    // A crop set in Studio has to become a rect in the URL. Without one the
    // builder only computes a rectangle when asked for a fixed target box,
    // which this component never does, so the cropped-away area would still
    // be visible. The hotspot stays in CSS as object-position.
    let src: string;
    try {
      const crop = image.crop;
      const dimensions = image.asset.metadata?.dimensions;
      let builder = urlFor(image).fit("max");

      if (crop && dimensions && (crop.top || crop.bottom || crop.left || crop.right)) {
        builder = builder.rect(
          Math.round(crop.left * dimensions.width),
          Math.round(crop.top * dimensions.height),
          Math.round(dimensions.width * (1 - crop.left - crop.right)),
          Math.round(dimensions.height * (1 - crop.top - crop.bottom))
        );
      }

      src = builder.url();
    } catch {
      return <ImagePlaceholder label={placeholderLabel} aspectRatio={placeholderRatio} className={className} />;
    }

    const lqip = image.asset.metadata?.lqip;
    const blur = lqip ? { placeholder: "blur" as const, blurDataURL: lqip } : {};
    // Never fall back to the placeholder label: "CONTACT_IMAGE" is worse
    // than an empty alt for a screen reader.
    const resolvedAlt = alt ?? image.alt ?? "";

    // Crop around the editor's hotspot instead of the centre of the frame.
    const hotspot = image.hotspot;
    const pct = (n: number) => `${Math.round(n * 10000) / 100}%`;
    const objectPosition = hotspot
      ? `${pct(hotspot.x)} ${keepTop ? "18%" : pct(hotspot.y)}`
      : keepTop ? "50% 18%" : "50% 50%";

    if (fill) {
      return (
        <Image
          src={src}
          loader={sanityLoader}
          alt={resolvedAlt}
          fill
          className={`object-cover ${className}`}
          style={{ objectPosition }}
          priority={priority}
          sizes={sizes ?? "(max-width: 768px) 100vw, 50vw"}
          aria-hidden={ariaHidden}
          data-sanity={image._edit}
          {...blur}
        />
      );
    }

    // Without explicit dimensions, use the asset's own — a hardcoded 4:3 box
    // crops every portrait in half.
    const dimensions = image.asset.metadata?.dimensions;

    return (
      <Image
        src={src}
        loader={sanityLoader}
        alt={resolvedAlt}
        width={width ?? dimensions?.width ?? 800}
        height={height ?? dimensions?.height ?? 600}
        className={`object-cover w-full h-full ${className}`}
        style={{ objectPosition }}
        priority={priority}
        sizes={sizes ?? "(max-width: 768px) 100vw, 50vw"}
        aria-hidden={ariaHidden}
        // Click-to-edit: only set while "Edit on the page" is on.
        data-sanity={image._edit}
        {...blur}
      />
    );
  }

  // No image yet — show the labeled placeholder
  if (fill) {
    return (
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-3" style={{ background: "linear-gradient(135deg, #F5EFE6 0%, #EDE5D8 100%)", border: "1px solid #C9A84C" }} role="img" aria-label={`Image placeholder: ${placeholderLabel}`}>
        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#C9A84C" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="6" cy="6" r="3" /><circle cx="6" cy="18" r="3" /><line x1="20" y1="4" x2="8.12" y2="15.88" /><line x1="14.47" y1="14.48" x2="20" y2="20" /><line x1="8.12" y1="8.12" x2="12" y2="12" /></svg>
        <p className="font-cormorant text-gold_ink tracking-widest uppercase text-center px-4" style={{ fontSize: "0.65rem", letterSpacing: "0.2em" }}>{placeholderLabel}</p>
        <p className="text-charcoal/75 font-jost" style={{ fontSize: "0.6rem" }}>Replace with your photo</p>
      </div>
    );
  }

  return (
    <ImagePlaceholder
      label={placeholderLabel}
      aspectRatio={placeholderRatio}
      className={className}
    />
  );
}
