"use client";

import { AppLink } from "./AppLink";
import { useMemo, useState } from "react";
import { CATALOG, COLOR_GROUP } from "@/lib/catalog";
import type { CartLine } from "@/lib/cart";
import { MAX_QTY } from "@/lib/cart";
import { t, type Locale } from "@/lib/i18n";
import { formatMoney } from "@/lib/money";
import {
  NOTE_MAX, buildOrderMessage, cartItemsTotal, makeRef, validateOrder, whatsappLink, type Customer,
} from "@/lib/order";
import { lineUnitPrice } from "@/lib/pricing";
import { useCart } from "./CartProvider";
import { ProductImage } from "./ProductImage";
import { isColorId } from "@/lib/media";

const SHOP_NUMBER = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER;

export function CartView({ locale }: { locale: Locale }) {
  const { cart, dispatch, ready, dropped } = useCart();
  const [customer, setCustomer] = useState<Customer>({ name: "", phone: "", city: "", delivery: "ship", note: "" });
  const [touched, setTouched] = useState(false);
  const [undo, setUndo] = useState<{ line: CartLine; index: number } | null>(null);
  const [sent, setSent] = useState(false);
  const [copied, setCopied] = useState(false);
  const [ref, setRef] = useState(() => makeRef(Date.now(), Math.random()));

  const errors = validateOrder(cart, CATALOG, customer);
  const message = useMemo(() => buildOrderMessage(cart, CATALOG, customer, locale, ref), [cart, customer, locale, ref]);
  const href = whatsappLink(SHOP_NUMBER, message);
  const set = <K extends keyof Customer>(k: K, v: Customer[K]) => setCustomer((c) => ({ ...c, [k]: v }));

  if (!ready) return <div className="cart-page" aria-busy="true" />;

  if (cart.lines.length === 0 && !undo) {
    return (
      <div className="cart-page cart-empty">
        <h1 className="page-title">{t("cart", locale)}</h1>
        {dropped > 0 && <p className="muted" role="status">{t("droppedNotice", locale)}</p>}
        <p>{t("cartEmpty", locale)}</p>
        <AppLink className="btn btn-primary" href={`/${locale}#shop`}>{t("backToShop", locale)}</AppLink>
      </div>
    );
  }

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="cart-page">
      <h1 className="page-title">{t("cart", locale)}</h1>
      {dropped > 0 && <p className="muted" role="status">{t("droppedNotice", locale)}</p>}
      <div className="cart-layout">
        <section aria-label={t("items", locale)}>
          <ul className="lines">
            {cart.lines.map((l, index) => {
              const p = CATALOG[l.productId];
              const color = COLOR_GROUP.options.find((o) => l.choices.some((c) => c.groupId === "color" && c.optionId === o.id));
              const extras = l.choices
                .filter((c) => c.groupId !== "color")
                .map((c) => p.optionGroups.find((g) => g.id === c.groupId)!.options.find((o) => o.id === c.optionId)!.name[locale]);
              return (
                <li key={l.key} className="line">
                  <AppLink href={`/${locale}/p/${p.slug}`} className="line-art">
                    <ProductImage slug={p.slug} color={color && isColorId(color.id) ? color.id : "white"} alt={p.name[locale]} />
                  </AppLink>
                  <div className="line-text">
                    <p className="line-name">{p.name[locale]}</p>
                    <p className="line-opts">{[color?.name[locale], ...extras, l.text && `${t("printedName", locale)}: ${l.text}`].filter(Boolean).join(" / ")}</p>
                    <div className="line-actions">
                      <div className="stepper stepper-small" role="group" aria-label={t("quantity", locale)}>
                        <button type="button" aria-label={t("less", locale)} disabled={l.quantity <= 1}
                          onClick={() => dispatch({ type: "setQty", key: l.key, quantity: l.quantity - 1 })}>−</button>
                        <output>{l.quantity}</output>
                        <button type="button" aria-label={t("more", locale)} disabled={l.quantity >= MAX_QTY}
                          onClick={() => dispatch({ type: "setQty", key: l.key, quantity: l.quantity + 1 })}>+</button>
                      </div>
                      <button type="button" className="link-btn" onClick={() => {
                        setUndo({ line: l, index });
                        dispatch({ type: "remove", key: l.key });
                      }}>{t("remove", locale)}</button>
                    </div>
                  </div>
                  <p className="line-price">{formatMoney(lineUnitPrice(p, l.choices) * l.quantity, locale)}</p>
                </li>
              );
            })}
          </ul>
          {undo && (
            <p className="undo" role="status">
              {t("removed", locale)}{" "}
              <button type="button" className="link-btn" onClick={() => {
                dispatch({ type: "restore", line: undo.line, index: undo.index });
                setUndo(null);
              }}>{t("undo", locale)}</button>
            </p>
          )}
          <div className="totals">
            <p><span>{t("total", locale)}</span><strong>{formatMoney(cartItemsTotal(cart, CATALOG), locale)}</strong></p>
            <p className="muted">{t("shippingNote", locale)}</p>
          </div>
        </section>

        <section className="checkout" aria-labelledby="details-title">
          <h2 id="details-title" className="section-title small">{t("yourDetails", locale)}</h2>
          <form onSubmit={(e) => e.preventDefault()} noValidate>
            <label className="field">
              <span>{t("name", locale)}</span>
              <input value={customer.name} maxLength={80} autoComplete="name" onChange={(e) => set("name", e.target.value)} />
            </label>
            <label className="field">
              <span>{t("phone", locale)}</span>
              <input value={customer.phone} inputMode="tel" autoComplete="tel" dir="ltr" onChange={(e) => set("phone", e.target.value)} />
            </label>
            <fieldset className="field delivery">
              <legend>{t("delivery", locale)}</legend>
              {(["ship", "pickup"] as const).map((d) => (
                <label key={d} className="chip" data-selected={customer.delivery === d}>
                  <input type="radio" name="delivery" checked={customer.delivery === d} onChange={() => set("delivery", d)} />
                  <span>{t(d === "ship" ? "deliveryShip" : "deliveryPickup", locale)}</span>
                </label>
              ))}
            </fieldset>
            {customer.delivery === "ship" && (
              <label className="field">
                <span>{t("city", locale)}</span>
                <input value={customer.city} maxLength={60} autoComplete="address-level2" onChange={(e) => set("city", e.target.value)} />
              </label>
            )}
            <label className="field">
              <span>{t("note", locale)}</span>
              <textarea value={customer.note} maxLength={NOTE_MAX} rows={2} onChange={(e) => set("note", e.target.value)} />
            </label>

            {touched && errors.length > 0 && (
              <p className="form-error" role="alert">{t("fixFirst", locale)} {errors.map((e) => t(e, locale)).join(", ")}</p>
            )}

            <p className="muted">{href ? t("whatsAppHint", locale) : t("noNumber", locale)}</p>
            {href ? (
              <a
                className="btn btn-primary btn-wide"
                href={href}
                aria-disabled={errors.length > 0}
                rel="noopener noreferrer"
                onClick={(e) => {
                  setTouched(true);
                  if (errors.length) e.preventDefault();
                  else setSent(true);
                }}
              >
                {t("sendWhatsApp", locale)}
              </a>
            ) : (
              <button type="button" className="btn btn-primary btn-wide" onClick={() => setTouched(true)} aria-disabled={errors.length > 0}>
                {t("sendWhatsApp", locale)}
              </button>
            )}

            {(sent || (!href && touched && errors.length === 0)) && (
              <div className="sent" role="status">
                {sent && <p className="sent-title">{t("sentTitle", locale)}</p>}
                <p className="muted">{sent ? t("sentText", locale) : t("orderPreview", locale)}</p>
                <pre className="message" dir="auto">{message}</pre>
                <div className="sent-actions">
                  <button type="button" className="btn" onClick={copy}>{copied ? t("copied", locale) : t("copy", locale)}</button>
                  <button type="button" className="link-btn" onClick={() => { dispatch({ type: "clear" }); setSent(false); setRef(makeRef(Date.now(), Math.random())); }}>{t("clearCart", locale)}</button>
                </div>
              </div>
            )}
          </form>
        </section>
      </div>
    </div>
  );
}
