"use client";

import Image from "next/image";
import Link from "next/link";
import { t } from "@/content/en";
import type { Product } from "@/lib/types";
import { useUi } from "@/store/ui-store";
import { Price } from "../ui/Price";
import { IconPlus } from "../ui/Icons";

export function ProductCard({ product, large = false, priority = false }: { product: Product; large?: boolean; priority?: boolean }) {
  const openProduct = useUi((s) => s.openProduct);
  const hasOptions = product.optionGroups.some((g) => g.options.some((o) => o.priceDelta !== 0));
  const className = `group relative flex w-full flex-col text-start ${large ? "md:col-span-2" : ""} disabled:opacity-60`;
  const label = `${product.name}, ${t.menu.from} ${product.basePrice / 100}`;
  const body = (
    <>
      <span
        className={`relative block w-full overflow-hidden rounded-[var(--radius-card)] bg-char-900 ${large ? "aspect-[4/3] md:aspect-[16/9]" : "aspect-[4/3]"}`}
      >
        <Image
          src={product.image.src}
          alt={product.image.alt}
          fill
          priority={priority}
          sizes={large ? "(max-width: 768px) 100vw, 66vw" : "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"}
          className="object-cover transition-transform duration-700 group-hover:scale-[1.04]"
          style={{ objectPosition: product.image.position, transitionTimingFunction: "var(--ease-out)" }}
        />
        {product.tags?.length ? (
          <span className="absolute start-3 top-3 flex gap-1.5">
            {product.tags.map((tag) => (
              <span key={tag} className="rounded-full bg-cream-50/90 px-2.5 py-1 text-[11px] font-medium text-ink-900">
                {t.menu.tags[tag]}
              </span>
            ))}
          </span>
        ) : null}
        {!product.available ? (
          <span className="absolute inset-0 flex items-center justify-center bg-black/50 text-sm font-medium text-cream-50">{t.menu.unavailable}</span>
        ) : null}
        <span
          aria-hidden="true"
          className="absolute bottom-3 end-3 flex h-10 w-10 items-center justify-center rounded-full bg-cream-50 text-ink-900 opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100"
        >
          <IconPlus width={18} height={18} />
        </span>
      </span>
      <span className="mt-3 flex items-baseline justify-between gap-3">
        <span className={`display ${large ? "text-[34px] md:text-[44px]" : "text-[28px]"} leading-none`}>{product.name}</span>
        <span className="tabular shrink-0 text-base">
          {hasOptions ? <span className="me-1 text-xs text-faint">{t.menu.from}</span> : null}
          <Price amount={product.basePrice} />
        </span>
      </span>
      <span className="mt-1.5 text-sm text-muted">{product.tagline}</span>
    </>
  );
  if (product.builder) {
    return (
      <Link href="/build" className={className} aria-label={label}>
        {body}
      </Link>
    );
  }
  return (
    <button type="button" onClick={() => openProduct(product)} disabled={!product.available} aria-label={label} className={className}>
      {body}
    </button>
  );
}
