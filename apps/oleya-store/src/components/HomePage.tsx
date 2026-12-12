import { AppLink } from "./AppLink";
import { productBySlug } from "@/lib/catalog";
import { t, type Key, type Locale } from "@/lib/i18n";
import { Catalog } from "./Catalog";
import { PrintHero } from "./PrintHero";
import { ProductImage } from "./ProductImage";

const NAME_PIECES = [
  { slug: "calligraphy-keychain", color: "sand" },
  { slug: "door-frame-name", color: "white" },
  { slug: "name-keychain", color: "black" },
] as const;

const MAKING: [Key, Key][] = [["make1Title", "make1"], ["make2Title", "make2"], ["make3Title", "make3"], ["make4Title", "make4"]];

export function HomePage({ locale }: { locale: Locale }) {
  return (
    <>
      <PrintHero locale={locale} />
      <div className="hero-fade" aria-hidden />

      <div className="wrap">
        <Catalog locale={locale} />
      </div>

      <section className="names" aria-labelledby="names-title">
        <div className="wrap names-inner">
          <div className="names-copy">
            <p className="kicker">{t("namesKicker", locale)}</p>
            <h2 id="names-title" className="section-title">{t("namesTitle", locale)}</h2>
            <p className="names-text">{t("namesText", locale)}</p>
          </div>
          <ul className="names-pieces">
            {NAME_PIECES.map(({ slug, color }) => {
              const p = productBySlug(slug)!;
              return (
                <li key={slug}>
                  <AppLink href={`/${locale}/p/${slug}`} className="names-piece">
                    <ProductImage slug={slug} color={color} alt={p.name[locale]} />
                    <span>{p.name[locale]}</span>
                  </AppLink>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      <div className="wrap">
        <section className="making" aria-labelledby="making-title">
          <h2 id="making-title" className="section-title">{t("makingTitle", locale)}</h2>
          <ol className="making-steps">
            {MAKING.map(([title, text], i) => (
              <li key={title}>
                <span className="making-num" dir="ltr">{String(i + 1).padStart(2, "0")}</span>
                <h3>{t(title, locale)}</h3>
                <p>{t(text, locale)}</p>
              </li>
            ))}
          </ol>
        </section>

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
      </div>
    </>
  );
}
