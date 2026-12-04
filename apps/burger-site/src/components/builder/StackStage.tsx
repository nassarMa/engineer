"use client";

import { forwardRef, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from "react";
import { LAYER_IMAGES, type LayerImage } from "@/data/layer-images";
import { t } from "@/content/en";
import type { LayerInstance } from "@/lib/burger-stack";
import { prefersReducedMotion } from "@/lib/motion";

/**
 * The burger as a stack of photographic side-view cut-outs, animated like a
 * physical object: a new layer falls in from above, squashes on landing and
 * the whole stack flexes under it; a removed layer flies off and the layers
 * above drop onto the gap; the lid hovers while you build and lands when you
 * finish. All sizes are in bun widths so the stack scales with its stage.
 *
 * The picture is a pure function of the stack: positions come from each
 * image's measured metadata (layer-images.ts), nothing is stored per piece.
 */

export type StackStageHandle = {
  /** Call right before adding an ingredient that was dropped at this screen point. */
  noteDrop: (clientX: number, clientY: number) => void;
};

type Props = {
  stack: LayerInstance[];
  exploded?: boolean;
  /** build: the lid hovers open; finish: the lid lands and the burger closes. */
  view?: "build" | "finish";
  dropActive?: boolean;
  onRemove?: (optionId: string) => void;
  removable?: (key: string) => boolean;
  className?: string;
};

type Piece = { inst: LayerInstance; img: LayerImage; b: number; z: number; leaving: boolean };

const LID_GAP = 0.22;
const EXPLODE_GAP = 0.13;
const BUN_CM = 11;
const DROP_MS = 520;
const LAND_AT = 0.64; // the drop keyframe touches down at 64%
const LEAVE_MS = 340;
const STAGGER_MS = 170;
const optionIdOf = (key: string) => key.replace(/-\d+$/, "");
const isFilling = (l: LayerInstance) => l.kind !== "bun-bottom" && l.kind !== "bun-top";

/** The whole stack flexes when something lands on it (and twice when the lid comes down). */
function squash(el: HTMLElement | null, strength = 1) {
  if (!el || prefersReducedMotion()) return;
  el.animate(
    [
      { transform: "scale(1, 1)" },
      { transform: `scale(${1 + 0.025 * strength}, ${1 - 0.05 * strength})`, offset: 0.35 },
      { transform: `scale(${1 - 0.008 * strength}, ${1 + 0.015 * strength})`, offset: 0.7 },
      { transform: "scale(1, 1)" },
    ],
    { duration: 360, easing: "ease-out" },
  );
}

export function layerImage(inst: LayerInstance): LayerImage {
  const key = inst.kind.startsWith("bun") ? `${inst.kind}-${inst.variant ?? "brioche"}` : inst.kind;
  return LAYER_IMAGES[key] ?? LAYER_IMAGES[inst.kind.startsWith("bun") ? `${inst.kind}-brioche` : "patty"];
}

/** Bottom offsets (bun widths) for every piece plus the lid's resting line. */
export function layoutPieces(stack: LayerInstance[], opts: { gap?: number; lidOpen: boolean }) {
  let cursor = 0;
  const pieces: Omit<Piece, "leaving">[] = [];
  stack.forEach((inst, i) => {
    const img = layerImage(inst);
    const h = img.w * img.ratio;
    const isLid = inst.kind === "bun-top";
    if (i > 0 && opts.gap && !isLid) cursor += opts.gap;
    let b = cursor - img.sink * h;
    if (isLid) {
      if (opts.gap) cursor += opts.gap;
      b = cursor - img.sink * h + (opts.lidOpen ? LID_GAP : 0);
    }
    pieces.push({ inst, img, b, z: i + 1 });
    cursor += img.rise * h;
  });
  const lid = pieces.find((p) => p.inst.kind === "bun-top");
  const top = lid ? lid.b + lid.img.w * lid.img.ratio : cursor;
  const closedTop = lid ? top - (opts.lidOpen ? LID_GAP : 0) : cursor;
  return { pieces, top, closedTop };
}

export const StackStage = forwardRef<StackStageHandle, Props>(function StackStage(
  { stack, exploded = false, view = "finish", dropActive = false, onRemove, removable, className = "" },
  ref,
) {
  const host = useRef<HTMLDivElement>(null);
  const stackEl = useRef<HTMLDivElement>(null);
  const drop = useRef<{ x: number; y: number; at: number } | null>(null);
  useImperativeHandle(ref, () => ({
    noteDrop: (x, y) => {
      drop.current = { x, y, at: performance.now() };
    },
  }));

  // Size: the bun width in px, from the stage box and the stack height.
  const [box, setBox] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const el = host.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => {
      const r = e.contentRect;
      setBox((b) => (b.w === r.width && b.h === r.height ? b : { w: r.width, h: r.height }));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Leaving pieces stay mounted for their exit; arriving pieces get a stagger index.
  const [prevStack, setPrevStack] = useState(stack);
  const [leaving, setLeaving] = useState<{ inst: LayerInstance; b: number; z: number }[]>([]);
  // The first stack drops in staggered too, after a beat.
  const [arrivals, setArrivals] = useState(() => new Map(stack.filter(isFilling).map((l, i) => [l.key, i + 1.5])));
  const lidOpen = view === "build";
  const layout = useMemo(() => layoutPieces(stack, { gap: exploded ? EXPLODE_GAP : 0, lidOpen }), [stack, exploded, lidOpen]);
  if (prevStack !== stack) {
    setPrevStack(stack);
    const next = new Set(stack.map((l) => l.key));
    const prevKeys = new Set(prevStack.map((l) => l.key));
    const before = layoutPieces(prevStack, { gap: exploded ? EXPLODE_GAP : 0, lidOpen });
    const removed = before.pieces.filter((p) => !next.has(p.inst.key)).map((p) => ({ inst: p.inst, b: p.b, z: p.z }));
    setLeaving((cur) => [...cur.filter((l) => !next.has(l.inst.key)), ...removed.filter((r) => !cur.some((c) => c.inst.key === r.inst.key))]);
    const a = new Map(arrivals);
    let n = 0;
    for (const l of stack) if (!prevKeys.has(l.key)) a.set(l.key, n++);
    setArrivals(a);
  }
  useEffect(() => {
    if (!leaving.length) return;
    const keys = leaving.map((l) => l.inst.key);
    const id = window.setTimeout(() => setLeaving((cur) => cur.filter((l) => !keys.includes(l.inst.key))), LEAVE_MS + 20);
    return () => window.clearTimeout(id);
  }, [leaving]);

  useEffect(() => {
    const ids = [...arrivals.values()].map((i) => window.setTimeout(() => squash(stackEl.current, 1), i * STAGGER_MS + DROP_MS * LAND_AT));
    return () => ids.forEach(clearTimeout);
  }, [arrivals]);
  const wasOpen = useRef(lidOpen);
  useEffect(() => {
    if (wasOpen.current && !lidOpen) {
      const a = window.setTimeout(() => squash(stackEl.current, 1.6), 300);
      const b = window.setTimeout(() => squash(stackEl.current, 0.7), 760);
      wasOpen.current = lidOpen;
      return () => {
        clearTimeout(a);
        clearTimeout(b);
      };
    }
    wasOpen.current = lidOpen;
  }, [lidOpen]);

  const H = layout.top + 0.3; // stage height in bun widths, with headroom for the hovering lid
  const W = box.w && box.h ? Math.min(box.w * 0.66, (box.h * 0.86) / H, 520) : 0;
  const floor = box.h ? Math.max(28, box.h * 0.07) : 0;
  const cm = layout.closedTop * BUN_CM;
  const pieces: Piece[] = useMemo(() => {
    const live = layout.pieces.map((p) => ({ ...p, leaving: false }));
    const gone = leaving.map((l) => ({ inst: l.inst, img: layerImage(l.inst), b: l.b, z: l.z, leaving: true }));
    return [...live, ...gone];
  }, [layout, leaving]);

  return (
    <div ref={host} className={`stack-stage ${dropActive ? "is-drop" : ""} ${lidOpen ? "" : "is-crowned"} ${className}`} style={{ "--W": `${W}px`, "--floor": `${floor}px` } as React.CSSProperties}>
      <div className="stack-disc" aria-hidden="true" />
      <div className="stack-floor" aria-hidden="true" />
      <div className="stack-ruler" aria-hidden="true" style={{ height: `${layout.closedTop * W}px`, opacity: W ? 1 : 0 }}>
        <span>{cm.toFixed(1)} cm</span>
      </div>
      <div ref={stackEl} className="stack-pieces" style={{ opacity: W ? 1 : 0 }}>
        {pieces.map((p) => (
          <PieceView
            key={p.inst.key}
            piece={p}
            arrival={arrivals.get(p.inst.key)}
            canRemove={!!onRemove && !p.leaving && (removable ? removable(p.inst.key) : !p.inst.kind.startsWith("bun"))}
            onRemove={() => onRemove?.(optionIdOf(p.inst.key))}
            takeDrop={() => {
              const d = drop.current;
              if (!d || performance.now() - d.at > 1500) return null;
              drop.current = null;
              return d;
            }}
          />
        ))}
      </div>
    </div>
  );
});

function PieceView({
  piece,
  arrival,
  canRemove,
  onRemove,
  takeDrop,
}: {
  piece: Piece;
  arrival: number | undefined;
  canRemove: boolean;
  onRemove: () => void;
  takeDrop: () => { x: number; y: number } | null;
}) {
  const el = useRef<HTMLElement>(null);
  const { inst, img, b, z, leaving } = piece;
  const isLid = inst.kind === "bun-top";
  const isBase = inst.kind === "bun-bottom";
  const seed = inst.seed * 7 + inst.key.length;
  // Where a dragged-in piece falls from: the pointer, measured against the piece's resting place.
  useLayoutEffect(() => {
    const node = el.current;
    if (!node || isLid || isBase) return;
    const d = takeDrop();
    if (!d) return;
    const r = node.getBoundingClientRect();
    const dy = Math.min(d.y - r.bottom, -r.height * 1.2);
    const dx = d.x - (r.left + r.width / 2);
    node.style.setProperty("--from", `${dy}px`);
    node.style.setProperty("--fx", `${dx}px`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const style = {
    "--w": img.w,
    "--b": b.toFixed(4),
    "--z": z,
    "--tilt": `${((37 * seed) % 9) - 4}deg`,
    "--x": ((((53 * seed) % 5) - 2) * 0.008).toFixed(3),
    "--d": `${(arrival ?? 0) * STAGGER_MS}ms`,
  } as React.CSSProperties;
  const cls = `stack-piece ${isLid ? "is-lid" : ""} ${isBase ? "is-base" : ""} ${leaving ? "is-leaving" : ""}`;
  // Plain <img>: transparent cut-outs sized by CSS variables, already WebP at their display size.
  // eslint-disable-next-line @next/next/no-img-element
  const image = <img src={img.src} alt="" draggable={false} width={1000} height={Math.round(1000 * img.ratio)} decoding="async" />;
  const name = inst.kind.replace(/-/g, " ");
  if (canRemove) {
    return (
      <button ref={el as React.RefObject<HTMLButtonElement>} type="button" className={cls} style={style} onClick={onRemove} aria-label={t.builder.removeLayer(name)} data-layer={inst.key}>
        {image}
      </button>
    );
  }
  return (
    <div ref={el as React.RefObject<HTMLDivElement>} className={cls} style={style} data-layer={inst.key} aria-hidden="true">
      {image}
    </div>
  );
}
