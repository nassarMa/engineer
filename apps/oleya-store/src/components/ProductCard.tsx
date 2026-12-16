"use client";

import { useState } from "react";
import { AppLink } from "./AppLink";
import { COLOR_GROUP, type Product } from "@/lib/catalog";
import { saveHandoff } from "@/lib/handoff";
import { t, type Locale } from "@/lib/i18n";
import { cardColor, isColorId, type ColorId } from "@/lib/media";
import { formatMoney } from "@/lib/money";
import { fromPrice, hasPriceRange } from "@/lib/pricing";
import { ProductImage } from "./ProductImage";

// A catalog card. The colour dots are real buttons: a tap swaps the picture
// to that colour (on phones too, where there is no hover), and the colour
// carries over to the product page.

export function ProductCard({ product, locale, feature = false }: { product: Product; locale: Locale; feature?: boolean }) {
  const start = cardColor(product);
  const [color, setColor] = useState<ColorId>(start);
  const href = `/${locale}/p/${product.slug}`;
  const carry = () => { if (color !== start) saveHandoff({ slug: product.slug, color }); };
  const colorName = COLOR_GROUP.options.find((o) => o.id === color)?.name[locale] ?? "";

  return (
    <article className={feature ? "card card-feature" : "card"}>
      <AppLink href={href} className="card-media" tabIndex={-1} aria-hidden onClick={carry}>
        <ProductImage key={color} className="card-img" slug={product.slug} color={color} alt="" />
      </AppLink>
      <div className="card-text">
        <h3 className="card-name">
          <AppLink href={href} onClick={carry}>{product.name[locale]}</AppLink>
        </h3>
        {feature && <p className="card-short">{product.short[locale]}</p>}
        <p className="card-price">
          {hasPriceRange(product) ? t("from", locale) : ""}
          {formatMoney(fromPrice(product), locale)}
        </p>
        <div className="card-dots" role="group" aria-label={`${t("color", locale)}: ${colorName}`}>
          {COLOR_GROUP.options.map((o) => (
            <button
              key={o.id}
              type="button"
              aria-pressed={color === o.id}
              aria-label={o.name[locale]}
              title={o.name[locale]}
              onClick={() => isColorId(o.id) && setColor(o.id)}
            >
              <span style={{ background: o.swatch }} />
            </button>
          ))}
        </div>
      </div>
    </article>
  );
}
