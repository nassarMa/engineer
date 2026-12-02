"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { LAYERS, layoutStack, type LayerInstance, type PlacedLayer } from "@/lib/burger-stack";
import { gsap, prefersReducedMotion, registerGsap, useGSAP } from "@/lib/motion";

type Props = {
  stack: LayerInstance[];
  exploded?: boolean;
  className?: string;
  /** Called with the rendered scale so the parent can size things to match. */
  onLayout?: (scale: number) => void;
};

type Displayed = LayerInstance & { leaving: boolean };

/**
 * Photographic burger renderer. Each layer is an absolutely positioned image;
 * positions come from layoutStack, so the picture is a pure function of the
 * configuration. Layers tween between positions, drop in when added and lift
 * out when removed. Transform and opacity only.
 */
export function BurgerStage({ stack, exploded = false, className = "", onLayout }: Props) {
  const stageRef = useRef<HTMLDivElement>(null);
  const nodes = useRef(new Map<string, HTMLImageElement>());
  const lastPos = useRef(new Map<string, PlacedLayer>());
  const [size, setSize] = useState({ w: 0, h: 0, padTop: 0, padLeft: 0 });
  const firstRun = useRef(true);

  // Layers that left the stack but are still animating out. Derived during
  // render from the previous stack (React's "adjust state on prop change").
  const [prevStack, setPrevStack] = useState(stack);
  const [leaving, setLeaving] = useState<Displayed[]>([]);
  if (prevStack !== stack) {
    setPrevStack(stack);
    const nextKeys = new Set(stack.map((l) => l.key));
    const removed = prevStack.filter((l) => !nextKeys.has(l.key)).map((l) => ({ ...l, leaving: true }));
    setLeaving((cur) => [...cur.filter((l) => !nextKeys.has(l.key)), ...removed.filter((r) => !cur.some((c) => c.key === r.key))]);
  }
  const displayed = useMemo<Displayed[]>(() => {
    const byKey = new Map(stack.map((l, i) => [l.key, i]));
    return [...stack.map((l) => ({ ...l, leaving: false })), ...leaving].sort((a, b) => (byKey.get(a.key) ?? a.order) - (byKey.get(b.key) ?? b.order));
  }, [stack, leaving]);

  // Measure the stage.
  useLayoutEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      // Content box for sizing; absolute children start at the padding edge, so keep the padding too.
      const cs = getComputedStyle(el);
      const padTop = parseFloat(cs.paddingTop) || 0;
      const padLeft = parseFloat(cs.paddingLeft) || 0;
      setSize((s) => (s.w === width && s.h === height && s.padTop === padTop && s.padLeft === padLeft ? s : { w: width, h: height, padTop, padLeft }));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Preload every layer once so additions never pop in late.
  useEffect(() => {
    for (const a of Object.values(LAYERS)) {
      const img = new Image();
      img.src = a.src;
    }
  }, []);

  const layout = useMemo(() => {
    if (!size.w || !size.h) return null;
    const bunWidth = Math.min(size.w * 0.7, 760, size.h * 1.05);
    const baseY = size.h - Math.max(16, size.h * 0.06);
    const l = layoutStack(stack, { stageWidth: size.w, baseY, bunWidth, gap: exploded ? 46 : 0, maxHeight: size.h * 0.9 });
    const { padTop, padLeft } = size;
    return padTop || padLeft ? { ...l, top: l.top + padTop, layers: l.layers.map((p) => ({ ...p, x: p.x + padLeft, y: p.y + padTop })) } : l;
  }, [stack, size, exploded]);

  useEffect(() => {
    if (layout && onLayout) onLayout(layout.scale);
  }, [layout, onLayout]);

  useGSAP(
    () => {
      if (!layout) return;
      registerGsap();
      const reduced = prefersReducedMotion();
      const target = new Map(layout.layers.map((p) => [p.key, p]));
      const instant = firstRun.current || reduced;
      firstRun.current = false;

      displayed.forEach((d, i) => {
        const el = nodes.current.get(d.key);
        if (!el) return;
        const p = target.get(d.key);
        if (d.leaving) {
          const last = lastPos.current.get(d.key);
          const exit = () => setLeaving((prev) => prev.filter((x) => x.key !== d.key));
          if (!last || instant) {
            exit();
            return;
          }
          gsap.to(el, { y: last.y - 110, autoAlpha: 0, scale: 1.03, duration: 0.38, ease: "power2.in", overwrite: true, onComplete: exit });
          return;
        }
        if (!p) return;
        const known = lastPos.current.get(d.key);
        lastPos.current.set(d.key, p);
        el.style.zIndex = String(p.z + 1);
        if (instant) {
          gsap.set(el, { x: p.x, y: p.y, width: p.w, height: p.h, autoAlpha: 1, scale: 1 });
          return;
        }
        if (!known) {
          // New ingredient: drop in from above and settle.
          gsap.fromTo(
            el,
            { x: p.x, y: p.y - 160, width: p.w, height: p.h, autoAlpha: 0, scale: 1.06 },
            { y: p.y, autoAlpha: 1, scale: 1, duration: 0.75, ease: "back.out(1.3)", overwrite: true, delay: 0.05 },
          );
          return;
        }
        gsap.to(el, {
          x: p.x,
          y: p.y,
          width: p.w,
          height: p.h,
          autoAlpha: 1,
          scale: 1,
          duration: 0.62,
          ease: "expo.out",
          overwrite: true,
          delay: Math.min(i * 0.018, 0.16),
        });
      });

      // Soft contact shadow follows the base and widens with the stack.
      const shadow = stageRef.current?.querySelector<HTMLElement>("[data-shadow]");
      const bottom = layout.layers[0];
      if (shadow && bottom) {
        gsap.to(shadow, {
          x: bottom.x + bottom.w / 2 - shadow.offsetWidth / 2,
          y: bottom.y + bottom.h - shadow.offsetHeight / 2 - 6,
          scaleX: (bottom.w * 1.1) / shadow.offsetWidth,
          opacity: exploded ? 0.35 : 0.6,
          duration: instant ? 0 : 0.6,
          ease: "expo.out",
        });
      }
    },
    { scope: stageRef, dependencies: [layout, displayed] },
  );

  return (
    <div ref={stageRef} className={`relative isolate select-none overflow-visible ${className}`} aria-live="polite" aria-atomic="true">
      <div
        data-shadow
        aria-hidden="true"
        className="pointer-events-none absolute start-0 top-0 h-16 w-[400px] rounded-[50%] opacity-0"
        style={{ background: "radial-gradient(ellipse at center, rgba(0,0,0,0.75) 0%, rgba(0,0,0,0) 70%)", willChange: "transform" }}
      />
      {displayed.map((d) => {
        const a = LAYERS[d.layer];
        return (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={d.key}
            ref={(el) => {
              if (el) nodes.current.set(d.key, el);
              else nodes.current.delete(d.key);
            }}
            src={a.src}
            alt=""
            draggable={false}
            className="pointer-events-none absolute start-0 top-0 max-w-none opacity-0"
            style={{ width: a.width, height: a.height, willChange: "transform, opacity" }}
          />
        );
      })}
      <p className="sr-only">{stack.map((l) => l.layer.replace(/-/g, " ")).join(", ")}</p>
    </div>
  );
}
