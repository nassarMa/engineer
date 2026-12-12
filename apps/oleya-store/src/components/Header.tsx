"use client";

import { AppLink } from "./AppLink";
import { usePathname } from "next/navigation";
import { useCart } from "./CartProvider";
import { usePreviewPath } from "./previewPath";
import { cartCount } from "@/lib/order";
import { t, type Locale } from "@/lib/i18n";

export function Wordmark({ small = false }: { small?: boolean }) {
  return (
    <span className={small ? "wordmark wordmark-small" : "wordmark"} lang="en" dir="ltr">
      <span className="wordmark-name">Oleya</span>
      <span className="wordmark-rule" aria-hidden />
      <span className="wordmark-studio">Studio</span>
    </span>
  );
}

function otherLocalePath(path: string, locale: Locale): string {
  const other = locale === "he" ? "ar" : "he";
  if (path === "/" || path === "") return `/${other}`;
  return path.replace(/^\/(he|ar)(?=\/|$)/, `/${other}`);
}

export function Header({ locale }: { locale: Locale }) {
  const { cart, ready } = useCart();
  const pathname = usePathname();
  const path = usePreviewPath() ?? pathname ?? "/";
  const count = ready ? cartCount(cart) : 0;
  return (
    <header className="header">
      <div className="header-inner">
        <AppLink href={`/${locale}`} aria-label="Oleya Studio" className="header-logo">
          <Wordmark small />
        </AppLink>
        <nav className="header-nav">
          <AppLink href={otherLocalePath(path, locale)} className="lang-link" hrefLang={locale === "he" ? "ar" : "he"}>
            {t("otherLang", locale)}
          </AppLink>
          <AppLink href={`/${locale}/cart`} className="cart-link">
            {t("cart", locale)}
            <span className="cart-count" aria-label={`${count}`}>{count}</span>
          </AppLink>
        </nav>
      </div>
      <p className="demo-banner">{t("demoBanner", locale)}</p>
    </header>
  );
}
