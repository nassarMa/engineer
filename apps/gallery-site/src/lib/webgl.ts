"use client";

import { useSyncExternalStore } from "react";

let cached: boolean | null = null;

/** True when the browser can create a WebGL context. Computed once. */
export function hasWebGL(): boolean {
  if (cached !== null) return cached;
  try {
    const c = document.createElement("canvas");
    cached = Boolean(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    cached = false;
  }
  return cached;
}

const noop = () => () => {};

/**
 * false during server render and hydration, then the real answer. Lets a
 * component render its static fallback first and swap in the scene.
 */
export function useWebGL(): boolean {
  return useSyncExternalStore(noop, hasWebGL, () => false);
}

export function useMounted(): boolean {
  return useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );
}
