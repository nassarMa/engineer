"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { AppLink } from "./AppLink";
import { productBySlug } from "@/lib/catalog";
import { t, type Locale } from "@/lib/i18n";
import { formatMoney } from "@/lib/money";
import { fromPrice } from "@/lib/pricing";
import {
  METER_LAYERS, PRINT_END, PRINT_FRAMES, PRINT_START,
  easeStep, litLayers, loadOrder, printFrameSrc, printPercent,
} from "@/lib/media";

// The home hero: a printer builds the book tower as the visitor scrolls.
// 240 pre-rendered frames are drawn on a canvas inside an arch. Scroll sets a
// target frame; a requestAnimationFrame loop eases the shown position toward
// it and cross-fades the two nearest frames, so the motion stays smooth
// between frames and on fast flicks. The four text beats run on a GSAP
// timeline scrubbed by the same section. With reduced motion, or before
// scripts run, the section is a normal block that shows the finished print.

const LAST = PRINT_FRAMES - 1;

/** Frame windows for the four beats: [fade in, fade out]. The first starts shown, the last stays. */
const BEATS: [number, number][] = [[0, 26], [38, 100], [112, 176], [192, LAST]];

export function PrintHero({ locale }: { locale: Locale }) {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pctRef = useRef<HTMLSpanElement>(null);
  const layersRef = useRef<HTMLSpanElement>(null);
  const tower = productBySlug("book-tower")!;

  useEffect(() => {
    const section = sectionRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!section || !canvas || !ctx) return;
    gsap.registerPlugin(ScrollTrigger);
    // Phones resize the viewport when the address bar slides; that must not restart the scroll maths.
    ScrollTrigger.config({ ignoreMobileResize: true });

    const frames: (HTMLImageElement | null)[] = new Array(PRINT_FRAMES).fill(null);
    const ticks = layersRef.current ? Array.from(layersRef.current.children) as HTMLElement[] : [];
    let target = 0;
    let pos = 0;
    let shown = -1;
    let shownPct = -1;
    let shownLit = -1;
    let dirty = true;
    let raf = 0;
    let last = 0;
    let cancelled = false;

    const nearestLoaded = (i: number): number => {
      for (let d = 0; d < PRINT_FRAMES; d++) {
        if (i - d >= 0 && frames[i - d]) return i - d;
        if (i + d <= LAST && frames[i + d]) return i + d;
      }
      return -1;
    };

    const paint = (img: HTMLImageElement, alpha: number) => {
      const { width: cw, height: ch } = canvas;
      // Cover the arch, anchored a little below centre so the printer bed stays in view.
      const scale = Math.max(cw / img.naturalWidth, ch / img.naturalHeight);
      const w = img.naturalWidth * scale;
      const h = img.naturalHeight * scale;
      ctx.globalAlpha = alpha;
      ctx.drawImage(img, (cw - w) / 2, (ch - h) * 0.55, w, h);
    };

    const meter = (frame: number) => {
      const pct = printPercent(frame);
      if (pct === shownPct) return;
      shownPct = pct;
      if (pctRef.current) pctRef.current.textContent = `${pct}%`;
      const lit = litLayers(pct);
      if (lit !== shownLit) {
        shownLit = lit;
        ticks.forEach((tick, k) => tick.classList.toggle("on", k < lit));
      }
    };

    const draw = () => {
      meter(pos);
      const base = Math.floor(pos);
      const frac = pos - base;
      const key = Math.round(pos * 50) / 50;
      if (!dirty && key === shown) return;
      const a = nearestLoaded(base);
      if (a < 0) return;
      ctx.globalAlpha = 1;
      paint(frames[a]!, 1);
      // Cross-fade into the next frame when it is already here; otherwise hold the nearest one.
      const b = base + 1;
      if (a === base && frac > 0.02 && b <= LAST && frames[b]) paint(frames[b]!, frac);
      ctx.globalAlpha = 1;
      shown = key;
      dirty = false;
      // The finished-print poster stays up until the canvas has a real frame.
      if (!section.classList.contains("has-frame")) section.classList.add("has-frame");
    };

    const tick = (now: number) => {
      raf = 0;
      const dt = last ? Math.min(64, now - last) : 16;
      last = now;
      const gap = target - pos;
      pos = Math.abs(gap) < 0.01 ? target : pos + gap * easeStep(dt);
      draw();
      if (pos !== target) raf = requestAnimationFrame(tick);
      else last = 0;
    };
    const wake = () => { if (!raf) raf = requestAnimationFrame(tick); };

    const header = document.querySelector<HTMLElement>(".header");
    const headH = () => header?.offsetHeight ?? 0;
    let knownHead = -1;
    let ready = false;
    const fit = () => {
      // The stage pins below the sticky header, whatever its height on this screen
      // (the demo banner can wrap when the web font arrives, or on rotation).
      const h = headH();
      if (h !== knownHead) {
        knownHead = h;
        section.style.setProperty("--head-h", `${h}px`);
        if (ready) ScrollTrigger.refresh();
      }
      const r = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.round(r.width * dpr));
      canvas.height = Math.max(1, Math.round(r.height * dpr));
      dirty = true;
      draw();
    };
    const resize = new ResizeObserver(fit);
    resize.observe(canvas);
    if (header) resize.observe(header);

    // The header is night while the hero is under it (the stylesheet's default on
    // this page, so there is no flash at load) and turns light once past it.
    const overHero = ScrollTrigger.create({
      trigger: section,
      start: () => `top ${headH() + 2}px`,
      end: () => `bottom ${headH()}px`,
      invalidateOnRefresh: true,
      onToggle: (self) => document.documentElement.toggleAttribute("data-past-hero", !self.isActive && self.progress >= 1),
    });

    const mm = gsap.matchMedia();
    mm.add(
      { motion: "(prefers-reduced-motion: no-preference)", still: "(prefers-reduced-motion: reduce)" },
      (context) => {
        const { motion } = context.conditions as { motion: boolean; still: boolean };
        const root = document.documentElement;
        if (!motion) {
          root.classList.remove("motion");
          ready = true;
          ScrollTrigger.refresh();
          return;
        }
        // Usually already set by the inline script in the layout, before first paint.
        root.classList.add("motion");
        target = pos = 0;
        dirty = true;

        // Frames load in loadOrder(), six requests at a time, and are decoded off the main
        // thread before they are drawn. The first and last frame load at once; the rest
        // wait for the first scroll or an idle moment, so they don't compete with the
        // first screen. With Save-Data on, every fourth frame is enough.
        const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;
        const order = loadOrder();
        const queue = saveData ? order.filter((i) => i === LAST || i % 4 === 0) : order;
        let started = false;
        const next = () => {
          const i = queue.shift();
          if (i === undefined || cancelled) return;
          if (frames[i]) { next(); return; }
          const img = new Image();
          img.decoding = "async";
          img.src = printFrameSrc(i);
          const done = () => {
            if (cancelled) return;
            frames[i] = img;
            const base = Math.floor(pos);
            if (i === base || i === base + 1 || nearestLoaded(base) === i) { dirty = true; draw(); }
            next();
          };
          (img.decode ? img.decode() : Promise.reject()).then(done, () => {
            if (img.complete && img.naturalWidth) done();
            else img.addEventListener("load", done, { once: true }), img.addEventListener("error", () => next(), { once: true });
          });
        };
        next();
        next();
        const startAll = () => {
          if (started) return;
          started = true;
          for (let k = 0; k < 6; k++) next();
        };
        const idle = window.setTimeout(startAll, 1200);

        const scrub = ScrollTrigger.create({
          trigger: section,
          start: () => `top ${headH()}px`,
          end: "bottom bottom",
          invalidateOnRefresh: true,
          onUpdate: (self) => { startAll(); target = self.progress * LAST; wake(); },
        });

        // Text beats: tied straight to the scroll position, so they never lag behind the picture.
        const beats = gsap.utils.toArray<HTMLElement>(".print-beat", section);
        const meterEl = section.querySelector<HTMLElement>(".print-meter");
        const tl = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: { trigger: section, start: () => `top ${headH()}px`, end: "bottom bottom", scrub: true, invalidateOnRefresh: true },
        });
        tl.set({}, {}, LAST);
        beats.forEach((beat, n) => {
          const [from, to] = BEATS[n] ?? [0, LAST];
          if (n === 0) gsap.set(beat, { autoAlpha: 1, y: 0 });
          else tl.fromTo(beat, { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 10, ease: "power2.out" }, from);
          if (to < LAST) tl.to(beat, { autoAlpha: 0, y: -18, duration: 8, ease: "power1.in" }, to - 8);
        });
        if (meterEl) {
          tl.fromTo(meterEl, { autoAlpha: 0 }, { autoAlpha: 1, duration: 6 }, PRINT_START - 6);
          tl.to(meterEl, { autoAlpha: 0, duration: 6 }, PRINT_END + 4);
        }
        ready = true;
        ScrollTrigger.refresh();
        target = pos = scrub.progress * LAST;
        dirty = true;
        draw();
        // The section just grew; a link to an anchor below it (#shop) should still land there.
        let anchor = "";
        try { anchor = decodeURIComponent(window.location.hash.slice(1)); } catch { /* a malformed hash: stay at the top */ }
        if (anchor && !anchor.startsWith("/")) document.getElementById(anchor)?.scrollIntoView({ behavior: "instant" });
        return () => {
          window.clearTimeout(idle);
          queue.length = 0;
          scrub.kill();
          if (raf) cancelAnimationFrame(raf);
          raf = 0;
          gsap.set([...beats, meterEl].filter(Boolean), { clearProps: "all" });
        };
      },
    );

    return () => {
      cancelled = true;
      if (raf) cancelAnimationFrame(raf);
      resize.disconnect();
      overHero.kill();
      document.documentElement.removeAttribute("data-past-hero");
      mm.revert();
    };
  }, []);

  const titleLines = t("heroTitle", locale).split("\n");

  return (
    <section ref={sectionRef} className="print-hero" aria-labelledby="print-title">
      <div className="print-stage">
        <div className="print-visual">
          <div className="print-arch">
            {/* The finished print, for reduced motion and before scripts run; the canvas covers it when live. */}
            {/* eslint-disable-next-line @next/next/no-img-element -- static export, pre-sized WebP */}
            <img className="print-poster" src={printFrameSrc(LAST)} alt="" width={800} height={1000} fetchPriority="high" />
            <canvas ref={canvasRef} className="print-canvas" role="img" aria-label={t("printAlt", locale)} />
            <div className="print-meter" aria-hidden>
              <span ref={pctRef} className="print-meter-pct" dir="ltr">0%</span>
              <span ref={layersRef} className="print-layers">
                {Array.from({ length: METER_LAYERS }, (_, k) => <span key={k} />)}
              </span>
            </div>
          </div>
        </div>

        <div className="print-copy">
          <div className="print-beat print-beat-intro">
            <h1 id="print-title" className="print-title">
              {titleLines.map((line, i) => (
                <span key={line} className="ln"><span style={{ "--i": i } as React.CSSProperties}>{line}</span></span>
              ))}
            </h1>
            <p className="print-text">
              <span className="when-live">{t("heroText", locale)}</span>
              <span className="when-still">{t("heroTextStill", locale)}</span>
            </p>
            <p className="print-cue" aria-hidden>{t("scrollCue", locale)}</p>
          </div>
          <div className="print-beat">
            <h2 className="print-heading">{t("beat1Title", locale)}</h2>
            <p className="print-text">{t("beat1Text", locale)}</p>
          </div>
          <div className="print-beat">
            <h2 className="print-heading">{t("beat2Title", locale)}</h2>
            <p className="print-text">{t("beat2Text", locale)}</p>
          </div>
          <div className="print-beat print-beat-final">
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
