import { t, type Locale } from "@/lib/i18n";
import { Header, Wordmark } from "./Header";

export function Shell({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  return (
    <div lang={locale} className={`shell shell-${locale}`}>
      <Header locale={locale} />
      <main>{children}</main>
      <footer className="footer">
        <Wordmark />
        <p>{t("tagline", locale)}</p>
        <p className="muted">{t("aboutTitle", locale)}</p>
      </footer>
    </div>
  );
}
