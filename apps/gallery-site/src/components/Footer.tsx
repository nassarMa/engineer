import { artist } from "@/data/artist";
import { t } from "@/content/en";
import { whatsappLink } from "@/lib/whatsapp";

export function Footer() {
  const year = 2026;
  return (
    <footer className="hairline-t container-x py-10 text-sm text-faint" id="contact">
      <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="display text-[28px] text-bone-50">
            {artist.studio}
            <span className="text-gilt-400">.</span>
          </p>
          <p className="mt-2 max-w-[48ch]">{artist.tagline}</p>
        </div>
        <ul className="flex flex-wrap gap-x-6 gap-y-2">
          <li>
            <a className="hover:text-bone-50" href={whatsappLink(artist.whatsappNumber, `Hello ${artist.studio}`)} target="_blank" rel="noreferrer">
              {t.footer.whatsapp}
            </a>
          </li>
          {artist.email ? (
            <li>
              <a className="hover:text-bone-50" href={`mailto:${artist.email}`}>
                {t.footer.email}
              </a>
            </li>
          ) : null}
          {artist.instagram ? (
            <li>
              <a className="hover:text-bone-50" href={artist.instagram} target="_blank" rel="noreferrer">
                {t.footer.instagram}
              </a>
            </li>
          ) : null}
        </ul>
      </div>
      <p className="mt-8 text-xs">{t.footer.rights(year, artist.studio)}</p>
    </footer>
  );
}
