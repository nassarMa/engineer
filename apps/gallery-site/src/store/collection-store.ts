"use client";

import { create } from "zustand";
import { paintings } from "@/data/paintings";

const STORAGE_KEY = "ma-collection-v1";

type Toast = { id: number; text: string };

type CollectionStore = {
  /** Slugs of the works the visitor wants to acquire. Unique works, so no quantities. */
  slugs: string[];
  hydrated: boolean;
  toast: Toast | null;
  lastAdded: string | null;
  hydrate: () => void;
  add: (slug: string) => void;
  remove: (slug: string) => void;
  toggle: (slug: string) => void;
  clear: () => void;
  has: (slug: string) => boolean;
  showToast: (text: string) => void;
  dismissToast: () => void;
};

function readStorage(): string[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as { slugs?: unknown };
    if (!Array.isArray(parsed.slugs)) return [];
    const known = new Set(paintings.map((p) => p.slug));
    return parsed.slugs.filter((s): s is string => typeof s === "string" && known.has(s));
  } catch {
    return [];
  }
}

function writeStorage(slugs: string[]) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ slugs }));
  } catch {
    /* storage unavailable; the collection still works for this page */
  }
}

let toastSeq = 0;
let toastTimer: ReturnType<typeof setTimeout> | undefined;

export const useCollection = create<CollectionStore>((set, get) => ({
  slugs: [],
  hydrated: false,
  toast: null,
  lastAdded: null,

  hydrate: () => {
    if (get().hydrated) return;
    set({ slugs: readStorage(), hydrated: true });
  },
  add: (slug) => {
    if (get().slugs.includes(slug)) return;
    const slugs = [...get().slugs, slug];
    set({ slugs, lastAdded: slug });
    writeStorage(slugs);
  },
  remove: (slug) => {
    const slugs = get().slugs.filter((s) => s !== slug);
    set({ slugs });
    writeStorage(slugs);
  },
  toggle: (slug) => (get().slugs.includes(slug) ? get().remove(slug) : get().add(slug)),
  clear: () => {
    set({ slugs: [] });
    writeStorage([]);
  },
  has: (slug) => get().slugs.includes(slug),

  showToast: (text) => {
    clearTimeout(toastTimer);
    const id = ++toastSeq;
    set({ toast: { id, text } });
    toastTimer = setTimeout(() => {
      if (get().toast?.id === id) set({ toast: null });
    }, 3200);
  },
  dismissToast: () => set({ toast: null }),
}));
