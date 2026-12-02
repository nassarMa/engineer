"use client";

import { useCart } from "@/store/cart-store";
import { t } from "@/content/en";

export function Toast() {
  const toast = useCart((s) => s.toast);
  const dismiss = useCart((s) => s.dismissToast);
  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+16px)] z-[90] flex justify-center px-4"
    >
      {toast ? (
        <div
          key={toast.id}
          className="pointer-events-auto flex items-center gap-3 rounded-full bg-cream-50 py-2 ps-5 pe-2 text-ink-900 shadow-[0_10px_40px_rgba(0,0,0,0.45)]"
          style={{ animation: "toast-in 320ms var(--ease-out)" }}
        >
          <span className="text-sm font-medium">{toast.text}</span>
          {toast.action ? (
            <button
              type="button"
              className="rounded-full bg-ink-900 px-3 py-2 text-sm font-medium text-cream-50"
              onClick={() => {
                toast.action?.run();
                dismiss();
              }}
            >
              {toast.action.label}
            </button>
          ) : (
            <button type="button" className="px-3 py-2 text-sm text-faint" onClick={dismiss} aria-label={t.product.close}>
              {t.product.close}
            </button>
          )}
        </div>
      ) : null}
      <style>{`@keyframes toast-in { from { opacity: 0; transform: translateY(12px) } to { opacity: 1; transform: none } }`}</style>
    </div>
  );
}
