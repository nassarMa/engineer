"use client";

import { useRef } from "react";
import { gsap, registerGsap, useGSAP } from "@/lib/motion";

type Props = { children: React.ReactNode; className?: string; as?: "div" | "section"; stagger?: number };

/** Fades its direct `[data-reveal]` descendants up as the block scrolls into view. */
export function Reveal({ children, className, as = "div", stagger = 0.08 }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  useGSAP(
    () => {
      registerGsap();
      const el = ref.current;
      if (!el) return;
      const items = el.querySelectorAll("[data-reveal]");
      gsap.from(items.length ? items : el, {
        y: 28,
        opacity: 0,
        duration: 1,
        stagger,
        scrollTrigger: { trigger: el, start: "top 82%", once: true },
      });
    },
    { scope: ref },
  );
  const Tag = as;
  return (
    <Tag ref={ref} className={className}>
      {children}
    </Tag>
  );
}
