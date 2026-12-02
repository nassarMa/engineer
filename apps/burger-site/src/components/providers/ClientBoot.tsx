"use client";

import { useEffect } from "react";
import { useCart } from "@/store/cart-store";
import { prefersReducedMotion, registerGsap } from "@/lib/motion";

/**
 * Runs once on the client: registers GSAP, marks the document as JS-ready so
 * entrance animations may hide elements, mirrors reduced-motion into a class,
 * and loads the persisted cart.
 */
export function ClientBoot() {
  const hydrate = useCart((s) => s.hydrate);
  useEffect(() => {
    registerGsap();
    const root = document.documentElement;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => root.classList.toggle("reduce-motion", mq.matches);
    sync();
    mq.addEventListener("change", sync);
    root.classList.add("js-ready");
    hydrate();
    return () => mq.removeEventListener("change", sync);
  }, [hydrate]);
  useEffect(() => {
    // Expose for debugging and tests; harmless in production.
    (window as unknown as { __emberReducedMotion?: () => boolean }).__emberReducedMotion = prefersReducedMotion;
  }, []);
  return null;
}
