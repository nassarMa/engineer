"use client";

import { createContext, useContext } from "react";

export const PreviewPathContext = createContext<string | null>(null);

/** The current path in the single-page preview, or null in the real site. */
export function usePreviewPath(): string | null {
  return useContext(PreviewPathContext);
}
