"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { artist } from "@/data/artist";
import { t } from "@/content/en";
import { useCollection } from "@/store/collection-store";

const links = [
  { href: "/works", label: t.nav.works },
  { href: "/#about", label: t.nav.about },
  { href: "/#contact", label: t.nav.contact },
];

export function Nav() {
  const pathname = usePathname();
  const count = useCollection((s) => s.slugs.length);
  const hydrated = useCollection((s) => s.hydrated);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-colors duration-300 ${
        scrolled ? "bg-ink-900/70 backdrop-blur-md" : "bg-transparent"
      }`}
    >
      <div className="container-x flex h-(--nav-h) items-center justify-between gap-6">
        <Link href="/" className="display text-[26px] tracking-tight" aria-label={t.nav.home}>
          {artist.name}
          <span className="text-gilt-400">.</span>
        </Link>
        <nav className="flex items-center gap-1 sm:gap-2" aria-label="Primary">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={`btn btn-ghost max-sm:hidden ${pathname === l.href ? "text-bone-50" : ""}`}
            >
              {l.label}
            </Link>
          ))}
          <Link href="/works" className="btn btn-ghost sm:hidden">
            {t.nav.works}
          </Link>
          <Link
            href="/collection"
            className={`btn ${pathname === "/collection" ? "btn-primary" : "btn-outline"}`}
            aria-label={`${t.nav.collection}${hydrated && count ? `, ${count}` : ""}`}
          >
            {t.nav.collection}
            {hydrated && count > 0 ? (
              <span className="tabular inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-gilt-400 px-1.5 text-[11px] font-bold text-ink-950">
                {count}
              </span>
            ) : null}
          </Link>
        </nav>
      </div>
    </header>
  );
}
