"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { AppLink } from "./AppLink";
import { productBySlug } from "@/lib/catalog";
import { t, type Locale } from "@/lib/i18n";
import { formatMoney } from "@/lib/money";
import { fromPrice } from "@/lib/pricing";
import { PRINT_END, PRINT_FRAMES, PRINT_START, loadOrder, printFrameSrc, printPercent } from "@/lib/media";

// The home hero: a printer builds the book tower as the visitor scrolls.
// 120 pre-rendered frames are drawn on a canvas; GSAP ScrollTrigger maps the
// scroll position across a tall section to a frame, and fades four text beats
// in and out on the same timeline. With reduced motion, or before scripts
// run, the section is a normal block that shows the finished print.

const LAST = PRINT_FRAMES - 1;

/** Frame windows for the four beats: [fade in, fade out]. The first starts shown, the last stays. */
const BEATS: [number, number][] = [[0, 12], [18, 50], [56, 88], [96, LAST]];

export function PrintHero({ locale }: { locale: Locale }) {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pctRef = useRef<HTMLSpanElement>(null);
  const barRef = useRef<HTMLSpanElement>(null);
  const tower = productBySlug("book-tower")!;

  useEffect(() => {
    const section = sectionRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!section || !canvas || !ctx) return;
    gsap.registerPlugin(ScrollTrigger);

    const frames: (HTMLImageElement | null)[] = new Array(PRINT_FRAMES).fill(null);
    let current = 0;
    let drawn = -1;
    let shownPct = -1;
    let cancelled = false;

    const nearestLoaded = (i: number): number => {
      for (let d = 0; d < PRINT_FRAMES; d++) {
        if (i - d >= 0 && frames[i - d]) return i - d;
        if (i + d <= LAST && frames[i + d]) return i + d;
      }
      return -1;
    };

    const draw = () => {
      const pct = printPercent(current);
      if (pct !== shownPct) {
        shownPct = pct;
        if (pctRef.current) pctRef.current.textContent = `${pct}%`;
        if (barRef.current) barRef.current.style.transform = `scaleX(${pct / 100})`;
      }
      const i = nearestLoaded(current);
      if (i < 0 || i === drawn) return;
      const img = frames[i]!;
      const { width: cw, height: ch } = canvas;
      const scale = Math.min(cw / img.naturalWidth, ch / img.naturalHeight);
      const w = img.naturalWidth * scale;
      const h = img.naturalHeight * scale;
      ctx.clearRect(0, 0, cw, ch);
      ctx.drawImage(img, (cw - w) / 2, (ch - h) / 2, w, h);
      drawn = i;
    };

    const fit = () => {
      const r = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.round(r.width * dpr));
      canvas.height = Math.max(1, Math.round(r.height * dpr));
      drawn = -1;
      draw();
    };
    const resize = new ResizeObserver(fit);
    resize.observe(canvas);

    const mm = gsap.matchMedia();
    mm.add(
      { motion: "(prefers-reduced-motion: no-preference)", still: "(prefers-reduced-motion: reduce)" },
      (context) => {
        const { motion } = context.conditions as { motion: boolean; still: boolean };
        if (!motion) {
          section.classList.remove("is-live");
          section.classList.add("is-still");
          return;
        }
        section.classList.add("is-live");
        section.classList.remove("is-still");
        current = 0;
        drawn = -1;
        draw();

        // Frames load only when they will be played: six requests at a time, in loadOrder().
        const queue = loadOrder();
        const next = () => {
          const i = queue.shift();
          if (i === undefined || cancelled) return;
          if (frames[i]) { next(); return; }
          const img = new Image();
          img.decoding = "async";
          img.onload = () => {
            if (cancelled) return;
            frames[i] = img;
            if (nearestLoaded(current) === i) { drawn = -1; draw(); }
            next();
          };
          img.onerror = () => next();
          img.src = printFrameSrc(i);
        };
        for (let k = 0; k < 6; k++) next();

        const beats = gsap.utils.toArray<HTMLElement>(".print-beat", section);
        const meter = section.querySelector<HTMLElement>(".print-meter");
        const state = { frame: 0 };
        const tl = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: { trigger: section, start: "top top", end: "bottom bottom", scrub: 0.6, invalidateOnRefresh: true },
        });
        tl.to(state, {
          frame: LAST,
          duration: LAST,
          onUpdate: () => {
            const f = Math.round(state.frame);
            if (f !== current) { current = f; draw(); }
          },
        }, 0);

        beats.forEach((beat, n) => {
          const [from, to] = BEATS[n] ?? [0, LAST];
          if (n === 0) gsap.set(beat, { autoAlpha: 1, y: 0 });
          else tl.fromTo(beat, { autoAlpha: 0, y: 28 }, { autoAlpha: 1, y: 0, duration: 5, ease: "power2.out" }, from);
          if (to < LAST) tl.to(beat, { autoAlpha: 0, y: -20, duration: 4, ease: "power1.in" }, to - 4);
        });
        if (meter) {
          tl.fromTo(meter, { autoAlpha: 0 }, { autoAlpha: 1, duration: 3 }, PRINT_START - 3);
          tl.to(meter, { autoAlpha: 0, duration: 3 }, PRINT_END + 2);
        }
        ScrollTrigger.refresh();
        // The section just grew; a link to an anchor below it (#shop) should still land there.
        const anchor = decodeURIComponent(window.location.hash.slice(1));
        if (anchor && !anchor.startsWith("/")) document.getElementById(anchor)?.scrollIntoView();
        return () => {
          queue.length = 0;
          section.classList.remove("is-live");
          gsap.set([...beats, meter].filter(Boolean), { clearProps: "all" });
        };
      },
    );

    return () => {
      cancelled = true;
      resize.disconnect();
      mm.revert();
    };
  }, []);

  return (
    <section ref={sectionRef} className="print-hero" aria-labelledby="print-title">
      <div className="print-stage">
        <div className="print-visual">
          {/* The finished print, for reduced motion and before scripts run; the canvas covers it when live. */}
          {/* eslint-disable-next-line @next/next/no-img-element -- static export, pre-sized WebP */}
          <img className="print-poster" src={printFrameSrc(LAST)} alt="" width={900} height={1125} fetchPriority="high" />
          <canvas ref={canvasRef} className="print-canvas" role="img" aria-label={t("printAlt", locale)} />
          <div className="print-meter" aria-hidden>
            <span className="print-meter-label">{t("printing", locale)}</span>
            <span ref={pctRef} className="print-meter-pct" dir="ltr">0%</span>
            <span className="print-meter-track"><span ref={barRef} className="print-meter-bar" /></span>
          </div>
        </div>

        <div className="print-copy">
          <div className="print-beat print-beat-intro">
            <p className="print-kicker">{t("tagline", locale)}</p>
            <h1 id="print-title" className="print-title">
              {t("heroTitle", locale).split("\n").map((line) => <span key={line}>{line}</span>)}
            </h1>
            <p className="print-text">
              <span className="when-live">{t("heroText", locale)}</span>
              <span className="when-still">{t("heroTextStill", locale)}</span>
            </p>
            <p className="print-cue" aria-hidden>{t("scrollCue", locale)}</p>
          </div>
          <div className="print-beat">
            <p className="print-step" dir="ltr">01</p>
            <h2 className="print-heading">{t("beat1Title", locale)}</h2>
            <p className="print-text">{t("beat1Text", locale)}</p>
          </div>
          <div className="print-beat">
            <p className="print-step" dir="ltr">02</p>
            <h2 className="print-heading">{t("beat2Title", locale)}</h2>
            <p className="print-text">{t("beat2Text", locale)}</p>
          </div>
          <div className="print-beat print-beat-final">
            <p className="print-kicker">{t("beat3Kicker", locale)}</p>
            <h2 className="print-heading">{tower.name[locale]}</h2>
            <p className="print-text">{tower.short[locale]} · <span className="print-price">{formatMoney(fromPrice(tower), locale)}</span></p>
            <div className="print-actions">
              <AppLink className="btn btn-light" href={`/${locale}/p/${tower.slug}`}>{t("seePiece", locale)}</AppLink>
              <a className="btn btn-ghost-light" href="#shop">{t("shopCta", locale)}</a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
