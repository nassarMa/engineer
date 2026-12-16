import { COLOR_GROUP } from "@/lib/catalog";
import { t, type Locale } from "@/lib/i18n";

// The band after the hero: the four filament colours as wide strips, the
// same colours every piece comes in. It also eases the dark hero into the page.

export function FilamentBand({ locale }: { locale: Locale }) {
  return (
    <section className="filament" aria-labelledby="filament-title">
      <h2 id="filament-title" className="filament-title">{t("filamentTitle", locale)}</h2>
      <ul className="filament-strips">
        {COLOR_GROUP.options.map((o) => (
          <li key={o.id} style={{ backgroundColor: o.swatch }} data-color={o.id}>
            <span>{o.name[locale]}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
