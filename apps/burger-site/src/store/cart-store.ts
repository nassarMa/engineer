"use client";

import { create } from "zustand";
import { catalog } from "@/data/menu";
import { cartCount, cartReducer, lineKey, pruneLines, validateAdd, type AddResult } from "@/lib/cart";
import type { CartLine, Product, SelectedOption } from "@/lib/types";

const STORAGE_KEY = "ember-cart-v1";

type ToastAction = { label: string; run: () => void };
type Toast = { id: number; text: string; action?: ToastAction };

type CartStore = {
  lines: CartLine[];
  /** True once the persisted cart has been read on the client. */
  hydrated: boolean;
  open: boolean;
  toast: Toast | null;
  /** Key of the line most recently added, for the "added" feedback. */
  lastAddedKey: string | null;

  hydrate: () => void;
  add: (product: Product, options: SelectedOption[], quantity: number, note?: string) => AddResult;
  setQuantity: (key: string, quantity: number) => void;
  remove: (key: string) => void;
  clear: () => void;
  setOpen: (open: boolean) => void;
  showToast: (text: string, action?: ToastAction) => void;
  dismissToast: () => void;
  count: () => number;
};

function readStorage(): CartLine[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as { lines?: CartLine[] };
    return Array.isArray(parsed.lines) ? parsed.lines : [];
  } catch {
    return [];
  }
}

function writeStorage(lines: CartLine[]) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ lines }));
  } catch {
    /* storage unavailable (private mode, quota); the cart still works for this page */
  }
}

let toastSeq = 0;

export const useCart = create<CartStore>((set, get) => ({
  lines: [],
  hydrated: false,
  open: false,
  toast: null,
  lastAddedKey: null,

  hydrate: () => {
    if (get().hydrated) return;
    const { kept, dropped } = pruneLines(readStorage(), catalog);
    set({ lines: kept, hydrated: true });
    if (dropped.length) get().showToast(`${dropped.join(", ")} left your order: no longer on the menu.`);
  },

  add: (product, options, quantity, note) => {
    const errors = validateAdd(product, options, quantity, note);
    if (errors.length) return { ok: false, errors };
    const next = cartReducer({ lines: get().lines }, { type: "add", product, options, quantity, note });
    const key = lineKey(product.id, options, note?.trim() || undefined);
    set({ lines: next.lines, lastAddedKey: key });
    writeStorage(next.lines);
    return { ok: true, key };
  },

  setQuantity: (key, quantity) => {
    const next = cartReducer({ lines: get().lines }, { type: "setQuantity", key, quantity });
    set({ lines: next.lines });
    writeStorage(next.lines);
  },

  remove: (key) => {
    const before = get().lines;
    const removed = before.find((l) => l.key === key);
    const next = cartReducer({ lines: before }, { type: "remove", key });
    set({ lines: next.lines });
    writeStorage(next.lines);
    if (removed) {
      const name = catalog.get(removed.productId)?.name ?? "Item";
      get().showToast(`Removed ${name}`, {
        label: "Undo",
        run: () => {
          set({ lines: before });
          writeStorage(before);
        },
      });
    }
  },

  clear: () => {
    const before = get().lines;
    set({ lines: [] });
    writeStorage([]);
    if (before.length) {
      get().showToast("Order cleared", {
        label: "Undo",
        run: () => {
          set({ lines: before });
          writeStorage(before);
        },
      });
    }
  },

  setOpen: (open) => set({ open }),

  showToast: (text, action) => {
    const id = ++toastSeq;
    set({ toast: { id, text, action } });
    window.setTimeout(() => {
      if (get().toast?.id === id) set({ toast: null });
    }, 5000);
  },
  dismissToast: () => set({ toast: null }),

  count: () => cartCount(get().lines),
}));

/** Keep tabs in sync: another tab's change updates this one. */
if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => {
    if (e.key === STORAGE_KEY) {
      const { kept } = pruneLines(readStorage(), catalog);
      useCart.setState({ lines: kept });
    }
  });
}
