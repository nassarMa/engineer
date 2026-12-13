"use client";

import Link from "next/link";
import { useState } from "react";
import { artist } from "@/data/artist";
import { paintingBySlug } from "@/data/paintings";
import { formatMoney, sum } from "@/lib/money";
import { inquiryMessage, validateBuyer, type BuyerErrors } from "@/lib/inquiry";
import { whatsappLink } from "@/lib/whatsapp";
import type { Buyer } from "@/lib/types";
import { useCollection } from "@/store/collection-store";
import { Framed } from "@/components/ui/Framed";
import { t } from "@/content/en";

const money = { currency: artist.currency, locale: artist.locale };
const empty: Buyer = { name: "", phone: "", city: "", note: "" };

export function SelectionView() {
  const slugs = useCollection((s) => s.slugs);
  const hydrated = useCollection((s) => s.hydrated);
  const remove = useCollection((s) => s.remove);
  const showToast = useCollection((s) => s.showToast);
  const [buyer, setBuyer] = useState<Buyer>(empty);
  const [errors, setErrors] = useState<BuyerErrors>({});
  const [copied, setCopied] = useState(false);

  const works = slugs.map(paintingBySlug).filter((p) => p !== undefined);
  const total = sum(works.map((w) => w.price));
  const message = inquiryMessage(works, buyer, money, artist.studio);
  const set = (k: keyof Buyer) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setBuyer((b) => ({ ...b, [k]: e.target.value }));
    // An error stays until the field it names is edited.
    setErrors((errs) => (errs[k] ? { ...errs, [k]: undefined } : errs));
  };

  if (!hydrated) return <p className="muted">{t.selection.loading}</p>;

  if (works.length === 0) {
    return (
      <div className="flex min-h-[60svh] flex-col items-start justify-center">
        <h1 className="display t-section">{t.selection.empty}</h1>
        <p className="t-lede muted mt-5 max-w-[44ch]">{t.selection.emptyLede}</p>
        <Link href="/works" className="btn mt-8">
          {t.selection.browse}
        </Link>
      </div>
    );
  }

  const onSend = (e: React.MouseEvent) => {
    const errs = validateBuyer(buyer);
    setErrors(errs);
    // With valid details the link itself opens WhatsApp.
    if (Object.keys(errs).length) e.preventDefault();
  };

  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      showToast(t.selection.copied);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      showToast(t.selection.copyFailed);
    }
  };

  return (
    <div className="grid gap-x-12 gap-y-14 lg:grid-cols-12">
      <section className="lg:col-span-7" aria-labelledby="selection-title">
        <h1 id="selection-title" className="display t-section">
          {t.selection.title}
        </h1>
        <p className="muted mt-3">{t.selection.count(works.length)}</p>
        <ul className="mt-8">
          {works.map((w) => (
            <li key={w.slug} className="selection-row">
              <Link href={`/works/${w.slug}`} className="selection-thumb" tabIndex={-1} aria-hidden="true">
                <Framed painting={w} sizes="120px" alt="" />
              </Link>
              <div className="min-w-0">
                <Link href={`/works/${w.slug}`} className="display t-item">
                  {w.title}
                </Link>
                <p className="t-small muted mt-1 tabular">
                  {w.medium}, {t.work.dims(w.size.w, w.size.h)}
                </p>
              </div>
              <span className="tabular">{formatMoney(w.price, money)}</span>
              <button
                type="button"
                className="link t-small"
                onClick={() => {
                  remove(w.slug);
                  showToast(t.work.toastRemoved(w.title));
                }}
                aria-label={`${t.work.remove} ${w.title}`}
              >
                {t.work.remove}
              </button>
            </li>
          ))}
        </ul>
        <p className="selection-total">
          <span className="muted">{t.selection.total}</span>
          <span className="display t-section tabular">{formatMoney(total, money)}</span>
        </p>
      </section>

      <section className="lg:col-span-5" aria-labelledby="details-title">
        <div className="panel">
          <h2 id="details-title" className="display t-item mb-6">
            {t.selection.yourDetails}
          </h2>
          <form className="grid gap-5" onSubmit={(e) => e.preventDefault()} noValidate>
            <label className="field">
              <span>{t.selection.name}</span>
              <input value={buyer.name} onChange={set("name")} autoComplete="name" aria-invalid={Boolean(errors.name)} />
              {errors.name ? <span className="field-error">{errors.name}</span> : null}
            </label>
            <label className="field">
              <span>{t.selection.phone}</span>
              <input value={buyer.phone} onChange={set("phone")} inputMode="tel" autoComplete="tel" aria-invalid={Boolean(errors.phone)} />
              {errors.phone ? <span className="field-error">{errors.phone}</span> : null}
            </label>
            <label className="field">
              <span>{t.selection.city}</span>
              <input value={buyer.city} onChange={set("city")} autoComplete="address-level2" aria-invalid={Boolean(errors.city)} />
              {errors.city ? <span className="field-error">{errors.city}</span> : null}
            </label>
            <label className="field">
              <span>{t.selection.note}</span>
              <textarea value={buyer.note} onChange={set("note")} rows={3} maxLength={500} />
              {errors.note ? <span className="field-error">{errors.note}</span> : null}
            </label>
            <div className="mt-2 flex flex-wrap gap-3">
              <a className="btn" href={whatsappLink(artist.whatsappNumber, message)} target="_blank" rel="noreferrer" onClick={onSend} data-send>
                {t.selection.send}
              </a>
              <button type="button" className="btn btn-quiet" onClick={onCopy}>
                {copied ? t.selection.copied : t.selection.copy}
              </button>
            </div>
          </form>
          <details className="mt-8">
            <summary className="link cursor-pointer t-small">{t.selection.preview}</summary>
            <pre className="message-preview" data-preview>
              {message}
            </pre>
          </details>
          <p className="t-small muted mt-6">{t.selection.noPayment}</p>
        </div>
      </section>
    </div>
  );
}
