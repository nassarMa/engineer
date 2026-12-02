"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { catalog } from "@/data/menu";
import { pricingRules, restaurant } from "@/data/restaurant";
import { t } from "@/content/en";
import { cartTotals, describeSelection, lineTotal } from "@/lib/pricing";
import { useCart } from "@/store/cart-store";
import { Price, price } from "../ui/Price";
import { IconArrowRight, IconClose, IconMinus, IconPlus } from "../ui/Icons";

export function CartDrawer() {
  const open = useCart((s) => s.open);
  const setOpen = useCart((s) => s.setOpen);
  const lines = useCart((s) => s.lines);
  const setQuantity = useCart((s) => s.setQuantity);
  const remove = useCart((s) => s.remove);
  const clear = useCart((s) => s.clear);
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const totals = cartTotals(lines, catalog, pricingRules, false);
  const count = lines.reduce((n, l) => n + l.quantity, 0);

  return (
    <dialog
      ref={ref}
      onClose={() => setOpen(false)}
      onClick={(e) => {
        if (e.target === ref.current) setOpen(false);
      }}
      aria-labelledby="cart-title"
      className="fixed inset-0 m-0 h-[100dvh] max-h-none w-screen max-w-none bg-transparent p-0 backdrop:bg-black/55 backdrop:backdrop-blur-sm open:flex open:items-end open:justify-end"
    >
      <div
        className="flex h-[92dvh] w-full flex-col bg-char-900 text-cream-50 shadow-2xl md:h-full md:w-[440px]"
        style={{ animation: open ? "drawer-in 380ms var(--ease-out)" : undefined, borderStartStartRadius: 24, borderEndStartRadius: 0 }}
      >
        <style>{`@keyframes drawer-in { from { transform: translateY(24px); opacity: 0 } to { transform: none; opacity: 1 } }
        @media (min-width: 768px) { @keyframes drawer-in { from { transform: translateX(40px); opacity: 0 } to { transform: none; opacity: 1 } } }
        [dir="rtl"] @media (min-width: 768px) { }`}</style>
        <div className="flex items-center justify-between px-5 pt-5">
          <h2 id="cart-title" className="display text-[32px] leading-none">
            {t.cart.title} <span className="ms-2 text-[16px] font-sans normal-case tracking-normal text-faint">{t.cart.items(count)}</span>
          </h2>
          <button type="button" className="icon-btn" onClick={() => setOpen(false)} aria-label={t.cart.close}>
            <IconClose />
          </button>
        </div>

        {lines.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-5 px-8 text-center">
            <p className="max-w-[26ch] text-muted">{t.cart.empty}</p>
            <Link href="/menu" className="btn btn-primary" onClick={() => setOpen(false)}>
              {t.cart.browse}
            </Link>
          </div>
        ) : (
          <>
            <ul className="flex-1 divide-y divide-[color:var(--hairline)] overflow-y-auto px-5">
              {lines.map((line) => {
                const product = catalog.get(line.productId)!;
                const extras = describeSelection(product, line.options);
                return (
                  <li key={line.key} className="flex gap-4 py-4">
                    <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-2xl bg-char-800">
                      <Image src={product.image.src} alt="" fill sizes="80px" className="object-cover" style={{ objectPosition: product.image.position }} />
                    </div>
                    <div className="flex min-w-0 flex-1 flex-col">
                      <div className="flex items-start justify-between gap-3">
                        <p className="font-medium leading-tight">{product.name}</p>
                        <Price amount={lineTotal(product, line)} className="shrink-0" />
                      </div>
                      {extras.length ? <p className="mt-1 text-sm text-muted">{extras.join(", ")}</p> : null}
                      {line.note ? <p className="mt-1 text-sm text-faint">“{line.note}”</p> : null}
                      <div className="mt-3 flex items-center justify-between">
                        <div className="flex items-center rounded-full border border-hairline" role="group" aria-label={`${t.product.quantity}, ${product.name}`}>
                          <button type="button" className="flex h-10 w-10 items-center justify-center" onClick={() => setQuantity(line.key, line.quantity - 1)} aria-label={t.product.decrease}>
                            <IconMinus width={16} height={16} />
                          </button>
                          <span className="tabular w-6 text-center text-sm">{line.quantity}</span>
                          <button type="button" className="flex h-10 w-10 items-center justify-center" onClick={() => setQuantity(line.key, line.quantity + 1)} aria-label={t.product.increase}>
                            <IconPlus width={16} height={16} />
                          </button>
                        </div>
                        <button type="button" className="px-2 py-2 text-sm text-faint hover:text-cream-50" onClick={() => remove(line.key)}>
                          {t.cart.remove}
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>

            <div className="border-t border-hairline px-5 pb-[calc(env(safe-area-inset-bottom)+20px)] pt-4">
              <dl className="flex flex-col gap-1.5 text-sm">
                <div className="flex justify-between">
                  <dt className="text-muted">{t.cart.subtotal}</dt>
                  <dd>
                    <Price amount={totals.items} />
                  </dd>
                </div>
                <div className="flex justify-between text-faint">
                  <dt>{t.cart.delivery}</dt>
                  <dd>{restaurant.fulfilment.delivery ? t.cart.deliveryNote(price(restaurant.fulfilment.freeDeliveryOver)) : "—"}</dd>
                </div>
                <div className="mt-2 flex justify-between border-t border-hairline pt-3 text-base font-medium">
                  <dt>{t.cart.total}</dt>
                  <dd>
                    <Price amount={totals.total} />
                  </dd>
                </div>
              </dl>
              <Link href="/checkout" className="btn btn-primary mt-4 w-full" onClick={() => setOpen(false)}>
                {t.cart.checkout}
                <IconArrowRight width={18} height={18} />
              </Link>
              <button type="button" className="mt-2 w-full py-2 text-center text-sm text-faint hover:text-cream-50" onClick={clear}>
                {t.cart.clear}
              </button>
            </div>
          </>
        )}
      </div>
    </dialog>
  );
}
