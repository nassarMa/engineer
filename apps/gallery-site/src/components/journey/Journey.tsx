"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { artist } from "@/data/artist";
import { paintings } from "@/data/paintings";
import { formatMoney } from "@/lib/money";
import { gsap, prefersReducedMotion, registerGsap, ScrollTrigger, SplitText, useGSAP } from "@/lib/motion";
import { useMounted, useWebGL } from "@/lib/webgl";
import { AddButton } from "@/components/work/AddButton";
import { Dabs } from "@/components/ui/Dabs";
import { Framed } from "@/components/ui/Framed";
import { t } from "@/content/en";
import { stageState } from "./stage-state";

const Stage = dynamic(() => import("./Stage").then((m) => m.Stage), { ssr: false });
const money = { currency: artist.currency, locale: artist.locale };

/**
 * The first wall and the six rooms. The page is ordinary scrolling HTML:
 * a white wall, then six coloured sections whose labels stick while you read
 * them. One fixed 3D view sits between the walls and the labels and hangs
 * each canvas where the scroll says it should be.
 */
export function Journey() {
  const router = useRouter();
  const root = useRef<HTMLElement>(null);
  const pins = useRef<(HTMLDivElement | null)[]>([]);
  const rail = useRef<HTMLElement>(null);
  const tag = useRef<HTMLDivElement>(null);
  const intro = useRef<gsap.core.Tween | null>(null);
  const [active, setActive] = useState(-1);
  const [railRoom, setRailRoom] = useState(-1);
  const [onScreen, setOnScreen] = useState(true);

  const mounted = useMounted();
  const webgl = useWebGL();
  const isStatic = mounted && !webgl;

  // Share the DOM with the render loop.
  useEffect(() => {
    stageState.root = root.current;
    stageState.pins = pins.current;
    stageState.intro = paintings.map(() => ({ v: 0 }));
    const el = root.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setOnScreen(entry.isIntersecting), { rootMargin: "20% 0px" });
    io.observe(el);
    return () => {
      io.disconnect();
      intro.current?.kill();
      stageState.root = null;
      stageState.pins = [];
    };
  }, []);

  const onReady = useCallback(() => {
    if (prefersReducedMotion()) {
      for (const it of stageState.intro) it.v = 1;
      return;
    }
    // The one entrance: each canvas drops onto its hook, one after another.
    intro.current = gsap.to(stageState.intro, { v: 1, duration: 1.5, ease: "power4.out", stagger: 0.09, delay: 0.1 });
  }, []);

  const onHover = useCallback((index: number | null) => {
    const el = tag.current;
    if (!el) return;
    if (index !== null) {
      el.style.setProperty("--tag-bg", paintings[index].fg);
      el.style.setProperty("--tag-fg", paintings[index].wall);
    }
    el.classList.toggle("is-on", index !== null);
  }, []);

  const onOpen = useCallback((slug: string) => router.push(`/works/${slug}`), [router]);

  useGSAP(
    () => {
      registerGsap();
      const doc = document.documentElement;
      const rooms = gsap.utils.toArray<HTMLElement>(".room[data-room]");

      // The nav and the rail take the colours of the room behind them.
      let navRoom = -1;
      const paintNav = () => {
        if (navRoom < 0) {
          doc.style.removeProperty("--nav-fg");
          doc.style.removeProperty("--nav-bg");
        } else {
          doc.style.setProperty("--nav-fg", paintings[navRoom].fg);
          doc.style.setProperty("--nav-bg", paintings[navRoom].wall);
        }
      };
      rooms.forEach((room, i) => {
        ScrollTrigger.create({
          trigger: room,
          start: "top 34px",
          end: "bottom 34px",
          onToggle: (self) => {
            if (self.isActive) navRoom = i;
            else if (navRoom === i) navRoom = -1;
            paintNav();
          },
        });
        ScrollTrigger.create({
          trigger: room,
          start: "top 50%",
          end: "bottom 50%",
          onToggle: (self) => setActive((cur) => (self.isActive ? i : cur === i ? -1 : cur)),
        });
        // The rail sits at the foot of the screen, so it changes colour when a room reaches it.
        ScrollTrigger.create({
          trigger: room,
          start: "top bottom-=26",
          end: "bottom bottom-=26",
          onToggle: (self) => setRailRoom((cur) => (self.isActive ? i : cur === i ? -1 : cur)),
        });
      });
      if (rail.current && rooms.length) {
        ScrollTrigger.create({
          trigger: rooms[0],
          endTrigger: rooms[rooms.length - 1],
          start: "top 60%",
          end: "bottom 60%",
          toggleClass: { targets: rail.current, className: "is-on" },
        });
      }

      // The "View" tag follows the pointer.
      const el = tag.current;
      let onMove: ((e: PointerEvent) => void) | null = null;
      if (el) {
        const x = gsap.quickTo(el, "x", { duration: 0.35, ease: "power3" });
        const y = gsap.quickTo(el, "y", { duration: 0.35, ease: "power3" });
        onMove = (e) => {
          x(e.clientX);
          y(e.clientY);
        };
        window.addEventListener("pointermove", onMove, { passive: true });
      }

      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: reduce)", () => {
        gsap.set("[data-rise]", { autoAlpha: 1 });
      });
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.set("[data-rise]", { autoAlpha: 1 });
        // First wall: the headline rises line by line while the canvases drop in.
        SplitText.create(".hero-copy h1", {
          type: "lines",
          mask: "lines",
          autoSplit: true,
          onSplit: (self) => gsap.from(self.lines, { yPercent: 108, duration: 1.2, stagger: 0.1, ease: "power4.out", delay: 0.15 }),
        });
        gsap.from(".hero-copy [data-fade]", { autoAlpha: 0, y: 14, duration: 0.8, stagger: 0.08, delay: 0.7 });
        // Each room's label arrives as its canvas settles on the wall.
        rooms.forEach((room) => {
          const st = () => ({ trigger: room, start: "top 42%", toggleActions: "play none none reverse" });
          SplitText.create(room.querySelector("h2"), {
            type: "lines",
            mask: "lines",
            autoSplit: true,
            onSplit: (self) => gsap.from(self.lines, { yPercent: 108, duration: 0.95, stagger: 0.08, ease: "power4.out", scrollTrigger: st() }),
          });
          gsap.from(room.querySelectorAll("[data-fade]"), { autoAlpha: 0, y: 14, duration: 0.7, stagger: 0.06, delay: 0.12, scrollTrigger: st() });
        });
      });

      return () => {
        if (onMove) window.removeEventListener("pointermove", onMove);
        doc.style.removeProperty("--nav-fg");
        doc.style.removeProperty("--nav-bg");
      };
    },
    { scope: root },
  );

  return (
    <section ref={root} className={`journey ${isStatic ? "is-static" : ""}`} aria-label={t.room.journeyLabel}>
      <div className="stage" aria-hidden="true">
        {webgl ? <Stage active={onScreen} onReady={onReady} onHover={onHover} onOpen={onOpen} /> : null}
      </div>

      <div className="rooms">
        <div className="room room-hero wrap">
          <div className="hero-copy" data-rise>
            <h1 className="display t-hero">{t.hero.title}</h1>
            <p className="t-lede muted mt-6 max-w-[34ch]" data-fade>
              {t.hero.lede}
            </p>
            <div className="mt-8 flex flex-wrap gap-3" data-fade>
              <Link href="/works" className="btn">
                {t.hero.primary}
              </Link>
              <Link href="/#buying" className="btn btn-quiet">
                {t.hero.secondary}
              </Link>
            </div>
            <p className="hero-hint t-small muted" data-fade>
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path d="M8 2.5v11M3.5 9 8 13.5 12.5 9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              {t.hero.hint}
            </p>
          </div>
        </div>

        {paintings.map((p, i) => (
          <article
            key={p.slug}
            id={p.slug}
            className="room"
            data-room
            data-side={i % 2 === 0 ? "right" : "left"}
            style={{ "--wall": p.wall, "--fg": p.fg } as React.CSSProperties}
          >
            <div
              className="room-pin wrap"
              ref={(el) => {
                pins.current[i] = el;
              }}
            >
              <div className="room-static">
                <Framed painting={p} sizes="90vw" />
              </div>
              <div className="room-copy" data-rise>
                <p className="flex items-center gap-4 t-small" data-fade>
                  <Dabs colors={p.palette} />
                  <span className="muted">{t.room.of(i + 1, paintings.length)}</span>
                </p>
                <h2 className="display t-room mt-5">{p.title}</h2>
                <p className="t-lede mt-5 max-w-[30ch]" data-fade>
                  {p.line}
                </p>
                <p className="mt-6 flex flex-wrap items-baseline gap-x-5 gap-y-1" data-fade>
                  <span className="t-item display tabular">{formatMoney(p.price, money)}</span>
                  <span className="t-small muted tabular">{t.work.dims(p.size.w, p.size.h)}</span>
                  <span className="t-small muted">{p.medium}</span>
                </p>
                <div className="mt-7 flex flex-wrap gap-3" data-fade>
                  <Link href={`/works/${p.slug}`} className="btn">
                    {t.room.open}
                  </Link>
                  <AddButton painting={p} quiet />
                </div>
              </div>
            </div>
          </article>
        ))}
      </div>

      <nav ref={rail} className="rail" aria-label={t.room.railLabel} style={{ color: railRoom >= 0 ? paintings[railRoom].fg : undefined }}>
        {paintings.map((p, i) => (
          <a key={p.slug} href={`#${p.slug}`} aria-label={t.room.goTo(p.title)} aria-current={active === i ? "true" : undefined}>
            <i />
          </a>
        ))}
      </nav>
      <div ref={tag} className="cursor-tag" aria-hidden="true">
        {t.room.view}
      </div>
    </section>
  );
}
