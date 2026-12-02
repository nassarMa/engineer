"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { restaurant } from "@/data/restaurant";
import { t } from "@/content/en";
import { useCart } from "@/store/cart-store";
import { useUi } from "@/store/ui-store";
import { IconBag, IconClose, IconFlame, IconMenu } from "./ui/Icons";

const links = [
  { href: "/build", label: t.nav.build },
  { href: "/menu", label: t.nav.menu },
  { href: "/#story", label: t.nav.story },
  { href: "/#visit", label: t.nav.visit },
];

export function Nav() {
  const pathname = usePathname();
  const lines = useCart((s) => s.lines);
  const hydrated = useCart((s) => s.hydrated);
  const setOpen = useCart((s) => s.setOpen);
  const lastAddedKey = useCart((s) => s.lastAddedKey);
  const count = lines.reduce((n, l) => n + l.quantity, 0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Close the mobile menu on navigation (state adjusted during render, per React guidance).
  const [menuPath, setMenuPath] = useState(pathname);
  if (menuPath !== pathname) {
    setMenuPath(pathname);
    setMenuOpen(false);
  }

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  const creamSection = useUi((s) => s.cream);
  const onCream = pathname.startsWith("/checkout") || pathname.startsWith("/menu") || creamSection;

  return (
    <header
      className={`nav-in fixed inset-x-0 top-0 z-50 transition-[background-color] duration-300 ${
        // No backdrop-filter while the menu is open: it would become the containing
        // block for the fixed panel below.
        menuOpen ? (onCream ? "bg-cream-50" : "bg-char-900") : scrolled ? (onCream ? "bg-cream-50/85 backdrop-blur-md" : "bg-char-900/75 backdrop-blur-md") : ""
      }`}
      style={{ color: onCream ? "var(--ink-900)" : "var(--cream-50)", transition: "color 400ms, background-color 300ms" }}
    >
      <nav aria-label="Main" className="container-x flex h-[var(--nav-h)] items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2" aria-label={`${restaurant.name}, ${t.nav.home}`}>
          <span className="relative inline-flex h-8 w-8 items-center justify-center rounded-full bg-ember-500 text-white">
            <IconFlame width={18} height={18} />
          </span>
          <span className="display text-[26px] leading-none tracking-wide">{restaurant.name}</span>
        </Link>

        <ul className="hidden items-center gap-8 md:flex">
          {links.map((l) => (
            <li key={l.href}>
              <Link href={l.href} className="text-[15px] opacity-80 transition-opacity hover:opacity-100">
                {l.label}
              </Link>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-2">
          <Link href="/menu" className="btn btn-primary hidden md:inline-flex">
            {t.nav.order}
          </Link>
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="icon-btn relative"
            style={{ borderColor: "currentColor", opacity: 0.9 }}
            aria-label={`${t.nav.openCart}. ${t.a11y.cartCount(count)}`}
          >
            <IconBag />
            {hydrated && count > 0 ? (
              <span
                key={`${lastAddedKey ?? ""}-${count}`}
                className="animate-bump absolute -end-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-ember-500 px-1 text-[11px] font-semibold text-white"
              >
                {count}
              </span>
            ) : null}
          </button>
          <button
            type="button"
            className="icon-btn md:hidden"
            style={{ borderColor: "currentColor", opacity: 0.9 }}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            aria-label={t.nav.menu}
            onClick={() => setMenuOpen((v) => !v)}
          >
            {menuOpen ? <IconClose /> : <IconMenu />}
          </button>
        </div>
      </nav>

      {menuOpen ? (
        <div
          id="mobile-menu"
          className={`fixed inset-x-0 top-[var(--nav-h)] bottom-0 z-40 flex flex-col justify-between px-6 pb-[calc(env(safe-area-inset-bottom)+24px)] pt-6 md:hidden ${onCream ? "bg-cream-50" : "bg-char-900"}`}
        >
          <ul className="flex flex-col gap-2">
            {links.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="display block py-3 text-[44px]" onClick={() => setMenuOpen(false)}>
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
          <div className="flex flex-col gap-3">
            <Link href="/menu" className="btn btn-primary w-full" onClick={() => setMenuOpen(false)}>
              {t.nav.order}
            </Link>
            <p className="text-sm opacity-70">
              {restaurant.address.line1}, {restaurant.address.city}
            </p>
          </div>
        </div>
      ) : null}
    </header>
  );
}
