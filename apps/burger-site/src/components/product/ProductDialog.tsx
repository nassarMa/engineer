"use client";

import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import { t } from "@/content/en";
import { NOTE_MAX, QUANTITY_MAX, QUANTITY_MIN, defaultSelection, unitPrice, validateSelection, type ValidationError } from "@/lib/pricing";
import type { OptionGroup, Product, SelectedOption } from "@/lib/types";
import { useCart } from "@/store/cart-store";
import { useUi } from "@/store/ui-store";
import { BurgerDiagram } from "./BurgerDiagram";
import { Price, delta } from "../ui/Price";
import { IconCheck, IconClose, IconMinus, IconPlus } from "../ui/Icons";

export function ProductDialog() {
  const product = useUi((s) => s.product);
  const close = useUi((s) => s.closeProduct);
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (product && !el.open) el.showModal();
    if (!product && el.open) el.close();
  }, [product]);

  useEffect(() => {
    document.body.style.overflow = product ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [product]);

  return (
    <dialog
      ref={ref}
      onClose={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
      aria-labelledby="product-title"
      className="fixed inset-0 m-0 h-[100dvh] max-h-none w-screen max-w-none bg-transparent p-0 backdrop:bg-black/60 backdrop:backdrop-blur-sm open:flex open:items-end open:justify-center md:open:items-center"
    >
      {product ? <ProductSheet key={product.id} product={product} onClose={close} /> : null}
    </dialog>
  );
}

function ProductSheet({ product, onClose }: { product: Product; onClose: () => void }) {
  const add = useCart((s) => s.add);
  const showToast = useCart((s) => s.showToast);
  const setCartOpen = useCart((s) => s.setOpen);
  const [options, setOptions] = useState<SelectedOption[]>(() => defaultSelection(product));
  const [quantity, setQuantity] = useState(1);
  const [note, setNote] = useState("");
  const [errors, setErrors] = useState<ValidationError[]>([]);
  const [justAdded, setJustAdded] = useState(false);
  const groupRefs = useRef<Record<string, HTMLFieldSetElement | null>>({});

  const valid = useMemo(() => validateSelection(product, options).length === 0, [product, options]);
  const total = useMemo(() => (valid ? unitPrice(product, options) * quantity : product.basePrice * quantity), [product, options, quantity, valid]);
  const showsDiagram = product.layers !== undefined;

  const choose = (group: OptionGroup, optionId: string) => {
    setErrors([]);
    setOptions((prev) => {
      const others = prev.filter((o) => o.groupId !== group.id);
      const mine = prev.filter((o) => o.groupId === group.id);
      if (group.type === "single") {
        const already = mine.some((o) => o.optionId === optionId);
        if (already && !group.required) return others;
        return [...others, { groupId: group.id, optionId }];
      }
      const has = mine.some((o) => o.optionId === optionId);
      if (has) return [...others, ...mine.filter((o) => o.optionId !== optionId)];
      if (group.max !== undefined && mine.length >= group.max) return prev;
      return [...others, ...mine, { groupId: group.id, optionId }];
    });
  };

  const onAdd = () => {
    const result = add(product, options, quantity, note);
    if (!result.ok) {
      setErrors(result.errors);
      const first = result.errors.find((e) => "groupId" in e) as { groupId?: string } | undefined;
      if (first?.groupId) groupRefs.current[first.groupId]?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    setJustAdded(true);
    window.setTimeout(() => {
      onClose();
      showToast(`${t.product.added}: ${product.name}`, { label: t.cart.title, run: () => setCartOpen(true) });
    }, 420);
  };

  const groupError = (groupId: string) => errors.find((e) => "groupId" in e && e.groupId === groupId) as (ValidationError & { groupName?: string }) | undefined;

  return (
    <div
      className="flex max-h-[100dvh] w-full flex-col bg-char-900 text-cream-50 shadow-2xl md:max-h-[90dvh] md:max-w-4xl md:rounded-[var(--radius-panel)]"
      style={{ animation: "sheet-in 360ms var(--ease-out)" }}
    >
      <style>{`@keyframes sheet-in { from { opacity: 0; transform: translateY(24px) } to { opacity: 1; transform: none } }`}</style>
      <div className="flex items-center justify-between px-5 pt-4 md:px-6">
        <p className="text-sm text-faint">{product.tagline}</p>
        <button type="button" className="icon-btn" onClick={onClose} aria-label={t.product.close}>
          <IconClose />
        </button>
      </div>

      <div className="grid min-h-0 flex-1 overflow-y-auto md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
        {/* Visual column */}
        <div className="relative px-5 pt-2 md:sticky md:top-0 md:self-start md:px-6 md:pb-6">
          <div className="relative aspect-[4/3] md:aspect-square">
            <div className="photo-blend-soft absolute inset-0 overflow-hidden">
              <Image src={product.image.src} alt={product.image.alt} fill sizes="(max-width: 768px) 100vw, 40vw" className="object-cover" style={{ objectPosition: product.image.position }} />
            </div>
            {showsDiagram ? (
              <div className="pointer-events-none absolute bottom-2 end-2 h-24 w-24 text-cream-50 md:bottom-4 md:end-4 md:h-32 md:w-32">
                <BurgerDiagram product={product} options={options} className="h-full w-full drop-shadow-[0_10px_20px_rgba(0,0,0,0.6)]" />
              </div>
            ) : null}
          </div>
          <h2 id="product-title" className="display text-[40px] leading-none md:mt-4 md:text-[56px]">
            {product.name}
          </h2>
          <p className="mt-3 text-[15px] leading-relaxed text-muted">{product.description}</p>
        </div>

        {/* Options column */}
        <div className="flex flex-col gap-7 px-5 pb-6 pt-6 md:px-6">
          {product.optionGroups.map((group) => {
            const chosen = options.filter((o) => o.groupId === group.id).map((o) => o.optionId);
            const err = groupError(group.id);
            return (
              <fieldset
                key={group.id}
                ref={(el) => {
                  groupRefs.current[group.id] = el;
                }}
                className="min-w-0"
                aria-describedby={err ? `${group.id}-error` : undefined}
              >
                <legend className="mb-3 flex w-full items-baseline justify-between gap-3">
                  <span className="text-base font-medium">{group.name}</span>
                  <span className="text-xs text-faint">
                    {group.required ? t.product.required : group.max ? t.product.chooseUpTo(group.max) : ""}
                  </span>
                </legend>
                <div className="grid gap-2 sm:grid-cols-2" role={group.type === "single" ? "radiogroup" : "group"}>
                  {group.options.map((option) => {
                    const checked = chosen.includes(option.id);
                    const disabled = option.available === false;
                    const atMax = group.type === "multiple" && !checked && group.max !== undefined && chosen.length >= group.max;
                    return (
                      <button
                        key={option.id}
                        type="button"
                        role={group.type === "single" ? "radio" : "checkbox"}
                        aria-checked={checked}
                        aria-disabled={disabled || atMax}
                        disabled={disabled}
                        className="chip"
                        onClick={() => !disabled && !atMax && choose(group, option.id)}
                      >
                        <span className="flex items-center gap-3">
                          <span
                            className={`flex h-5 w-5 shrink-0 items-center justify-center border transition-colors ${group.type === "single" ? "rounded-full" : "rounded-md"} ${checked ? "border-ember-500 bg-ember-500 text-white" : "border-smoke-500"}`}
                            aria-hidden="true"
                          >
                            {checked ? <IconCheck width={13} height={13} strokeWidth={3} /> : null}
                          </span>
                          <span className="text-[15px] leading-tight">{option.name}</span>
                        </span>
                        <span className="tabular shrink-0 whitespace-nowrap text-sm text-faint">{disabled ? t.product.unavailable : delta(option.priceDelta)}</span>
                      </button>
                    );
                  })}
                </div>
                {err ? (
                  <p id={`${group.id}-error`} className="mt-2 text-sm text-ember-500" role="alert">
                    {t.product.missing(group.name)}
                  </p>
                ) : null}
              </fieldset>
            );
          })}

          <div>
            <label htmlFor="product-note" className="mb-2 block text-base font-medium">
              {t.product.note}
            </label>
            <textarea
              id="product-note"
              className="field min-h-[72px] resize-none"
              placeholder={t.product.notePlaceholder}
              maxLength={NOTE_MAX}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={2}
            />
          </div>
        </div>
      </div>

      {/* Sticky action bar */}
      <div className="flex items-center gap-3 border-t border-hairline px-5 py-4 pb-[calc(env(safe-area-inset-bottom)+16px)] md:px-6 md:pb-4">
        <div className="flex items-center rounded-full border border-hairline" role="group" aria-label={t.product.quantity}>
          <button type="button" className="flex h-12 w-12 items-center justify-center rounded-full" onClick={() => setQuantity((q) => Math.max(QUANTITY_MIN, q - 1))} aria-label={t.product.decrease} disabled={quantity <= QUANTITY_MIN}>
            <IconMinus />
          </button>
          <span className="tabular w-8 text-center text-lg" aria-live="polite">
            {quantity}
          </span>
          <button type="button" className="flex h-12 w-12 items-center justify-center rounded-full" onClick={() => setQuantity((q) => Math.min(QUANTITY_MAX, q + 1))} aria-label={t.product.increase} disabled={quantity >= QUANTITY_MAX}>
            <IconPlus />
          </button>
        </div>
        <button type="button" className={`btn flex-1 ${justAdded ? "btn-solid-light" : "btn-primary"}`} onClick={onAdd} aria-disabled={!valid}>
          {justAdded ? (
            <>
              <IconCheck width={18} height={18} /> {t.product.added}
            </>
          ) : (
            <>
              {t.product.add}
              <span className="opacity-60">·</span>
              <Price amount={total} />
            </>
          )}
        </button>
      </div>
    </div>
  );
}
