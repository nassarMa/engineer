"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { artist } from "@/data/artist";
import { t } from "@/content/en";
import { useCollection } from "@/store/collection-store";

export function Nav() {
  const pathname = usePathname();
  const count = useCollection((s) => (s.hydrated ? s.slugs.length : 0));
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header className={`nav ${scrolled ? "is-scrolled" : ""}`}>
      <div className="wrap flex h-(--nav-h) items-center justify-between gap-4">
        <Link href="/" className="nav-mark" aria-label={t.nav.home}>
          {artist.studio}
        </Link>
        <nav className="flex items-center gap-1" aria-label="Primary">
          <Link href="/works" className="nav-link" aria-current={pathname === "/works" ? "page" : undefined}>
            {t.nav.paintings}
          </Link>
          <Link href="/#about" className="nav-link max-sm:hidden">
            {t.nav.about}
          </Link>
          <Link
            href="/selection"
            className="nav-link"
            aria-current={pathname === "/selection" ? "page" : undefined}
            aria-label={count ? `${t.nav.selection}, ${t.selection.count(count)}` : t.nav.selection}
          >
            {t.nav.selection}
            {count > 0 ? (
              <span className="nav-count tabular">
                <span>{count}</span>
              </span>
            ) : null}
          </Link>
        </nav>
      </div>
    </header>
  );
}
