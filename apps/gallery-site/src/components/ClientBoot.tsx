"use client";

import { useEffect } from "react";
import { useCollection } from "@/store/collection-store";
import { registerGsap } from "@/lib/motion";

/** Runs once on the client: registers GSAP, marks the document JS-ready, loads the saved collection. */
export function ClientBoot() {
  const hydrate = useCollection((s) => s.hydrate);
  useEffect(() => {
    registerGsap();
    document.documentElement.classList.add("js-ready");
    hydrate();
  }, [hydrate]);
  return null;
}
