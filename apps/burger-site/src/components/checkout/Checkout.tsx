"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { catalog } from "@/data/menu";
import { moneyConfig, pricingRules, restaurant } from "@/data/restaurant";
import { t } from "@/content/en";
import { buildOrderMessage, makeReference, validateCustomer } from "@/lib/order-message";
import { cartTotals, describeSelection, lineTotal } from "@/lib/pricing";
import type { Fulfilment } from "@/lib/types";
import { isValidWhatsappNumber, whatsappLink } from "@/lib/whatsapp";
import { useCart } from "@/store/cart-store";
import { Price, price } from "../ui/Price";
import { IconArrowLeft, IconCheck, IconCopy, IconMinus, IconPlus, IconWhatsapp } from "../ui/Icons";

type Stage = "form" | "sent";

export function Checkout() {
  const lines = useCart((s) => s.lines);
  const hydrated = useCart((s) => s.hydrated);
  const setQuantity = useCart((s) => s.setQuantity);
  const clear = useCart((s) => s.clear);

  const [fulfilment, setFulfilment] = useState<Fulfilment>(restaurant.fulfilment.pickup ? "pickup" : "delivery");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [note, setNote] = useState("");
  const [touched, setTouched] = useState(false);
  const [stage, setStage] = useState<Stage>("form");
  const [sent, setSent] = useState<{ reference: string; message: string; href: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const [showPreview, setShowPreview] = useState(false);

  const customer = { name, phone, fulfilment, address: fulfilment === "delivery" ? address : undefined, note };
  const problems = useMemo(() => validateCustomer(customer), [name, phone, fulfilment, address]); // eslint-disable-line react-hooks/exhaustive-deps
  const totals = cartTotals(lines, catalog, pricingRules, fulfilment === "delivery");
  const numberOk = isValidWhatsappNumber(restaurant.whatsappNumber);

  const draft = useMemo(() => {
    const result = buildOrderMessage({
      lines,
      customer,
      catalog,
      rules: pricingRules,
      money: moneyConfig,
      restaurantName: restaurant.name,
      reference: "EM-0000",
      placedAt: "(time of sending)",
    });
    return result.ok ? result.message : null;
  }, [lines, name, phone, fulfilment, address, note]); // eslint-disable-line react-hooks/exhaustive-deps

  const send = () => {
    setTouched(true);
    if (problems.length || lines.length === 0) return;
    const reference = makeReference(restaurant.name);
    const placedAt = new Intl.DateTimeFormat(restaurant.locale, { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date());
    const result = buildOrderMessage({ lines, customer, catalog, rules: pricingRules, money: moneyConfig, restaurantName: restaurant.name, reference, placedAt });
    if (!result.ok) return;
    const href = whatsappLink(restaurant.whatsappNumber, result.message);
    setSent({ reference, message: result.message, href });
    setStage("sent");
    // Same tab on phones (deep-links into the app), new tab on desktop.
    const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
    if (isMobile) window.location.href = href;
    else window.open(href, "_blank", "noopener");
  };

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard unavailable; the textarea below is selectable */
    }
  };

  if (!hydrated) {
    return <div className="theme-cream min-h-screen pt-[var(--nav-h)]" aria-busy="true" />;
  }

  if (stage === "sent" && sent) {
    return (
      <div className="theme-cream min-h-screen pt-[var(--nav-h)]">
        <div className="container-x mx-auto max-w-2xl py-12 md:py-20">
          <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-ember-500 text-white">
            <IconCheck />
          </span>
          <h1 className="display text-h1 mt-6">{t.checkout.sentTitle}</h1>
          <p className="mt-4 text-lg text-muted">{t.checkout.sentBody(sent.reference)}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <a href={sent.href} target="_blank" rel="noopener noreferrer" className="btn btn-primary">
              <IconWhatsapp width={18} height={18} />
              {t.checkout.send}
            </a>
            <button type="button" className="btn btn-ghost" onClick={() => copy(sent.message)}>
              <IconCopy width={18} height={18} />
              {copied ? t.checkout.copied : t.checkout.copy}
            </button>
          </div>
          <p className="mt-6 text-sm text-faint">
            {t.checkout.sentNumber}: <span className="tabular">+{restaurant.whatsappNumber}</span>
          </p>
          <textarea readOnly value={sent.message} rows={12} className="field mt-6 font-mono text-[13px] leading-relaxed" aria-label={t.checkout.preview} />
          <div className="mt-8 flex flex-wrap gap-3 border-t border-hairline pt-6">
            <Link
              href="/"
              className="btn btn-solid-light !bg-ink-900 !text-cream-50"
              onClick={() => {
                clear();
              }}
            >
              {t.checkout.startNew}
            </Link>
            <Link href="/" className="btn btn-ghost">
              {t.checkout.keepCart}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (lines.length === 0) {
    return (
      <div className="theme-cream min-h-screen pt-[var(--nav-h)]">
        <div className="container-x mx-auto max-w-2xl py-20 text-center">
          <h1 className="display text-h1">{t.checkout.emptyTitle}</h1>
          <p className="mt-4 text-muted">{t.checkout.emptyBody}</p>
          <Link href="/menu" className="btn btn-primary mt-8">
            {t.cart.browse}
          </Link>
        </div>
      </div>
    );
  }

  const showErrors = touched && problems.length > 0;

  return (
    <div className="theme-cream min-h-screen pt-[var(--nav-h)]">
      <div className="container-x mx-auto max-w-5xl py-10 md:py-16">
        <Link href="/menu" className="inline-flex items-center gap-2 text-sm text-muted hover:text-ink-900">
          <IconArrowLeft width={16} height={16} />
          {t.checkout.back}
        </Link>
        <h1 className="display text-h1 mt-4">{t.checkout.title}</h1>

        <div className="mt-10 grid gap-12 md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
          <form
            className="flex flex-col gap-10"
            onSubmit={(e) => {
              e.preventDefault();
              send();
            }}
            noValidate
          >
            <fieldset>
              <legend className="mb-3 text-lg font-medium">{t.checkout.fulfilment}</legend>
              <div className="grid gap-2 sm:grid-cols-2" role="radiogroup">
                {restaurant.fulfilment.pickup ? (
                  <button type="button" role="radio" aria-checked={fulfilment === "pickup"} className="chip" onClick={() => setFulfilment("pickup")}>
                    <span>
                      <span className="block font-medium">{t.checkout.pickup}</span>
                      <span className="block text-sm text-muted">{t.checkout.pickupHint(restaurant.fulfilment.pickupEta)}</span>
                    </span>
                  </button>
                ) : null}
                {restaurant.fulfilment.delivery ? (
                  <button type="button" role="radio" aria-checked={fulfilment === "delivery"} className="chip" onClick={() => setFulfilment("delivery")}>
                    <span>
                      <span className="block font-medium">{t.checkout.delivery}</span>
                      <span className="block text-sm text-muted">
                        {t.checkout.deliveryHint(restaurant.fulfilment.deliveryEta, totals.delivery === 0 ? t.cart.free.toLowerCase() : price(restaurant.fulfilment.deliveryFee))}
                      </span>
                    </span>
                  </button>
                ) : null}
              </div>
              {fulfilment === "delivery" ? (
                <p className="mt-2 text-sm text-faint">
                  {t.checkout.deliveryArea}: {restaurant.fulfilment.deliveryArea.toLowerCase()}. {t.cart.deliveryNote(price(restaurant.fulfilment.freeDeliveryOver))}.
                </p>
              ) : null}
            </fieldset>

            <div className="grid gap-5 sm:grid-cols-2">
              <div className="sm:col-span-1">
                <label htmlFor="name" className="mb-2 block font-medium">
                  {t.checkout.name}
                </label>
                <input id="name" name="name" className="field" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} aria-invalid={showErrors && name.trim().length < 2} />
              </div>
              <div>
                <label htmlFor="phone" className="mb-2 block font-medium">
                  {t.checkout.phone}
                </label>
                <input id="phone" name="phone" className="field" type="tel" inputMode="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} aria-describedby="phone-hint" aria-invalid={showErrors && phone.replace(/\D/g, "").length < 7} />
                <p id="phone-hint" className="mt-1.5 text-xs text-faint">
                  {t.checkout.phoneHint}
                </p>
              </div>
              {fulfilment === "delivery" ? (
                <div className="sm:col-span-2">
                  <label htmlFor="address" className="mb-2 block font-medium">
                    {t.checkout.address}
                  </label>
                  <input id="address" name="address" className="field" autoComplete="street-address" value={address} onChange={(e) => setAddress(e.target.value)} aria-describedby="address-hint" aria-invalid={showErrors && address.trim().length < 6} />
                  <p id="address-hint" className="mt-1.5 text-xs text-faint">
                    {t.checkout.addressHint}
                  </p>
                </div>
              ) : null}
              <div className="sm:col-span-2">
                <label htmlFor="order-note" className="mb-2 block font-medium">
                  {t.checkout.note}
                </label>
                <textarea id="order-note" className="field min-h-[80px] resize-none" rows={2} maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} />
              </div>
            </div>

            <div className="rounded-[var(--radius-card)] border border-hairline bg-raised p-5">
              <h2 className="font-medium">{t.checkout.whatHappens}</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted">{t.checkout.explain}</p>
              {!numberOk ? <p className="mt-3 text-sm text-ember-700">{t.checkout.numberMissing}</p> : null}
            </div>

            {showErrors ? (
              <div role="alert" className="rounded-[var(--radius-card)] border border-ember-700/40 bg-ember-500/10 p-4 text-sm">
                <p className="font-medium">{t.checkout.fix}</p>
                <ul className="mt-2 list-disc ps-5">
                  {problems.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
              </div>
            ) : null}

            <div className="flex flex-col gap-3 md:hidden">
              <button type="submit" className="btn btn-primary w-full" aria-disabled={!numberOk}>
                <IconWhatsapp width={18} height={18} />
                {t.checkout.send}
                <span className="opacity-60">·</span>
                <Price amount={totals.total} />
              </button>
            </div>
          </form>

          <aside className="md:sticky md:top-[calc(var(--nav-h)+24px)] md:self-start">
            <h2 className="text-lg font-medium">{t.checkout.summary}</h2>
            <ul className="mt-4 divide-y divide-[color:var(--hairline)] border-y border-hairline">
              {lines.map((line) => {
                const product = catalog.get(line.productId)!;
                const extras = describeSelection(product, line.options);
                return (
                  <li key={line.key} className="flex items-start justify-between gap-4 py-3">
                    <div className="min-w-0">
                      <p className="font-medium leading-tight">
                        <span className="tabular me-2 text-faint">{line.quantity} ×</span>
                        {product.name}
                      </p>
                      {extras.length ? <p className="mt-0.5 text-sm text-muted">{extras.join(", ")}</p> : null}
                      <div className="mt-2 flex items-center rounded-full border border-hairline" role="group" aria-label={`${t.product.quantity}, ${product.name}`}>
                        <button type="button" className="flex h-9 w-9 items-center justify-center" onClick={() => setQuantity(line.key, line.quantity - 1)} aria-label={t.product.decrease}>
                          <IconMinus width={14} height={14} />
                        </button>
                        <span className="tabular w-5 text-center text-sm">{line.quantity}</span>
                        <button type="button" className="flex h-9 w-9 items-center justify-center" onClick={() => setQuantity(line.key, line.quantity + 1)} aria-label={t.product.increase}>
                          <IconPlus width={14} height={14} />
                        </button>
                      </div>
                    </div>
                    <Price amount={lineTotal(product, line)} className="shrink-0" />
                  </li>
                );
              })}
            </ul>
            <dl className="mt-4 flex flex-col gap-1.5 text-sm">
              <div className="flex justify-between">
                <dt className="text-muted">{t.cart.subtotal}</dt>
                <dd>
                  <Price amount={totals.items} />
                </dd>
              </div>
              {fulfilment === "delivery" ? (
                <div className="flex justify-between">
                  <dt className="text-muted">{t.cart.delivery}</dt>
                  <dd>{totals.delivery === 0 ? t.cart.free : <Price amount={totals.delivery} />}</dd>
                </div>
              ) : null}
              <div className="mt-2 flex justify-between border-t border-hairline pt-3 text-lg font-medium">
                <dt>{t.cart.total}</dt>
                <dd>
                  <Price amount={totals.total} />
                </dd>
              </div>
            </dl>
            <button type="button" className="btn btn-primary mt-6 hidden w-full md:inline-flex" onClick={send} aria-disabled={!numberOk}>
              <IconWhatsapp width={18} height={18} />
              {t.checkout.send}
            </button>
            <button type="button" className="mt-3 w-full py-2 text-sm text-faint hover:text-ink-900" onClick={() => setShowPreview((v) => !v)} aria-expanded={showPreview}>
              {t.checkout.preview}
            </button>
            {showPreview && draft ? <pre className="mt-2 whitespace-pre-wrap rounded-2xl border border-hairline bg-raised p-4 font-mono text-[12px] leading-relaxed">{draft}</pre> : null}
            {showPreview && !draft ? <p className="mt-2 text-sm text-faint">{t.checkout.fix}: {problems.join(" ")}</p> : null}
          </aside>
        </div>
      </div>
    </div>
  );
}
