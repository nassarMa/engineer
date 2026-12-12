"use client";

import { useState } from "react";
import { PRODUCTS, ROOMS, type Room } from "@/lib/catalog";
import { t, type Locale } from "@/lib/i18n";
import { ProductCard } from "./ProductCard";

const TINTS = [1, 0, 2, 0, 1, 3, 0, 2, 1, 0, 3, 2];

export function Catalog({ locale }: { locale: Locale }) {
  const [room, setRoom] = useState<Room | "all">("all");
  const shown = PRODUCTS.filter((p) => room === "all" || p.room === room);
  return (
    <section className="catalog" id="shop" aria-labelledby="shop-title">
      <div className="catalog-head">
        <h2 id="shop-title" className="section-title">{t("rooms", locale)}</h2>
        <div className="room-tabs" role="tablist" aria-label={t("rooms", locale)}>
          {[{ id: "all" as const, name: { he: t("all", "he"), ar: t("all", "ar") } }, ...ROOMS].map((r) => (
            <button
              key={r.id}
              role="tab"
              aria-selected={room === r.id}
              className="room-tab"
              onClick={() => setRoom(r.id)}
            >
              {r.name[locale]}
            </button>
          ))}
        </div>
      </div>
      <div className="grid">
        {shown.map((p) => (
          <ProductCard key={p.id} product={p} locale={locale} tint={TINTS[PRODUCTS.indexOf(p)]} />
        ))}
      </div>
    </section>
  );
}
