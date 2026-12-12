import { AppLink } from "./AppLink";
import { COLOR_GROUP, type Product } from "@/lib/catalog";
import { t, type Locale } from "@/lib/i18n";
import { cardColor, hoverColor, renderSrc } from "@/lib/media";
import { formatMoney } from "@/lib/money";
import { fromPrice, hasPriceRange } from "@/lib/pricing";
import { ProductImage } from "./ProductImage";

const EMPTY = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==";

export function ProductCard({ product, locale }: { product: Product; locale: Locale }) {
  const color = cardColor(product);
  return (
    <AppLink href={`/${locale}/p/${product.slug}`} className="card">
      <div className="card-media">
        <ProductImage className="card-img" slug={product.slug} color={color} alt={product.name[locale]} />
        {/* The hover colour loads only where hover exists; touch screens get an empty pixel. */}
        <picture>
          <source media="(hover: hover)" srcSet={renderSrc(product.slug, hoverColor(color))} />
          <img className="card-img card-img-alt" src={EMPTY} alt="" width={800} height={1000} loading="lazy" decoding="async" />
        </picture>
      </div>
      <div className="card-text">
        <div className="card-row">
          <h3 className="card-name">{product.name[locale]}</h3>
          <p className="card-price">
            {hasPriceRange(product) ? t("from", locale) : ""}
            {formatMoney(fromPrice(product), locale)}
          </p>
        </div>
        <p className="card-short">{product.short[locale]}</p>
        <p className="card-colors">
          <span className="card-dots" aria-hidden>
            {COLOR_GROUP.options.map((o) => <span key={o.id} style={{ background: o.swatch }} />)}
          </span>
          {t("colorsCount", locale)}
        </p>
      </div>
    </AppLink>
  );
}
