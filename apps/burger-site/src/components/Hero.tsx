"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef } from "react";
import { catalog } from "@/data/menu";
import { restaurant } from "@/data/restaurant";
import { t } from "@/content/en";
import { gsap, prefersReducedMotion, registerGsap, ScrollTrigger, useGSAP } from "@/lib/motion";
import { useUi } from "@/store/ui-store";
import { price } from "./ui/Price";
import { IconArrowDown, IconArrowRight } from "./ui/Icons";

const HERO_PRODUCT_ID = "double-trouble";

export function Hero() {
  const scope = useRef<HTMLElement>(null);
  const imageWrap = useRef<HTMLDivElement>(null);
  const openProduct = useUi((s) => s.openProduct);
  const product = catalog.get(HERO_PRODUCT_ID)!;

  useGSAP(
    () => {
      registerGsap();
      const q = gsap.utils.selector(scope);
      const reduced = prefersReducedMotion();

      if (reduced) {
        gsap.set(q("[data-reveal]"), { autoAlpha: 1 });
        return;
      }

      // One orchestrated entrance: type first, then the burger, then the details.
      const tl = gsap.timeline({ defaults: { ease: "expo.out" } });
      tl.set(q("[data-reveal]"), { autoAlpha: 1 })
        .from(q("[data-line]"), { yPercent: 115, duration: 1.2, stagger: 0.14 }, 0.15)
        .fromTo(imageWrap.current, { autoAlpha: 0, scale: 1.14, y: 80 }, { autoAlpha: 1, scale: 1, y: 0, duration: 1.6 }, 0.35)
        .from(q("[data-copy]"), { autoAlpha: 0, y: 18, duration: 0.9, stagger: 0.1 }, 0.9)
        .from(q("[data-float]"), { autoAlpha: 0, scale: 0.8, duration: 0.8, stagger: 0.12 }, 1.1);

      // Slow parallax on scroll: burger drifts down, headline up, so the hero has depth.
      gsap.to(imageWrap.current, {
        yPercent: 14,
        ease: "none",
        scrollTrigger: { trigger: scope.current, start: "top top", end: "bottom top", scrub: true },
      });
      gsap.to(q("[data-headline]"), {
        yPercent: -18,
        ease: "none",
        scrollTrigger: { trigger: scope.current, start: "top top", end: "bottom top", scrub: true },
      });
      ScrollTrigger.refresh();
    },
    { scope },
  );

  return (
    <section
      ref={scope}
      aria-labelledby="hero-title"
      className="grain relative isolate flex min-h-[100svh] flex-col overflow-hidden pt-[var(--nav-h)]"
    >
      {/* Headline */}
      <div className="container-x relative z-20 mt-[5svh] md:mt-[8svh]" data-headline>
        <h1 id="hero-title" className="display text-hero text-cream-50" data-reveal>
          {t.hero.headline.map((line, i) => (
            <span key={line} className="block overflow-hidden pb-[0.06em]">
              <span data-line className={`block ${i === 1 ? "ps-[0.6em] md:ps-[1.1em]" : ""}`}>
                {line}
              </span>
            </span>
          ))}
        </h1>
      </div>

      {/* Burger */}
      <div
        ref={imageWrap}
        data-reveal
        className="pointer-events-none relative z-10 mx-auto -mt-[12vw] -mb-[20vw] aspect-square w-[116vw] max-w-none sm:w-[90vw] sm:-mb-[14vw] md:absolute md:end-[-6vw] md:top-1/2 md:m-0 md:w-[min(64vw,96vh)] md:-translate-y-1/2"
        aria-hidden="true"
      >
        <div className="photo-blend relative h-full w-full">
          <Image
            src={product.image.src}
            alt=""
            fill
            priority
            fetchPriority="high"
            sizes="(max-width: 768px) 128vw, 64vw"
            className="object-cover"
            style={{ objectPosition: product.image.position }}
          />
        </div>
        {/* Product tag: the burger in the hero is a real menu item. */}
        <button
          type="button"
          data-float
          onClick={() => openProduct(product)}
          className="pointer-events-auto absolute start-[14%] top-[66%] flex items-center gap-3 rounded-full bg-cream-50/95 py-2 ps-4 pe-2 text-ink-900 shadow-[0_12px_40px_rgba(0,0,0,0.45)] backdrop-blur transition-transform duration-200 hover:scale-[1.03] md:start-[8%] md:top-[70%]"
          style={{ transitionTimingFunction: "var(--ease-out)" }}
        >
          <span className="text-sm font-medium">{product.name}</span>
          <span className="tabular rounded-full bg-ink-900 px-3 py-1.5 text-sm text-cream-50">{price(product.basePrice)}</span>
        </button>
      </div>

      {/* Copy and actions */}
      <div className="container-x relative z-20 mt-auto flex flex-col gap-6 pb-10 md:max-w-[46%] md:pb-16" data-reveal>
        <p data-copy className="max-w-[34ch] text-[17px] leading-relaxed text-muted md:text-lg">
          {t.hero.sub}
        </p>
        <div data-copy className="flex flex-wrap items-center gap-3">
          <Link href="/build" className="btn btn-primary">
            {t.hero.cta}
            <IconArrowRight width={18} height={18} />
          </Link>
          <a href="#signature" className="btn btn-ghost">
            {t.hero.secondary}
          </a>
        </div>
        <p data-copy className="text-sm text-faint">
          {restaurant.fulfilment.pickupEta} pickup. {restaurant.fulfilment.deliveryArea.toLowerCase()}.
        </p>
      </div>

      {/* Rotating ring: the one continuous motion on the page. */}
      <a
        href="#signature"
        data-float
        aria-label={t.hero.secondary}
        className="absolute bottom-8 end-[var(--gutter)] z-20 hidden h-28 w-28 items-center justify-center rounded-full text-cream-50 md:flex"
      >
        <svg viewBox="0 0 120 120" className="ring-spin absolute inset-0 h-full w-full" aria-hidden="true">
          <defs>
            <path id="ring-path" d="M60,60 m-46,0 a46,46 0 1,1 92,0 a46,46 0 1,1 -92,0" />
          </defs>
          <text className="fill-current" style={{ fontSize: 11, letterSpacing: "0.18em", fontFamily: "var(--font-sans)" }}>
            <textPath href="#ring-path">{t.hero.ring.toUpperCase()}</textPath>
          </text>
        </svg>
        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-cream-50 text-ink-900">
          <IconArrowDown />
        </span>
      </a>
    </section>
  );
}
