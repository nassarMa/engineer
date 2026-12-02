"use client";

import Image from "next/image";
import { useCallback, useRef, useState } from "react";
import { featuredProducts } from "@/data/menu";
import { t } from "@/content/en";
import { defaultSelection } from "@/lib/pricing";
import { gsap, prefersReducedMotion, registerGsap, useGSAP } from "@/lib/motion";
import { useCart } from "@/store/cart-store";
import { useUi } from "@/store/ui-store";
import { Price } from "./ui/Price";
import { IconArrowLeft, IconArrowRight, IconPlus } from "./ui/Icons";

export function Showcase() {
  const items = featuredProducts;
  const [index, setIndex] = useState(0);
  const [dir, setDir] = useState(1);
  const scope = useRef<HTMLElement>(null);
  const prevIndex = useRef(0);
  const pointerStart = useRef<{ x: number; y: number } | null>(null);
  const add = useCart((s) => s.add);
  const setOpen = useCart((s) => s.setOpen);
  const showToast = useCart((s) => s.showToast);
  const openProduct = useUi((s) => s.openProduct);
  const current = items[index];

  const go = useCallback(
    (delta: number) => {
      setDir(delta >= 0 ? 1 : -1);
      setIndex((i) => (i + delta + items.length) % items.length);
    },
    [items.length],
  );

  // Switch animation: the outgoing burger slides away as the incoming one lands,
  // the text lines rise in, and the section's accent cross-fades.
  useGSAP(
    () => {
      registerGsap();
      const q = gsap.utils.selector(scope);
      const from = prevIndex.current;
      prevIndex.current = index;
      const reduced = prefersReducedMotion();
      const section = scope.current!;

      gsap.to(section, { "--accent": current.accent ?? "#f2541b", duration: reduced ? 0 : 0.8, ease: "power2.inOut" });

      const incoming = q(`[data-slide="${index}"]`);
      const outgoing = from !== index ? q(`[data-slide="${from}"]`) : [];
      const others = q("[data-slide]").filter((el) => el !== incoming[0] && el !== outgoing[0]);
      gsap.set(others, { autoAlpha: 0 });

      if (reduced) {
        gsap.set(outgoing, { autoAlpha: 0 });
        gsap.set(incoming, { autoAlpha: 1, x: 0, scale: 1 });
        gsap.set(q("[data-text]"), { autoAlpha: 1, y: 0 });
        return;
      }

      const tl = gsap.timeline({ defaults: { ease: "expo.out" } });
      if (outgoing.length) {
        tl.to(outgoing, { autoAlpha: 0, x: -dir * 90, scale: 0.9, duration: 0.5, ease: "power2.in" }, 0);
      }
      tl.fromTo(incoming, { autoAlpha: 0, x: dir * 140, scale: 1.08 }, { autoAlpha: 1, x: 0, scale: 1, duration: 1.1 }, outgoing.length ? 0.25 : 0);
      tl.fromTo(q("[data-text]"), { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.8, stagger: 0.07 }, outgoing.length ? 0.35 : 0.1);
    },
    { scope, dependencies: [index] },
  );

  const onPointerDown = (e: React.PointerEvent) => {
    pointerStart.current = { x: e.clientX, y: e.clientY };
  };
  const onPointerUp = (e: React.PointerEvent) => {
    const start = pointerStart.current;
    pointerStart.current = null;
    if (!start) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.3) go(dx < 0 ? 1 : -1);
  };

  const quickAdd = () => {
    const result = add(current, defaultSelection(current), 1);
    if (result.ok) {
      showToast(`${t.product.added}: ${current.name}`, { label: t.cart.title, run: () => setOpen(true) });
    } else {
      openProduct(current);
    }
  };

  return (
    <section
      ref={scope}
      id="signature"
      aria-labelledby="signature-title"
      className="relative isolate scroll-mt-[var(--nav-h)] overflow-hidden py-16 md:py-24"
      style={{
        ["--accent" as string]: current.accent ?? "#f2541b",
        background: "linear-gradient(180deg, var(--char-900) 0%, color-mix(in oklab, var(--accent) 16%, var(--char-900)) 50%, var(--char-900) 100%)",
        transition: "background 600ms",
      }}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") go(1);
        if (e.key === "ArrowLeft") go(-1);
      }}
    >
      <div className="container-x">
        <div className="mb-8 flex items-end justify-between gap-4 md:mb-12">
          <h2 id="signature-title" className="display text-h2 text-cream-50">
            {t.showcase.title}
          </h2>
          <p className="tabular text-sm text-faint">
            {String(index + 1).padStart(2, "0")} <span className="opacity-50">/ {String(items.length).padStart(2, "0")}</span>
          </p>
        </div>

        <div className="grid items-center gap-8 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] md:gap-12">
          {/* Stage */}
          <div
            className="relative order-1 -mx-[var(--gutter)] aspect-[5/4] touch-pan-y select-none md:order-2 md:mx-0 md:aspect-square"
            onPointerDown={onPointerDown}
            onPointerUp={onPointerUp}
            onPointerCancel={() => (pointerStart.current = null)}
            role="group"
            aria-roledescription="carousel"
            aria-label={t.showcase.title}
          >
            <div
              aria-hidden="true"
              className="absolute inset-[12%] rounded-full blur-3xl"
              style={{ background: "radial-gradient(circle, color-mix(in oklab, var(--accent) 55%, transparent) 0%, transparent 70%)" }}
            />
            {items.map((p, i) => (
              <div
                key={p.id}
                data-slide={i}
                className="photo-blend-soft absolute inset-0"
                style={{ opacity: i === 0 ? 1 : 0 }}
                aria-hidden={i !== index}
              >
                <Image
                  src={p.image.src}
                  alt={i === index ? p.image.alt : ""}
                  fill
                  sizes="(max-width: 768px) 100vw, 55vw"
                  className="object-cover"
                  style={{ objectPosition: p.image.position }}
                  priority={i === 0}
                />
              </div>
            ))}
            <p className="pointer-events-none absolute bottom-3 start-1/2 -translate-x-1/2 text-xs text-faint md:hidden">{t.showcase.swipeHint}</p>
          </div>

          {/* Text */}
          <div className="order-2 md:order-1" aria-live="polite">
            <div key={current.id}>
              <h3 data-text className="display text-huge text-cream-50">
                {current.name}
              </h3>
              <p data-text className="mt-4 text-lg text-cream-100">
                {current.tagline}
              </p>
              <p data-text className="mt-3 max-w-[46ch] text-[15px] leading-relaxed text-muted">
                {current.description}
              </p>
              <div data-text className="mt-8 flex flex-wrap items-center gap-3">
                <Price amount={current.basePrice} className="display text-[40px] text-cream-50" />
                <button type="button" className="btn btn-primary" onClick={quickAdd}>
                  <IconPlus width={18} height={18} />
                  {t.showcase.add}
                </button>
                <button type="button" className="btn btn-ghost" onClick={() => openProduct(current)}>
                  {t.showcase.customize}
                </button>
              </div>
            </div>

            <div className="mt-10 flex items-center gap-3">
              <button type="button" className="icon-btn" onClick={() => go(-1)} aria-label={t.showcase.prev}>
                <IconArrowLeft />
              </button>
              <button type="button" className="icon-btn" onClick={() => go(1)} aria-label={t.showcase.next}>
                <IconArrowRight />
              </button>
              <div className="ms-2 flex items-center gap-2" role="tablist" aria-label={t.showcase.title}>
                {items.map((p, i) => (
                  <button
                    key={p.id}
                    type="button"
                    role="tab"
                    aria-selected={i === index}
                    aria-label={p.name}
                    onClick={() => {
                      setDir(i > index ? 1 : -1);
                      setIndex(i);
                    }}
                    className="flex h-11 w-6 items-center justify-center"
                  >
                    <span
                      className="block h-1.5 rounded-full transition-all duration-300"
                      style={{ width: i === index ? 28 : 8, background: i === index ? "var(--accent)" : "var(--hairline)" }}
                    />
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
