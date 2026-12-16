"use client";

import { AppLink } from "./AppLink";
import { useEffect, useState } from "react";
import { defaultChoices, type Product } from "@/lib/catalog";
import { MAX_QTY, cleanText } from "@/lib/cart";
import { t, type Locale } from "@/lib/i18n";
import { formatMoney } from "@/lib/money";
import { lineUnitPrice, type Choice } from "@/lib/pricing";
import { useCart } from "./CartProvider";
import { ProductImage } from "./ProductImage";
import { COLOR_IDS, isColorId, renderSrc } from "@/lib/media";
import { takeHandoff } from "@/lib/handoff";

export function ProductDetail({ product, locale }: { product: Product; locale: Locale }) {
  const { dispatch } = useCart();
  const [choices, setChoices] = useState<Choice[]>(() => defaultChoices(product));
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const [name, setName] = useState("");
  const [nameError, setNameError] = useState(false);
  const personal = product.personal;
  const printed = cleanText(name);

  const pick = (groupId: string, optionId: string) => {
    setAdded(false);
    setChoices((cs) => cs.map((c) => (c.groupId === groupId ? { groupId, optionId } : c)));
  };
  const colorId = choices.find((c) => c.groupId === "color")?.optionId;
  const color = isColorId(colorId) ? colorId : "white";
  const unit = lineUnitPrice(product, choices);

  // A colour picked on a card, or a name typed in the name studio, carries over once.
  // sessionStorage is read after the first paint, so the prerendered page and the browser agree.
  useEffect(() => {
    const id = requestAnimationFrame(() => {
      const h = takeHandoff(product.slug);
      if (!h) return;
      if (h.color && product.optionGroups.some((g) => g.id === "color")) {
        const c = h.color;
        setChoices((cs) => cs.map((x) => (x.groupId === "color" ? { groupId: "color", optionId: c } : x)));
      }
      if (h.text && product.personal) setName(h.text);
    });
    return () => cancelAnimationFrame(id);
  }, [product]);

  // Warm the other colours once the page is idle, so switching swaps the picture at once.
  useEffect(() => {
    const id = setTimeout(() => {
      for (const c of COLOR_IDS) new Image().src = renderSrc(product.slug, c);
    }, 800);
    return () => clearTimeout(id);
  }, [product.slug]);

  return (
    <article className="product">
      <div className="product-media">
        <ProductImage key={color} className="product-img" slug={product.slug} color={color} alt={product.name[locale]} eager />
        {personal && (
          <p className="product-media-note" aria-live="polite">
            {printed ? <>{t("yourName", locale)} <strong>{printed}</strong></> : <>{t("sampleName", locale)} {personal.sample}</>}
          </p>
        )}
      </div>
      <div className="product-info">
        <h1 className="product-name">{product.name[locale]}</h1>
        <p className="product-price" aria-live="polite">{formatMoney(unit * qty, locale)}</p>
        <p className="product-desc">{product.description[locale]}</p>

        {product.optionGroups.map((g) => (
          <fieldset key={g.id} className="option-group">
            <legend>{g.name[locale]}</legend>
            <div className={g.id === "color" ? "swatches" : "chips"}>
              {g.options.map((o) => {
                const selected = choices.some((c) => c.groupId === g.id && c.optionId === o.id);
                return (
                  <label key={o.id} className={g.id === "color" ? "swatch" : "chip"} data-selected={selected}>
                    <input
                      type="radio"
                      name={g.id}
                      value={o.id}
                      checked={selected}
                      onChange={() => pick(g.id, o.id)}
                    />
                    {o.swatch && <span className="swatch-dot" style={{ background: o.swatch }} aria-hidden />}
                    <span>{o.name[locale]}</span>
                    {o.priceDelta > 0 && <span className="delta">+{formatMoney(o.priceDelta, locale)}</span>}
                  </label>
                );
              })}
            </div>
          </fieldset>
        ))}

        {personal && (
          <label className="field name-field">
            <span>{personal.label[locale]}</span>
            <input
              value={name}
              maxLength={personal.max + 4}
              placeholder={personal.sample}
              aria-invalid={nameError}
              aria-describedby={`${product.id}-name-hint`}
              onChange={(e) => { setName(e.target.value); setAdded(false); setNameError(false); }}
            />
            <small id={`${product.id}-name-hint`} className={nameError ? "form-error" : "muted"}>
              {nameError ? t("textNeeded", locale) : personal.hint[locale]}
            </small>
          </label>
        )}

        <div className="buy-row">
          <div className="stepper" role="group" aria-label={t("quantity", locale)}>
            <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label={t("less", locale)} disabled={qty <= 1}>−</button>
            <output aria-live="polite">{qty}</output>
            <button type="button" onClick={() => setQty((q) => Math.min(MAX_QTY, q + 1))} aria-label={t("more", locale)} disabled={qty >= MAX_QTY}>+</button>
          </div>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              if (personal && (!printed || [...printed].length > personal.max)) {
                setNameError(true);
                return;
              }
              dispatch({ type: "add", productId: product.id, choices, quantity: qty, ...(personal ? { text: printed } : {}) });
              setAdded(true);
            }}
          >
            {added ? t("added", locale) : t("addToCart", locale)}
            <span className="buy-price" aria-hidden> · {formatMoney(unit * qty, locale)}</span>
          </button>
        </div>
        {added && (
          <p className="added-note">
            <AppLink href={`/${locale}/cart`}>{t("cart", locale)}</AppLink>
          </p>
        )}

        <dl className="specs">
          <div><dt>{t("material", locale)}</dt><dd>{product.material} {locale === "he" ? "מט" : "مطفي"}</dd></div>
          <div><dt>{t("mount", locale)}</dt><dd>{product.mount[locale]}</dd></div>
          <div><dt>{t("size", locale)}</dt><dd>{product.size[locale]}</dd></div>
          <div><dt>{t("makeTime", locale)}</dt><dd>{t("makeTimeValue", locale)}</dd></div>
        </dl>
      </div>
    </article>
  );
}
