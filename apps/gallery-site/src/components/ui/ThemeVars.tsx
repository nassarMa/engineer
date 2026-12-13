"use client";

import { useEffect } from "react";

/** Gives the fixed nav the colours of the page it sits over, for as long as the page is mounted. */
export function ThemeVars({ fg, bg }: { fg: string; bg: string }) {
  useEffect(() => {
    const doc = document.documentElement;
    doc.style.setProperty("--nav-fg", fg);
    doc.style.setProperty("--nav-bg", bg);
    return () => {
      doc.style.removeProperty("--nav-fg");
      doc.style.removeProperty("--nav-bg");
    };
  }, [fg, bg]);
  return null;
}
