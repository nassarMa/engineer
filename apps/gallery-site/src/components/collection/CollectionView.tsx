"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { artist } from "@/data/artist";
import { paintingBySlug, paintingSrc } from "@/data/paintings";
import { formatMoney, sum } from "@/lib/money";
import { inquiryMessage, validateBuyer, type BuyerErrors } from "@/lib/inquiry";
import { whatsappLink } from "@/lib/whatsapp";
import type { Buyer } from "@/lib/types";
import { useCollection } from "@/store/collection-store";
import { t } from "@/content/en";

const money = { currency: artist.currency, locale: artist.locale };
const empty: Buyer = { name: "", phone: "", city: "", note: "" };

export function CollectionView() {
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
  const set = (k: keyof Buyer) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setBuyer((b) => ({ ...b, [k]: e.target.value }));

  if (!hydrated) return <p className="eyebrow">…</p>;

  if (works.length === 0) {
    return (
      <div className="max-w-[48ch]">
        <h1 className="display text-title">{t.collection.empty}</h1>
        <p className="mt-5 text-muted">{t.collection.emptyLede}</p>
        <Link href="/works" className="btn btn-primary mt-8">
          {t.collection.browse}
        </Link>
      </div>
    );
  }

  const onSend = (e: React.FormEvent) => {
    const errs = validateBuyer(buyer);
    setErrors(errs);
    if (Object.keys(errs).length) {
      e.preventDefault();
      return;
    }
    // Let the anchor open WhatsApp.
  };

  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      showToast(t.collection.copied);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      showToast("Copy failed. Select the preview and copy it.");
    }
  };

  return (
    <div className="grid gap-14 lg:grid-cols-12">
      <section className="lg:col-span-7" aria-labelledby="collection-title">
        <p className="eyebrow mb-4">{t.works.count(works.length)}</p>
        <h1 id="collection-title" className="display text-title">
          {t.collection.title}
        </h1>
        <ul className="mt-10 divide-y divide-hairline">
          {works.map((w) => (
            <li key={w.slug} className="flex items-center gap-5 py-5">
              <Link href={`/works/${w.slug}`} className="w-24 shrink-0">
                <Image src={paintingSrc(w, "sm")} alt="" width={200} height={Math.round(200 / w.ratio)} className="h-auto w-full" />
              </Link>
              <div className="min-w-0 flex-1">
                <Link href={`/works/${w.slug}`} className="display block text-[24px] leading-tight hover:text-gilt-400">
                  {w.title}
                </Link>
                <p className="mt-1 text-sm text-faint">
                  {w.medium} · {t.work.dims(w.size.w, w.size.h)}
                </p>
              </div>
              <span className="tabular text-sm">{formatMoney(w.price, money)}</span>
              <button
                type="button"
                className="btn btn-ghost text-xs"
                onClick={() => {
                  remove(w.slug);
                  showToast(t.work.removed(w.title));
                }}
                aria-label={`${t.work.remove}: ${w.title}`}
              >
                ✕
              </button>
            </li>
          ))}
        </ul>
        <p className="hairline-t mt-2 flex justify-between pt-6">
          <span className="eyebrow self-center">{t.collection.total}</span>
          <span className="display text-[32px] tabular">{formatMoney(total, money)}</span>
        </p>
      </section>

      <section className="lg:col-span-5" aria-labelledby="details-title">
        <h2 id="details-title" className="eyebrow mb-6">
          {t.collection.yourDetails}
        </h2>
        <form className="grid gap-5" onSubmit={(e) => e.preventDefault()} noValidate>
          <label className="field">
            <span>{t.collection.name}</span>
            <input value={buyer.name} onChange={set("name")} autoComplete="name" aria-invalid={Boolean(errors.name)} />
            {errors.name ? <span className="field-error">{errors.name}</span> : null}
          </label>
          <label className="field">
            <span>{t.collection.phone}</span>
            <input value={buyer.phone} onChange={set("phone")} inputMode="tel" autoComplete="tel" aria-invalid={Boolean(errors.phone)} />
            {errors.phone ? <span className="field-error">{errors.phone}</span> : null}
          </label>
          <label className="field">
            <span>{t.collection.city}</span>
            <input value={buyer.city} onChange={set("city")} autoComplete="address-level2" aria-invalid={Boolean(errors.city)} />
            {errors.city ? <span className="field-error">{errors.city}</span> : null}
          </label>
          <label className="field">
            <span>{t.collection.note}</span>
            <textarea value={buyer.note} onChange={set("note")} rows={3} maxLength={500} />
            {errors.note ? <span className="field-error">{errors.note}</span> : null}
          </label>
          <div className="mt-2 flex flex-wrap gap-3">
            <a
              className="btn btn-primary"
              href={whatsappLink(artist.whatsappNumber, message)}
              target="_blank"
              rel="noreferrer"
              onClick={onSend}
              data-send
            >
              {t.collection.send}
            </a>
            <button type="button" className="btn btn-outline" onClick={onCopy}>
              {copied ? t.collection.copied : t.collection.copy}
            </button>
          </div>
        </form>
        <details className="mt-8 text-sm text-faint">
          <summary className="cursor-pointer text-muted">{t.collection.preview}</summary>
          <pre className="mt-3 whitespace-pre-wrap rounded-sm bg-ink-800 p-4 font-sans text-xs text-muted" data-preview>
            {message}
          </pre>
        </details>
        <p className="mt-6 text-sm text-faint">
          <strong className="text-muted">{t.collection.how}.</strong> {t.collection.noPayment}
        </p>
      </section>
    </div>
  );
}
