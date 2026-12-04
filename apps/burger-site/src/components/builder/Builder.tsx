"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { useCallback, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { builderProduct, builderStackSpec, builderThumb } from "@/data/builder";
import { t } from "@/content/en";
import { FINISH_STEP, composeStack } from "@/lib/burger-stack";
import { QUANTITY_MAX, QUANTITY_MIN, defaultSelection, describeSelection, unitPrice, validateSelection } from "@/lib/pricing";
import type { OptionChoice, OptionGroup, SelectedOption } from "@/lib/types";
import { useCart } from "@/store/cart-store";
import type { BurgerSceneHandle } from "./three/BurgerScene";
import { StackStage, type StackStageHandle } from "./StackStage";
import { Price, delta } from "../ui/Price";
import { IconArrowLeft, IconArrowRight, IconCheck, IconMinus, IconPlus } from "../ui/Icons";

const BurgerScene = dynamic(() => import("./three/BurgerScene").then((m) => m.BurgerScene), {
  ssr: false,
  loading: () => <div className="h-full w-full animate-pulse rounded-[var(--radius-panel)] bg-char-800/40" aria-hidden="true" />,
});

const product = builderProduct;
const spec = builderStackSpec;
const FINISH = FINISH_STEP(spec);

let webglSupport: boolean | null = null;
const subscribeNoop = () => () => {};
function detectWebgl(): boolean | null {
  if (webglSupport !== null) return webglSupport;
  try {
    const c = document.createElement("canvas");
    webglSupport = !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    webglSupport = false;
  }
  return webglSupport;
}

type Drag = { optionId: string; x: number; y: number; over: boolean };

/**
 * engine "layers" (default): photographic side-view cut-outs in the DOM, the
 * production builder. engine "3d": the Three.js scene, kept at /build/3d for
 * comparison while the two are evaluated.
 */
