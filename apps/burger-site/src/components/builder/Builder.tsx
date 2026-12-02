"use client";

import Image from "next/image";
import { useCallback, useMemo, useState } from "react";
import { builderProduct, builderStackSpec, builderThumb } from "@/data/builder";
import { t } from "@/content/en";
import { composeStack } from "@/lib/burger-stack";
import { QUANTITY_MAX, QUANTITY_MIN, defaultSelection, describeSelection, unitPrice, validateSelection } from "@/lib/pricing";
import type { OptionChoice, OptionGroup, SelectedOption } from "@/lib/types";
import { useCart } from "@/store/cart-store";
import { BurgerStage } from "./BurgerStage";
import { Price, delta } from "../ui/Price";
import { IconCheck, IconMinus, IconPlus } from "../ui/Icons";

const product = builderProduct;

export function Builder() {
  const [options, setOptions] = useState<SelectedOption[]>(() => defaultSelection(product));
  const [quantity, setQuantity] = useState(1);
  const [exploded, setExploded] = useState(false);
  const [justAdded, setJustAdded] = useState(false);
  const add = useCart((s) => s.add);
  const showToast = useCart((s) => s.showToast);
  const setCartOpen = useCart((s) => s.setOpen);

  const stack = useMemo(() => composeStack(product, options, builderStackSpec), [options]);
  const valid = validateSelection(product, options).length === 0;
  const unit = valid ? unitPrice(product, options) : product.basePrice;
  const total = unit * quantity;
  const summary = describeSelection(product, options);
  const isDefault = summary.length === 0;

  const qtyOf = useCallback((optionId: string) => options.find((o) => o.optionId === optionId)?.quantity ?? 0, [options]);

  const setCount = (group: OptionGroup, option: OptionChoice, next: number) => {
    const min = option.min ?? group.min ?? 0;
    const max = option.max ?? group.max ?? 1;
    const q = Math.min(max, Math.max(min, next));
    setOptions((prev) => prev.map((o) => (o.groupId === group.id && o.optionId === option.id ? { ...o, quantity: q } : o)));
  };
  const chooseSingle = (group: OptionGroup, optionId: string) => {
    setOptions((prev) => [...prev.filter((o) => o.groupId !== group.id), { groupId: group.id, optionId }]);
  };
  const reset = () => {
    setOptions(defaultSelection(product));
    setQuantity(1);
  };
  const onAdd = () => {
    const result = add(product, options, quantity);
    if (!result.ok) return;
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1600);
    showToast(`${t.builder.added}`, { label: t.cart.title, run: () => setCartOpen(true) });
  };

  const bunGroup = product.optionGroups.find((g) => g.id === "bun")!;
  const countGroups = product.optionGroups.filter((g) => g.type === "count");

  const toolbar = (
    <>
      <button type="button" className="btn btn-ghost min-h-10 px-4 text-sm lg:min-h-12 lg:px-5 lg:text-[15px]" onClick={() => setExploded((v) => !v)} aria-pressed={exploded}>
        {exploded ? t.builder.assembled : t.builder.exploded}
      </button>
      <button type="button" className="btn btn-ghost min-h-10 px-4 text-sm lg:min-h-12 lg:px-5 lg:text-[15px]" onClick={reset} disabled={isDefault && quantity === 1}>
        {t.builder.reset}
      </button>
    </>
  );

  return (
    <div className="flex min-h-[100dvh] flex-col pt-[var(--nav-h)]">
      {/* Title row (desktop) */}
      <div className="container-x hidden items-end justify-between gap-4 pb-3 pt-8 lg:flex">
        <div>
          <h1 className="display text-h2 text-cream-50">{t.builder.title}</h1>
          <p className="mt-1 max-w-[46ch] text-base text-muted">{t.builder.intro}</p>
        </div>
        <div className="flex items-center gap-2">{toolbar}</div>
      </div>

      <div className="container-x grid flex-1 gap-6 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-10">
        {/* Stage: fixed under the nav on phones so the burger never scrolls away; static column on desktop. */}
        <div className="pointer-events-none fixed inset-x-0 top-[var(--nav-h)] z-10 h-[46dvh] min-h-[300px] bg-char-900 lg:pointer-events-auto lg:static lg:h-auto lg:min-h-0 lg:bg-transparent">
          {/* Below lg the stage is fixed; keep focused or scrolled-to controls below it. */}
          <style>{`@media (max-width: 1023px) { html { scroll-padding-top: calc(var(--nav-h) + 46dvh + 8px); } }`}</style>
          <div className="relative h-full lg:h-[min(72vh,780px)]">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-[12%] top-[12%] bottom-[10%] rounded-full blur-3xl"
              style={{ background: "radial-gradient(ellipse at center, rgba(242,84,27,0.22) 0%, rgba(242,84,27,0) 70%)" }}
            />
            <div className="absolute inset-x-4 top-2 flex items-start justify-between lg:hidden">
              <div>
                <h1 className="display text-[28px] leading-none text-cream-50">{t.builder.title}</h1>
                <p className="mt-1 text-xs text-muted">{t.builder.intro}</p>
              </div>
            </div>
            <BurgerStage stack={stack} exploded={exploded} className="h-full w-full pt-12 lg:pt-0" />
            <div className="pointer-events-auto absolute inset-x-4 bottom-2 flex items-center justify-between gap-2 lg:hidden">{toolbar}</div>
          </div>
        </div>
        <div className="h-[46dvh] min-h-[300px] lg:hidden" aria-hidden="true" />

        {/* Controls */}
        <aside aria-label={t.builder.controlsLabel} className="flex flex-col gap-6 pb-32 pt-2 lg:pb-8 lg:pt-0">
          {/* Bun */}
          <fieldset>
            <legend className="mb-2 text-sm font-medium text-muted">{bunGroup.name}</legend>
            <div className="grid grid-cols-2 gap-2" role="radiogroup">
              {bunGroup.options.map((o) => {
                const checked = options.some((s) => s.groupId === bunGroup.id && s.optionId === o.id);
                return (
                  <button key={o.id} type="button" role="radio" aria-checked={checked} className="chip !items-center !py-2 !ps-2" onClick={() => chooseSingle(bunGroup, o.id)}>
                    <Thumb src={builderThumb(o.id)} alt="" />
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="text-[14px] leading-tight">{o.name}</span>
                      <span className="tabular text-xs text-faint">{o.priceDelta ? delta(o.priceDelta) : t.builder.included}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          {/* Count groups */}
          <ul className="flex flex-col gap-2">
            {countGroups.map((group) => {
              const option = group.options[0];
              const q = qtyOf(option.id);
              const min = option.min ?? group.min ?? 0;
              const max = option.max ?? group.max ?? 1;
              const included = option.included ?? 0;
              const toggle = max === 1;
              const stateLabel =
                option.countNames?.[q] ??
                (q === 0 ? (included > 0 ? t.builder.removed : t.builder.none) : q <= included ? t.builder.included : `+${q - included} ${t.builder.extra}`);
              const priceLabel = option.priceDelta ? `${delta(option.priceDelta)} ${t.builder.each}` : "";
              return (
                <li key={group.id}>
                  <div className={`chip !cursor-default !items-center !py-2 !ps-2 ${q === 0 ? "opacity-70" : ""}`} aria-pressed={q > 0}>
                    <button
                      type="button"
                      className="flex min-w-0 flex-1 items-center gap-3 text-start"
                      onClick={() => setCount(group, option, toggle ? (q > 0 ? 0 : 1) : q >= max ? min : q + 1)}
                      aria-label={`${option.name}: ${stateLabel}`}
                    >
                      <Thumb src={builderThumb(option.id)} alt="" dim={q === 0} />
                      <span className="flex min-w-0 flex-col">
                        <span className="text-[14px] leading-tight">{option.name}</span>
                        <span className="tabular text-xs text-faint">
                          {stateLabel}
                          {priceLabel ? ` · ${priceLabel}` : ""}
                        </span>
                      </span>
                    </button>
                    {toggle ? (
                      <button
                        type="button"
                        role="switch"
                        aria-checked={q > 0}
                        aria-label={option.name}
                        onClick={() => setCount(group, option, q > 0 ? 0 : 1)}
                        className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${q > 0 ? "bg-ember-500" : "bg-char-600"}`}
                      >
                        <span className={`absolute top-1 h-5 w-5 rounded-full bg-white transition-[inset-inline-start] duration-200 ${q > 0 ? "start-6" : "start-1"}`} />
                      </button>
                    ) : (
                      <span className="flex shrink-0 items-center rounded-full border border-hairline" role="group" aria-label={t.builder.countLabel(option.name, q)}>
                        <button type="button" className="flex h-10 w-10 items-center justify-center rounded-full disabled:opacity-30" onClick={() => setCount(group, option, q - 1)} disabled={q <= min} aria-label={t.product.decrease}>
                          <IconMinus width={16} height={16} />
                        </button>
                        <span className="tabular w-5 text-center text-sm">{q}</span>
                        <button type="button" className="flex h-10 w-10 items-center justify-center rounded-full disabled:opacity-30" onClick={() => setCount(group, option, q + 1)} disabled={q >= max} aria-label={t.product.increase}>
                          <IconPlus width={16} height={16} />
                        </button>
                      </span>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>

          {/* Summary + add (desktop) */}
          <div className="hidden flex-col gap-3 border-t border-hairline pt-5 lg:flex">
            <p className="min-h-[1.5em] text-sm text-muted">{summary.length ? summary.join(", ") : product.tagline}</p>
            <AddBar quantity={quantity} setQuantity={setQuantity} total={total} unit={unit} onAdd={onAdd} justAdded={justAdded} />
          </div>
          <p className="text-xs text-faint">{t.builder.demo}</p>
        </aside>
      </div>

      {/* Sticky bar (mobile) */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-hairline bg-char-900/90 px-4 pb-[calc(env(safe-area-inset-bottom)+12px)] pt-3 backdrop-blur-md lg:hidden">
        <AddBar quantity={quantity} setQuantity={setQuantity} total={total} unit={unit} onAdd={onAdd} justAdded={justAdded} compact />
      </div>
    </div>
  );
}

function Thumb({ src, alt, dim = false }: { src: string | null; alt: string; dim?: boolean }) {
  return (
    <span className={`relative h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-char-950 ${dim ? "grayscale" : ""}`} aria-hidden="true">
      {src ? <Image src={src} alt={alt} fill sizes="48px" className="object-cover" /> : null}
    </span>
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
