import { AppLink } from "./AppLink";
import { COLOR_GROUP, type Product } from "@/lib/catalog";
import { t, type Locale } from "@/lib/i18n";
import { formatMoney } from "@/lib/money";
import { fromPrice, hasPriceRange } from "@/lib/pricing";
import { ProductArt } from "./ProductArt";

export function ProductCard({ product, locale, tint = 0 }: { product: Product; locale: Locale; tint?: number }) {
  const color = COLOR_GROUP.options[tint % COLOR_GROUP.options.length].swatch!;
  return (
    <AppLink href={`/${locale}/p/${product.slug}`} className="card">
      <div className="card-art">
        <ProductArt art={product.art} color={color} title={product.name[locale]} text={product.personal?.sample} />
      </div>
      <div className="card-text">
        <h3 className="card-name">{product.name[locale]}</h3>
        <p className="card-short">{product.short[locale]}</p>
        <p className="card-price">
          {hasPriceRange(product) ? t("from", locale) : ""}
          {formatMoney(fromPrice(product), locale)}
        </p>
      </div>
    </AppLink>
  );
}
