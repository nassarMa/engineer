"use client";

import { useEffect, useState } from "react";
import { productBySlug } from "@/lib/catalog";
import { DEFAULT_LOCALE, isLocale, type Locale } from "@/lib/i18n";
import { CartView } from "./CartView";
import { HomePage } from "./HomePage";
import { ProductDetail } from "./ProductDetail";
import { Shell } from "./Shell";
import { PreviewPathContext } from "./previewPath";

type Route = { path: string; anchor: string | null };

function readHash(previous: Route): Route {
  const hash = window.location.hash.slice(1);
  if (!hash) return { path: `/${DEFAULT_LOCALE}`, anchor: null };
  if (!hash.startsWith("/")) return { path: previous.path, anchor: hash }; // "#shop" style in-page anchor
  const [path, anchor] = hash.split("#");
  return { path: path.replace(/\/$/, "") || `/${DEFAULT_LOCALE}`, anchor: anchor ?? null };
}

function resolve(path: string): { locale: Locale; page: React.ReactNode } {
  const [, first, kind, slug] = path.split("/");
  const locale: Locale = first && isLocale(first) ? first : DEFAULT_LOCALE;
  const product = kind === "p" && slug ? productBySlug(slug) : undefined;
  if (product) return { locale, page: <ProductDetail key={product.id} product={product} locale={locale} /> };
  if (kind === "cart") return { locale, page: <CartView locale={locale} /> };
  return { locale, page: <HomePage locale={locale} /> };
}

export function PreviewApp() {
  const [route, setRoute] = useState<Route>({ path: `/${DEFAULT_LOCALE}`, anchor: null });

  useEffect(() => {
    const sync = () => setRoute((prev) => readHash(prev));
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);

  useEffect(() => {
    const target = route.anchor ? document.getElementById(route.anchor) : null;
    if (target) target.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [route]);

  const { locale, page } = resolve(route.path);
  return (
    <PreviewPathContext.Provider value={route.path}>
      <Shell locale={locale}>{page}</Shell>
    </PreviewPathContext.Provider>
  );
}
