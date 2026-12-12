import { AppLink } from "./AppLink";
import { PRODUCTS } from "@/lib/catalog";
import { t, type Locale } from "@/lib/i18n";
import { Catalog } from "./Catalog";
import { ProductArt } from "./ProductArt";

export function HomePage({ locale }: { locale: Locale }) {
  const hero = PRODUCTS[0];
  return (
    <>
      <section className="hero">
        <div className="hero-text">
          <p className="hero-kicker">{t("tagline", locale)}</p>
          <h1 className="hero-title">
            {t("heroTitle", locale).split("\n").map((line) => <span key={line}>{line}</span>)}
          </h1>
          <p className="hero-lede">{t("heroText", locale)}</p>
          <div className="hero-actions">
            <a className="btn btn-primary" href="#shop">{t("shopCta", locale)}</a>
            <a className="btn" href="#how">{t("howCta", locale)}</a>
          </div>
        </div>
        <AppLink href={`/${locale}/p/${hero.slug}`} className="hero-art" aria-label={hero.name[locale]}>
          <ProductArt art={hero.art} color="#D9C7B1" title={hero.name[locale]} />
          <span className="hero-art-label">{hero.name[locale]}</span>
        </AppLink>
      </section>

      <Catalog locale={locale} />

      <section className="steps" id="how" aria-labelledby="how-title">
        <h2 id="how-title" className="section-title">{t("stepsTitle", locale)}</h2>
        <ol>
          {(["step1", "step2", "step3"] as const).map((k) => <li key={k}>{t(k, locale)}</li>)}
        </ol>
      </section>

      <section className="about" aria-labelledby="about-title">
        <h2 id="about-title" className="section-title">{t("aboutTitle", locale)}</h2>
        <p>{t("aboutText", locale)}</p>
      </section>

      <section className="faq" aria-labelledby="faq-title">
        <h2 id="faq-title" className="section-title">{t("faqTitle", locale)}</h2>
        {([["faq1q", "faq1a"], ["faq2q", "faq2a"], ["faq3q", "faq3a"]] as const).map(([q, a]) => (
          <details key={q}>
            <summary>{t(q, locale)}</summary>
            <p>{t(a, locale)}</p>
          </details>
        ))}
      </section>
    </>
  );
}
