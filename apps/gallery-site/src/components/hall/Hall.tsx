"use client";

import Link from "next/link";
import Image from "next/image";
import { useRef, useState } from "react";
import { artist } from "@/data/artist";
import { paintings, paintingSrc } from "@/data/paintings";
import { t } from "@/content/en";
import { formatMoney } from "@/lib/money";
import { gsap, ScrollTrigger, SplitText, registerGsap, useGSAP, prefersReducedMotion } from "@/lib/motion";
import { useMounted, useWebGL } from "@/lib/webgl";
import { HallScene } from "./HallScene";
import { activeIndex, hallState } from "./hall-state";

const money = { currency: artist.currency, locale: artist.locale };

/**
 * The walk-through gallery. The 3D stage is sticky; the sections beneath it
 * give the page its length and carry the labels. Scroll progress drives the
 * camera through `hallState`.
 */
export function Hall() {
  const root = useRef<HTMLDivElement>(null);
  const webgl = useWebGL();
  const mounted = useMounted();
  const [active, setActive] = useState(-1);
  const showStatic = mounted && !webgl;

  useGSAP(
    () => {
      registerGsap();
      const el = root.current;
      if (!el) return;
      hallState.progress = 0;
      hallState.intro = 0;
      const reduced = prefersReducedMotion();

      ScrollTrigger.create({
        trigger: el,
        start: "top top",
        end: "bottom bottom",
        onUpdate: (self) => {
          hallState.progress = self.progress;
          setActive(activeIndex(self.progress, paintings.length));
        },
      });

      gsap.to(hallState, { intro: 1, duration: reduced ? 0 : 2.2, ease: "power3.out", delay: 0.1 });

      // Hero title: lines rise one after another.
      const title = el.querySelector<HTMLElement>("[data-hero-title]");
      if (title) {
        const split = SplitText.create(title, { type: "lines", mask: "lines" });
        gsap.from(split.lines, { yPercent: 110, duration: 1.2, stagger: 0.12, ease: "power4.out", delay: 0.2 });
      }
      gsap.from("[data-hero-fade]", { y: 18, opacity: 0, duration: 1, stagger: 0.1, delay: 0.7 });

      // Each label fades up as its section arrives.
      el.querySelectorAll<HTMLElement>(".hall-caption").forEach((cap) => {
        gsap.from(cap.querySelectorAll("[data-reveal]"), {
          y: 26,
          opacity: 0,
          duration: 0.9,
          stagger: 0.08,
          scrollTrigger: { trigger: cap, start: "top 78%", once: true },
        });
      });

      const onMove = (e: PointerEvent) => {
        hallState.pointerX = (e.clientX / window.innerWidth) * 2 - 1;
        hallState.pointerY = -((e.clientY / window.innerHeight) * 2 - 1);
      };
      window.addEventListener("pointermove", onMove, { passive: true });
      return () => window.removeEventListener("pointermove", onMove);
    },
    { scope: root },
  );

  return (
    <div className="hall" ref={root} id="hall">
      <div className="hall-stage" aria-hidden="true">
        {webgl ? <HallScene /> : null}
      </div>

      <div className="hall-sections">
        {/* Intro */}
        <section className="hall-section container-x flex flex-col justify-center max-md:justify-start max-md:pt-[15vh]" aria-labelledby="hero-title">
          <p className="eyebrow mb-6" data-hero-fade>
            {t.hero.eyebrow}
          </p>
          <h1 id="hero-title" className="display text-hero max-w-[12ch]" data-hero-title>
            {t.hero.title[0]}
            <br />
            <span className="display-i text-gilt-400">{t.hero.title[1]}</span>
          </h1>
          <p className="text-lede mt-8 max-w-[44ch] text-muted" data-hero-fade>
            {t.hero.lede}
          </p>
          <div className="mt-10 flex flex-wrap items-center gap-4" data-hero-fade>
            <Link href="/works" className="btn btn-outline">
              {t.hero.viewAll}
            </Link>
            <span className="eyebrow inline-flex items-center gap-3">
              <span className="block h-px w-10 bg-ash-500" />
              {t.hero.scroll}
            </span>
          </div>
          {showStatic ? <p className="mt-10 max-w-[44ch] text-sm text-faint">{t.hall.staticNote}</p> : null}
        </section>

        {/* One label per work */}
        {paintings.map((p, i) => {
          const right = i % 2 !== 0; // the work hangs on one side, the label sits on the other
          return (
            <section
              key={p.slug}
              className={`hall-section container-x flex ${right ? "justify-end" : "justify-start"}`}
              aria-labelledby={`hall-${p.slug}`}
              data-hall-index={i}
            >
              <div className="hall-caption">
                {showStatic ? (
                  <Image
                    src={paintingSrc(p, "sm")}
                    alt={`${p.title}, ${p.medium}`}
                    width={640}
                    height={Math.round(640 / p.ratio)}
                    className="mb-6 w-full max-w-[360px] shadow-2xl"
                  />
                ) : null}
                <p className="eyebrow mb-4" data-reveal>
                  {t.hall.of(i + 1, paintings.length)}
                </p>
                <h2 id={`hall-${p.slug}`} className="display text-title" data-reveal>
                  {p.title}
                </h2>
                <p className="mt-4 text-muted" data-reveal>
                  {p.line}
                </p>
                <p className="mt-5 flex flex-wrap items-baseline gap-x-4 gap-y-1 text-sm text-faint" data-reveal>
                  <span>
                    {p.medium}
                    {p.year ? `, ${p.year}` : ""}
                  </span>
                  <span>{t.work.dims(p.size.w, p.size.h)}</span>
                  <span className="tabular text-bone-50">{formatMoney(p.price, money)}</span>
                </p>
                <Link href={`/works/${p.slug}`} className="btn btn-primary mt-7" data-reveal>
                  {t.hall.view}
                </Link>
              </div>
            </section>
          );
        })}

        {/* Closing */}
        <section className="hall-section container-x flex flex-col items-center justify-center text-center md:items-end md:text-end">
          <p className="eyebrow mb-5">{t.hall.end}</p>
          <p className="display text-title max-w-[18ch]">{t.hall.endLede}</p>
          <Link href="/works" className="btn btn-primary mt-9">
            {t.hero.viewAll}
          </Link>
        </section>
      </div>

      <nav className="hall-progress max-md:hidden" aria-label="Works in the hall">
        {paintings.map((p, i) => (
          <a
            key={p.slug}
            href={`#hall-${p.slug}`}
            aria-label={t.hall.goTo(p.title)}
            aria-current={active === i ? "true" : undefined}
          />
        ))}
      </nav>
    </div>
  );
}
