import { t, type Key, type Locale } from "@/lib/i18n";
import { Catalog } from "./Catalog";
import { FilamentBand } from "./FilamentBand";
import { NameStudio } from "./NameStudio";
import { PrintHero } from "./PrintHero";

const MAKING: [Key, Key][] = [["make1Title", "make1"], ["make2Title", "make2"], ["make3Title", "make3"], ["make4Title", "make4"]];

export function HomePage({ locale }: { locale: Locale }) {
  return (
    <>
      <PrintHero locale={locale} />
      <FilamentBand locale={locale} />

      <div className="wrap">
        <Catalog locale={locale} />
      </div>

      <NameStudio locale={locale} />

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