export function Builder({ engine = "layers" }: { engine?: "layers" | "3d" }) {
  const [options, setOptions] = useState<SelectedOption[]>(() => defaultSelection(product));
  const [step, setStep] = useState(0);
  const [visited, setVisited] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [exploded, setExploded] = useState(false);
  const [justAdded, setJustAdded] = useState(false);
  const [drag, setDrag] = useState<Drag | null>(null);
  const webgl = useSyncExternalStore(subscribeNoop, detectWebgl, () => null);
  const sceneRef = useRef<BurgerSceneHandle | StackStageHandle>(null);
  const layers = engine === "layers";
  const stageRef = useRef<HTMLDivElement>(null);
  const add = useCart((s) => s.add);
  const showToast = useCart((s) => s.showToast);
  const setCartOpen = useCart((s) => s.setOpen);

  const stack = useMemo(() => composeStack(product, options, spec, step), [options, step]);
  const valid = validateSelection(product, options).length === 0;
  const unit = valid ? unitPrice(product, options) : product.basePrice;
  const total = unit * quantity;
  const summary = describeSelection(product, options);
  const isDefault = summary.length === 0;
  const atFinish = step >= FINISH;
  const current = spec.steps[step];

  const qtyOf = useCallback((optionId: string) => options.find((o) => o.optionId === optionId)?.quantity ?? 0, [options]);
  const bunGroup = product.optionGroups.find((g) => g.id === "bun")!;
  const groupsIn = (ids: string[]) => product.optionGroups.filter((g) => ids.includes(g.id) && g.type === "count");
  const findCount = (optionId: string) => {
    for (const g of product.optionGroups) {
      if (g.type !== "count") continue;
      const o = g.options.find((x) => x.id === optionId);
      if (o) return { group: g, option: o };
    }
    return null;
  };
  const bounds = (group: OptionGroup, option: OptionChoice) => ({ min: option.min ?? group.min ?? 0, max: option.max ?? group.max ?? 1 });

  const setCount = (group: OptionGroup, option: OptionChoice, next: number) => {
    const { min, max } = bounds(group, option);
    const q = Math.min(max, Math.max(min, next));
    setOptions((prev) => prev.map((o) => (o.groupId === group.id && o.optionId === option.id ? { ...o, quantity: q } : o)));
  };
  const chooseSingle = (group: OptionGroup, optionId: string) => {
    setOptions((prev) => [...prev.filter((o) => o.groupId !== group.id), { groupId: group.id, optionId }]);
  };
  const addOne = (optionId: string, at?: { x: number; y: number }) => {
    if (bunGroup.options.some((o) => o.id === optionId)) {
      chooseSingle(bunGroup, optionId);
      return true;
    }
    const c = findCount(optionId);
    if (!c) return false;
    const q = qtyOf(optionId);
    const { max } = bounds(c.group, c.option);
    if (q >= max) {
      showToast(t.builder.atMax(c.option.name, max));
      return false;
    }
    if (at) sceneRef.current?.noteDrop(at.x, at.y);
    setCount(c.group, c.option, q + 1);
    return true;
  };
  const removeOne = (optionId: string) => {
    const c = findCount(optionId);
    if (!c) return;
    setCount(c.group, c.option, qtyOf(optionId) - 1);
  };
  const goTo = (n: number) => {
    const next = Math.max(0, Math.min(FINISH, n));
    setStep(next);
    setVisited((v) => Math.max(v, next));
    if (next < FINISH) setExploded(false);
    document.getElementById("builder-tray")?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  };
  const reset = () => {
    setOptions(defaultSelection(product));
    setQuantity(1);
    setExploded(false);
    goTo(0);
  };
  const onAdd = () => {
    const result = add(product, options, quantity);
    if (!result.ok) return;
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1600);
    showToast(t.builder.added, { label: t.cart.title, run: () => setCartOpen(true) });
  };

  /* Drag from a tile onto the stage. Pointer events so it works on touch. */
  const startDrag = (optionId: string, e: React.PointerEvent) => {
    const start = { x: e.clientX, y: e.clientY };
    const el = e.currentTarget as HTMLElement;
    let moved = false;
    const over = (x: number, y: number) => {
      const r = stageRef.current?.getBoundingClientRect();
      return !!r && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
    };
    const move = (ev: PointerEvent) => {
      if (!moved && Math.hypot(ev.clientX - start.x, ev.clientY - start.y) < 7) return;
      if (!moved) {
        moved = true;
        el.setPointerCapture?.(ev.pointerId);
        document.body.style.cursor = "grabbing";
      }
      ev.preventDefault();
      setDrag({ optionId, x: ev.clientX, y: ev.clientY, over: over(ev.clientX, ev.clientY) });
    };
    const up = (ev: PointerEvent) => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      document.body.style.cursor = "";
      setDrag(null);
      if (moved) {
        window.addEventListener("click", (c) => c.stopPropagation(), { capture: true, once: true });
        if (over(ev.clientX, ev.clientY)) addOne(optionId, { x: ev.clientX, y: ev.clientY });
      }
    };
    window.addEventListener("pointermove", move, { passive: false });
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  };

  const removable = useCallback(
    (key: string) => {
      const optionId = key.replace(/-\d+$/, "");
      const c = findCount(optionId);
      if (!c) return false;
      return qtyOf(optionId) > bounds(c.group, c.option).min;
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [options],
  );

  const stepGroups = atFinish ? [] : groupsIn(current.groupIds);
  const introKey = atFinish ? "finish" : current.id;

  return (
    <div className="flex min-h-[100dvh] flex-col pt-[var(--nav-h)]">
      <div className="container-x hidden items-end justify-between gap-4 pb-2 pt-8 lg:flex">
        <div>
          <h1 className="display text-h2 text-cream-50">{t.builder.title}</h1>
          <p className="mt-1 max-w-[52ch] text-base text-muted">{layers ? t.builder.intro3d : t.builder.intro3dScene}</p>
        </div>
        <div className="flex items-center gap-2">
          {atFinish ? (
            <button type="button" className="btn btn-ghost" onClick={() => setExploded((v) => !v)} aria-pressed={exploded}>
              {exploded ? t.builder.assembled : t.builder.exploded}
            </button>
          ) : null}
          <button type="button" className="btn btn-ghost" onClick={reset} disabled={isDefault && quantity === 1 && step === 0}>
            {t.builder.reset}
          </button>
        </div>
      </div>

      <div className="container-x grid flex-1 gap-6 lg:grid-cols-[minmax(0,1fr)_440px] lg:gap-10">
        {/* Stage */}
        <div className="pointer-events-none fixed inset-x-0 top-[var(--nav-h)] z-10 h-[46dvh] min-h-[320px] bg-char-900 lg:pointer-events-auto lg:static lg:h-auto lg:min-h-0 lg:bg-transparent">
          <style>{`@media (max-width: 1023px) { html { scroll-padding-top: calc(var(--nav-h) + 46dvh + 8px); } }`}</style>
          <div ref={stageRef} className="pointer-events-auto relative h-full lg:h-[min(74vh,800px)]">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-[8%] top-[6%] bottom-[4%] rounded-full blur-3xl transition-opacity duration-300"
              style={{ background: "radial-gradient(ellipse at 50% 60%, rgba(242,84,27,0.26) 0%, rgba(242,84,27,0.06) 45%, rgba(0,0,0,0) 72%)", opacity: drag?.over ? 1 : 0.75 }}
            />
            <h1 className="display pointer-events-none absolute start-4 top-2 z-10 text-[26px] leading-none text-cream-50 lg:hidden">{t.builder.title}</h1>
            {layers ? (
              <StackStage
                ref={sceneRef}
                stack={stack}
                exploded={exploded}
                view={atFinish ? "finish" : "build"}
                dropActive={!!drag?.over}
                onRemove={removeOne}
                removable={removable}
                className="h-full w-full"
              />
            ) : webgl === false ? (
              <Fallback summary={summary} />
            ) : (
              <BurgerScene
                ref={sceneRef as React.RefObject<BurgerSceneHandle>}
                stack={stack}
                exploded={exploded}
                view={atFinish ? "finish" : "build"}
                dropActive={!!drag?.over}
                onRemove={removeOne}
                removable={removable}
                className="h-full w-full"
              />
            )}
            <p
              className={`pointer-events-none absolute inset-x-0 bottom-14 text-center text-sm font-medium text-cream-50 transition-opacity duration-200 lg:bottom-4 ${drag ? "opacity-100" : "opacity-0"}`}
              aria-hidden={!drag}
            >
              {drag?.over ? t.builder.dropHere : t.builder.dragHint}
            </p>
            <p className={`pointer-events-none absolute inset-x-0 bottom-4 hidden text-center text-xs text-faint transition-opacity lg:block ${drag ? "opacity-0" : "opacity-100"}`}>{layers ? t.builder.gestureHint : t.builder.gestureHint3d}</p>
            <p className="sr-only" aria-live="polite" data-testid="stack-list">
              {stack.map((l) => l.kind.replace(/-/g, " ")).join(", ")}
            </p>
            <div className="pointer-events-auto absolute inset-x-4 bottom-2 flex items-center justify-between gap-2 lg:hidden">
              {atFinish ? (
                <button type="button" className="btn btn-ghost min-h-10 px-4 text-sm" onClick={() => setExploded((v) => !v)} aria-pressed={exploded}>
                  {exploded ? t.builder.assembled : t.builder.exploded}
                </button>
              ) : (
                <span />
              )}
              <button type="button" className="btn btn-ghost min-h-10 px-4 text-sm" onClick={reset} disabled={isDefault && quantity === 1 && step === 0}>
                {t.builder.reset}
              </button>
            </div>
          </div>
        </div>
        <div className="h-[46dvh] min-h-[320px] lg:hidden" aria-hidden="true" />

        {/* Tray */}
        <aside id="builder-tray" aria-label={t.builder.controlsLabel} className="flex flex-col gap-5 pb-36 pt-2 lg:pb-8 lg:pt-0">
          {/* Stepper */}
          <nav aria-label={t.builder.stepOf(step + 1, FINISH + 1)}>
            <ol className="flex items-center gap-1.5">
              {[...spec.steps.map((s) => s.name), t.builder.finish].map((name, i) => {
                const done = i < step;
                const active = i === step;
                const reachable = i <= visited;
                return (
                  <li key={name} className="flex min-w-0 flex-1 flex-col gap-1.5">
                    <button
                      type="button"
                      onClick={() => reachable && goTo(i)}
                      disabled={!reachable}
                      aria-current={active ? "step" : undefined}
                      className="flex flex-col gap-1.5 text-start disabled:cursor-default"
                    >
                      <span className={`block h-1.5 w-full rounded-full transition-colors ${active ? "bg-ember-500" : done ? "bg-cream-50/70" : reachable ? "bg-char-600" : "bg-char-700"}`} />
                      <span className={`truncate text-[11px] ${active ? "text-cream-50" : "text-faint"}`}>{name}</span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </nav>

          <div>
            <p className="text-xs text-faint">{t.builder.stepOf(step + 1, FINISH + 1)}</p>
            <h2 className="display mt-1 text-[32px] leading-none text-cream-50">{atFinish ? t.builder.finished : current.name}</h2>
            <p className="mt-2 text-sm text-muted">{t.builder.stepIntro[introKey]}</p>
          </div>

          {/* Step content */}
          {step === 0 ? (
            <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label={bunGroup.name}>
              {bunGroup.options.map((o) => {
                const checked = options.some((s) => s.groupId === bunGroup.id && s.optionId === o.id);
                return (
                  <button
                    key={o.id}
                    type="button"
                    role="radio"
                    aria-checked={checked}
                    className="chip !flex-col !items-stretch !gap-1.5 !px-2 !py-2 text-center"
                    onClick={() => chooseSingle(bunGroup, o.id)}
                    onPointerDown={(e) => e.button === 0 && startDrag(o.id, e)}
                  >
                    <Thumb src={builderThumb(o.id)} size="h-20 w-full" />
                    <span className="text-[13px] leading-tight">{o.name}</span>
                    <span className="tabular text-[11px] text-faint">{o.priceDelta ? delta(o.priceDelta) : t.builder.included}</span>
                  </button>
                );
              })}
            </div>
          ) : null}

          {stepGroups.length ? (
            <>
              <p className="text-xs text-faint">{t.builder.trayHint}</p>
              <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-2">
                {stepGroups.map((group) => {
                  const option = group.options[0];
                  const q = qtyOf(option.id);
                  const { min, max } = bounds(group, option);
                  const included = option.included ?? 0;
                  const toggle = max === 1;
                  const locked = min > 0 && max === 1;
                  const stateLabel = option.countNames?.[q] ?? (q === 0 ? t.builder.off : q <= included ? t.builder.included : `+${q - included} ${t.builder.extra}`);
                  const priceLabel = option.priceDelta ? `${delta(option.priceDelta)}${toggle ? "" : ` ${t.builder.each}`}` : "";
                  return (
                    <li key={group.id} className={`chip relative !flex-col !items-stretch !gap-1 !px-2 !pb-2 !pt-2 ${q > 0 ? "" : "!border-transparent"}`}>
                      <button
                        type="button"
                        className="flex flex-col items-stretch gap-1 text-start"
                        onClick={() => (locked ? undefined : toggle ? setCount(group, option, q > 0 ? 0 : 1) : q >= max ? setCount(group, option, min) : setCount(group, option, q + 1))}
                        onPointerDown={(e) => e.button === 0 && startDrag(option.id, e)}
                        aria-label={`${option.name}: ${stateLabel}`}
                        data-tile={option.id}
                      >
                        <Thumb src={builderThumb(option.id)} size="h-24 w-full" />
                        <span className="text-[13px] font-medium leading-tight">{option.name}</span>
                        <span className="tabular text-[11px] text-faint">{priceLabel || t.builder.included}</span>
                      </button>
                      {q > 0 ? (
                        <span className="absolute end-2 top-2 flex h-6 min-w-6 items-center justify-center gap-1 rounded-full bg-ember-500 px-1.5 text-[11px] font-semibold text-white" aria-hidden="true">
                          {toggle ? <IconCheck width={12} height={12} strokeWidth={3} /> : q}
                        </span>
                      ) : null}
                      {locked ? (
                        <span className="mt-1 flex h-9 items-center justify-center rounded-full bg-char-800 text-[12px] text-faint">{t.builder.locked}</span>
                      ) : toggle ? (
                        <button
                          type="button"
                          role="switch"
                          aria-checked={q > 0}
                          aria-label={option.name}
                          onClick={() => setCount(group, option, q > 0 ? 0 : 1)}
                          className={`mt-1 flex h-9 items-center justify-center gap-1.5 rounded-full text-[12px] font-medium transition-colors ${q > 0 ? "bg-char-700 text-cream-50" : "bg-ember-500 text-white"}`}
                        >
                          {q > 0 ? (
                            t.builder.onBurger
                          ) : (
                            <>
                              <IconPlus width={14} height={14} /> {t.builder.addIt}
                            </>
                          )}
                        </button>
                      ) : (
                        <span className="mt-1 flex items-center justify-between rounded-full border border-hairline" role="group" aria-label={t.builder.countLabel(option.name, q)}>
                          <button type="button" className="flex h-9 w-10 items-center justify-center rounded-full disabled:opacity-30" onClick={() => setCount(group, option, q - 1)} disabled={q <= min} aria-label={t.product.decrease}>
                            <IconMinus width={14} height={14} />
                          </button>
                          <span className="tabular text-sm">{q}</span>
                          <button type="button" className="flex h-9 w-10 items-center justify-center rounded-full disabled:opacity-30" onClick={() => setCount(group, option, q + 1)} disabled={q >= max} aria-label={t.product.increase}>
                            <IconPlus width={14} height={14} />
                          </button>
                        </span>
                      )}
                    </li>
                  );
                })}
              </ul>
            </>
          ) : null}

          {atFinish ? (
            <div className="rounded-[var(--radius-card)] border border-hairline bg-raised p-4">
              <p className="text-sm text-muted">{summary.length ? summary.join(", ") : product.tagline}</p>
              <dl className="mt-3 flex items-baseline justify-between">
                <dt className="text-sm text-faint">{t.builder.total}</dt>
                <dd className="display text-[32px] leading-none text-cream-50">
                  <Price amount={unit} />
                </dd>
              </dl>
            </div>
          ) : null}

          {/* Desktop navigation */}
          <div className="hidden flex-col gap-3 border-t border-hairline pt-5 lg:flex">
            {atFinish ? <AddBar quantity={quantity} setQuantity={setQuantity} total={total} unit={unit} onAdd={onAdd} justAdded={justAdded} /> : null}
            <div className="flex items-center justify-between gap-3">
              <button type="button" className="btn btn-ghost" onClick={() => goTo(step - 1)} disabled={step === 0}>
                <IconArrowLeft width={18} height={18} />
                {t.builder.back}
              </button>
              {!atFinish ? (
                <button type="button" className="btn btn-primary" onClick={() => goTo(step + 1)} data-testid="builder-next">
                  {step === FINISH - 1 ? t.builder.finish : t.builder.next}
                  <IconArrowRight width={18} height={18} />
                </button>
              ) : (
                <span className="tabular text-sm text-faint">
                  <Price amount={unit} /> {t.builder.each}
                </span>
              )}
              <span className="sr-only" data-testid="builder-price">
                <Price amount={unit} />
              </span>
            </div>
          </div>
        </aside>
      </div>

      {/* Mobile bar */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-hairline bg-char-900/90 px-4 pb-[calc(env(safe-area-inset-bottom)+12px)] pt-3 backdrop-blur-md lg:hidden">
        {atFinish ? (
          <div className="flex items-center gap-2">
            <button type="button" className="icon-btn shrink-0" onClick={() => goTo(step - 1)} aria-label={t.builder.back}>
              <IconArrowLeft />
            </button>
            <div className="min-w-0 flex-1">
              <AddBar quantity={quantity} setQuantity={setQuantity} total={total} unit={unit} onAdd={onAdd} justAdded={justAdded} compact />
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-3">
            <button type="button" className="btn btn-ghost min-h-11 px-4" onClick={() => goTo(step - 1)} disabled={step === 0} aria-label={t.builder.back}>
              <IconArrowLeft width={18} height={18} />
            </button>
            <span className="tabular min-w-0 flex-1 truncate text-sm text-muted">
              <Price amount={unit} className="text-cream-50" />
            </span>
            <button type="button" className="btn btn-primary min-h-11" onClick={() => goTo(step + 1)} data-testid="builder-next">
              {step === FINISH - 1 ? t.builder.finish : t.builder.next}
              <IconArrowRight width={18} height={18} />
            </button>
          </div>
        )}
      </div>

      {/* Drag ghost */}
      {drag ? (
        <div
          className="pointer-events-none fixed z-[80] h-24 w-24 -translate-x-1/2 -translate-y-1/2 rounded-2xl bg-char-800/80 p-1 shadow-[0_18px_50px_rgba(0,0,0,0.55)] ring-2 ring-ember-500/80 backdrop-blur"
          style={{ left: drag.x, top: drag.y, transform: `translate(-50%, -50%) scale(${drag.over ? 1.08 : 1})`, transition: "transform 150ms var(--ease-out)" }}
          aria-hidden="true"
        >
          <Thumb src={builderThumb(drag.optionId)} size="h-full w-full" />
        </div>
      ) : null}
    </div>
  );
}

function Thumb({ src, size }: { src: string | null; size: string }) {
  return (
    <span className={`relative block overflow-hidden rounded-xl ${size}`} aria-hidden="true">
      {src ? <Image src={src} alt="" fill sizes="200px" className="object-contain" draggable={false} /> : null}
    </span>
  );
}

function Fallback({ summary }: { summary: string[] }) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
      <div className="relative h-48 w-64">
        <Image src={product.image.src} alt={product.image.alt} fill sizes="256px" className="rounded-2xl object-cover" />
      </div>
      <p className="text-sm text-muted">{t.builder.noWebgl}</p>
      <p className="text-sm text-cream-50">{summary.join(", ") || product.tagline}</p>
    </div>
  );
}

function AddBar({
  quantity,
  setQuantity,
  total,
  unit,
  onAdd,
  justAdded,
  compact = false,
}: {
  quantity: number;
  setQuantity: (f: (q: number) => number) => void;
  total: number;
  unit: number;
  onAdd: () => void;
  justAdded: boolean;
  compact?: boolean;
}) {
  return (
    <div className="flex items-center gap-3">
      <div className="flex items-center rounded-full border border-hairline" role="group" aria-label={t.product.quantity}>
        <button type="button" className={`flex ${compact ? "h-11 w-11" : "h-12 w-12"} items-center justify-center rounded-full disabled:opacity-30`} onClick={() => setQuantity((q) => Math.max(QUANTITY_MIN, q - 1))} disabled={quantity <= QUANTITY_MIN} aria-label={t.product.decrease}>
          <IconMinus />
        </button>
        <span className="tabular w-7 text-center">{quantity}</span>
        <button type="button" className={`flex ${compact ? "h-11 w-11" : "h-12 w-12"} items-center justify-center rounded-full disabled:opacity-30`} onClick={() => setQuantity((q) => Math.min(QUANTITY_MAX, q + 1))} disabled={quantity >= QUANTITY_MAX} aria-label={t.product.increase}>
          <IconPlus />
        </button>
      </div>
      <button type="button" className={`btn flex-1 ${justAdded ? "btn-solid-light" : "btn-primary"}`} onClick={onAdd} data-testid="builder-add">
        {justAdded ? (
          <>
            <IconCheck width={18} height={18} /> {t.product.added}
          </>
        ) : (
          <>
            {t.builder.add}
            <span className="opacity-60">·</span>
            <Price amount={total} />
            {quantity > 1 ? <span className="text-xs opacity-60">({<Price amount={unit} />} {t.builder.each})</span> : null}
          </>
        )}
      </button>
    </div>
  );
}
