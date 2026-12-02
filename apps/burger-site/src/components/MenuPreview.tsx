"use client";

import Link from "next/link";
import { useRef } from "react";
import { categories, productsIn } from "@/data/menu";
import { t } from "@/content/en";
import { gsap, prefersReducedMotion, registerGsap, ScrollTrigger, useGSAP } from "@/lib/motion";
import { useUi } from "@/store/ui-store";
import { ProductCard } from "./menu/ProductCard";
import { IconArrowRight } from "./ui/Icons";

/** Home-page menu: classics and sides, on the cream surface. The page background
 *  itself tweens to cream as this section scrolls in, so the change is a transition
 *  rather than a hard edge. */
export function MenuPreview() {
  const scope = useRef<HTMLElement>(null);
  const setCream = useUi((s) => s.setCream);
  const classics = productsIn("classic").slice(0, 3);
  const sides = [...productsIn("sides"), ...productsIn("drinks")].slice(0, 3);

  useGSAP(
    () => {
      registerGsap();
      const reduced = prefersReducedMotion();
      const trigger = ScrollTrigger.create({
        trigger: scope.current,
        start: "top 55%",
        end: "bottom 45%",
        onToggle: (self) => {
          setCream(self.isActive);
          gsap.to(document.body, {
            backgroundColor: self.isActive ? "#f7efe2" : "#141210",
            duration: reduced ? 0 : 0.7,
            ease: "power2.inOut",
            overwrite: true,
          });
        },
      });
      if (!reduced) {
        gsap.from(gsap.utils.selector(scope)("[data-card]"), {
          y: 40,
          autoAlpha: 0,
          duration: 0.9,
          stagger: 0.08,
          ease: "expo.out",
          scrollTrigger: { trigger: scope.current, start: "top 70%", once: true },
        });
      }
      return () => {
        trigger.kill();
        setCream(false);
        gsap.set(document.body, { clearProps: "backgroundColor" });
      };
    },
    { scope },
  );

  return (
    <section ref={scope} id="menu" aria-labelledby="menu-title" className="theme-cream scroll-mt-[var(--nav-h)] !bg-transparent py-20 md:py-28">
      <div className="container-x">
        <div className="mb-10 grid gap-6 md:mb-14 md:grid-cols-[1fr_auto] md:items-end">
          <div>
            <h2 id="menu-title" className="display text-h1">
              {t.menu.title}
            </h2>
            <p className="mt-3 max-w-[44ch] text-muted">{t.menu.intro}</p>
          </div>
          <Link href="/menu" className="btn btn-primary w-fit">
            {t.menu.viewAll}
            <IconArrowRight width={18} height={18} />
          </Link>
        </div>

        {[
          { category: categories.find((c) => c.id === "classic")!, items: classics, lead: true },
          { category: categories.find((c) => c.id === "sides")!, items: sides, lead: false },
        ].map(({ category, items, lead }) => (
          <div key={category.id} className="mb-14 last:mb-0">
            <div className="mb-5 flex items-baseline justify-between border-b border-hairline pb-3">
              <h3 className="text-lg font-medium">{category.name}</h3>
              <p className="text-sm text-faint">{category.description}</p>
            </div>
            <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 md:grid-cols-3">
              {items.map((p, i) => (
                <div key={p.id} data-card className={lead && i === 0 ? "md:col-span-2" : ""}>
                  <ProductCard product={p} large={lead && i === 0} />
                </div>
              ))}
            </div>
          </div>
        ))}
        <p className="mt-10 text-xs text-faint">{t.menu.demoNote}</p>
      </div>
    </section>
  );
}
