"use client";

import { useEffect, useRef, useState } from "react";
import { categories, productsIn } from "@/data/menu";
import { t } from "@/content/en";
import { ProductCard } from "./ProductCard";

export function MenuBrowser() {
  const [active, setActive] = useState(categories[0].id);
  const barRef = useRef<HTMLDivElement>(null);

  // Highlight the category in view as the page scrolls.
  useEffect(() => {
    const sections = categories.map((c) => document.getElementById(`cat-${c.id}`)).filter(Boolean) as HTMLElement[];
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActive(visible[0].target.id.replace("cat-", "") as typeof active);
      },
      { rootMargin: "-45% 0px -50% 0px", threshold: 0 },
    );
    sections.forEach((s) => observer.observe(s));
    return () => observer.disconnect();
  }, []);

  // Keep the active chip visible in the horizontal bar on small screens.
  useEffect(() => {
    const chip = barRef.current?.querySelector<HTMLElement>(`[data-cat="${active}"]`);
    chip?.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
  }, [active]);

  return (
    <div className="theme-cream min-h-screen pt-[var(--nav-h)]">
      <div className="container-x pt-10 md:pt-16">
        <h1 className="display text-h1">{t.menu.title}</h1>
        <p className="mt-3 max-w-[48ch] text-muted">{t.menu.intro}</p>
      </div>

      <div className="sticky top-[var(--nav-h)] z-30 mt-8 border-y border-hairline bg-cream-50/90 backdrop-blur-md">
        <div ref={barRef} className="scroll-x container-x flex gap-2 py-3" role="tablist" aria-label={t.menu.title}>
          {categories.map((c) => (
            <a
              key={c.id}
              data-cat={c.id}
              href={`#cat-${c.id}`}
              role="tab"
              aria-selected={active === c.id}
              className={`shrink-0 snap-start rounded-full px-4 py-2.5 text-sm font-medium transition-colors ${
                active === c.id ? "bg-ink-900 text-cream-50" : "bg-transparent text-ink-900 hover:bg-ink-900/10"
              }`}
            >
              {c.name}
            </a>
          ))}
        </div>
      </div>

      <div className="container-x flex flex-col gap-20 py-12 md:py-16">
        {categories.map((c, ci) => {
          const items = productsIn(c.id);
          return (
            <section key={c.id} id={`cat-${c.id}`} aria-labelledby={`cat-${c.id}-title`} className="scroll-mt-[calc(var(--nav-h)+72px)]">
              <div className="mb-6 flex flex-wrap items-baseline justify-between gap-2 border-b border-hairline pb-4">
                <h2 id={`cat-${c.id}-title`} className="display text-h2">
                  {c.name}
                </h2>
                <p className="text-sm text-faint">{c.description}</p>
              </div>
              {items.length === 0 ? (
                <p className="text-muted">{t.menu.empty}</p>
              ) : (
                <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
                  {items.map((p, i) => (
                    <ProductCard key={p.id} product={p} large={ci === 0 && i === 0} priority={ci === 0 && i < 3} />
                  ))}
                </div>
              )}
            </section>
          );
        })}
        <p className="text-xs text-faint">{t.menu.demoNote}</p>
      </div>
    </div>
  );
}
