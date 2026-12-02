"use client";

import { create } from "zustand";
import type { Product } from "@/lib/types";

type UiStore = {
  product: Product | null;
  openProduct: (product: Product) => void;
  closeProduct: () => void;
  /** True while a cream (light) section is under the fixed nav. */
  cream: boolean;
  setCream: (cream: boolean) => void;
};

/** Which product dialog is open, if any. One dialog instance lives in the layout. */
export const useUi = create<UiStore>((set) => ({
  product: null,
  openProduct: (product) => set({ product }),
  closeProduct: () => set({ product: null }),
  cream: false,
  setCream: (cream) => set({ cream }),
}));
