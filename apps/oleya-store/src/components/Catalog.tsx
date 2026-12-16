"use client";

import { useEffect, useRef, useState } from "react";
import { PRODUCTS, ROOMS, type Room } from "@/lib/catalog";
import { t, type Locale } from "@/lib/i18n";
import { ProductCard } from "./ProductCard";

// In the full list every fifth piece (0, 5, 10) is a wide feature card, which
// keeps whole rows in both the two-column phone grid and the three-column one.

export function Catalog({ locale }: { locale: Locale }) {
  const [room, setRoom] = useState<Room | "all">("all");
  const grid = useRef<HTMLDivElement>(null);
  const shown = PRODUCTS.filter((p) => room === "all" || p.room === room);

  // Cards rise in as they first enter the view. Without scripts, with reduced
  // motion, or once a room is picked, they are simply there.
  const revealed = useRef(false);
  useEffect(() => {
    const el = grid.current;
    if (!el) return;
    if (revealed.current) {
      el.classList.remove("reveal");
      return;
    }
    if (!("IntersectionObserver" in window) || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    revealed.current = true;
    const io = new IntersectionObserver((entries) => {
      let n = 0;
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        const card = e.target as HTMLElement;
        card.style.transitionDelay = `${Math.min(n++, 3) * 70}ms`;
        card.dataset.in = "";
        io.unobserve(card);
      }
    }, { rootMargin: "0px 0px -8% 0px" });
    el.classList.add("reveal");
    for (const card of el.children) io.observe(card);
    return () => io.disconnect();
  }, [room]);

  return (
    <section className="catalog" id="shop" aria-labelledby="shop-title">
      <div className="catalog-head">
        <h2 id="shop-title" className="section-title">{t("collectionTitle", locale)}</h2>
        <div className="room-tabs" role="group" aria-label={t("rooms", locale)}>
          {[{ id: "all" as const, name: { he: t("all", "he"), ar: t("all", "ar") } }, ...ROOMS].map((r) => (
            <button
              key={r.id}
              type="button"
              aria-pressed={room === r.id}
              className="room-tab"
              onClick={() => setRoom(r.id)}
            >
              {r.name[locale]}
            </button>
          ))}
        </div>
      </div>
      <div className="grid" ref={grid}>
        {shown.map((p, i) => (
          <ProductCard key={p.id} product={p} locale={locale} feature={room === "all" && i % 5 === 0} />
        ))}
      </div>
    </section>
  );
}
