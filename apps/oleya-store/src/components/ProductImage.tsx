import { renderSrc, type ColorId } from "@/lib/media";

type Props = {
  slug: string;
  color: ColorId;
  alt: string;
  eager?: boolean;
  className?: string;
};

/** A product render (800 × 1000 WebP). Width and height stop layout shift while it loads. */
export function ProductImage({ slug, color, alt, eager = false, className }: Props) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- static export; the renders are already sized WebP
    <img
      className={className}
      src={renderSrc(slug, color)}
      alt={alt}
      width={800}
      height={1000}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      fetchPriority={eager ? "high" : undefined}
    />
  );
}
