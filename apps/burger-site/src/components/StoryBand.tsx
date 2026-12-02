"use client";

import Image from "next/image";
import { useRef } from "react";
import { catalog } from "@/data/menu";
import { restaurant } from "@/data/restaurant";
import { t } from "@/content/en";
import { gsap, prefersReducedMotion, registerGsap, useGSAP } from "@/lib/motion";

const words = ["Smashed thin", "Edges like lace", "Buns in the drippings", "No heat lamps", "Eleven minutes"];

export function StoryBand() {
  const scope = useRef<HTMLElement>(null);
  const product = catalog.get("garden-smash")!;

  useGSAP(
    () => {
      registerGsap();
      if (prefersReducedMotion()) return;
      const q = gsap.utils.selector(scope);
      gsap.to(q("[data-parallax]"), {
        yPercent: -16,
        ease: "none",
        scrollTrigger: { trigger: scope.current, start: "top bottom", end: "bottom top", scrub: true },
      });
      gsap.from(q("[data-fact]"), {
        y: 30,
        autoAlpha: 0,
        stagger: 0.12,
        duration: 0.9,
        ease: "expo.out",
        scrollTrigger: { trigger: q("[data-facts]")[0], start: "top 80%", once: true },
      });
    },
    { scope },
  );

  return (
    <section ref={scope} id="story" aria-labelledby="story-title" className="relative isolate scroll-mt-[var(--nav-h)] overflow-hidden py-20 md:py-32">
      {/* Marquee: a quiet band of the kitchen's own words. */}
      <div className="mb-16 overflow-hidden border-y border-hairline py-4" aria-hidden="true">
        <div className="marquee-track flex w-max gap-12 whitespace-nowrap">
          {[...words, ...words].map((w, i) => (
            <span key={i} className="display text-[28px] text-faint md:text-[40px]">
              {w}
              <span className="ms-12 inline-block h-2 w-2 translate-y-[-0.35em] rounded-full bg-ember-500" />
            </span>
          ))}
        </div>
      </div>

      <div className="container-x grid items-center gap-12 md:grid-cols-2 md:gap-20">
        <div className="relative order-2 -mx-[var(--gutter)] aspect-[4/3] md:order-1 md:mx-0 md:aspect-[5/4]">
          <div data-parallax className="photo-blend-soft absolute inset-[-10%]">
            <Image src={product.image.src} alt={product.image.alt} fill sizes="(max-width: 768px) 100vw, 50vw" className="object-cover" style={{ objectPosition: product.image.position }} />
          </div>
        </div>
        <div className="order-1 md:order-2">
          <h2 id="story-title" className="display text-h1 text-cream-50">
            {t.story.title}
          </h2>
          <p className="mt-6 max-w-[48ch] text-lg leading-relaxed text-muted">{t.story.body}</p>
          <dl data-facts className="mt-10 grid grid-cols-3 gap-6 border-t border-hairline pt-8">
            {restaurant.facts.map((f) => (
              <div key={f.label} data-fact>
                <dt className="sr-only">{f.label}</dt>
                <dd className="display text-[40px] leading-none text-cream-50 md:text-[56px]">{f.value}</dd>
                <dd className="mt-2 text-sm text-faint">{f.label}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}
