import Link from "next/link";
import { artist } from "@/data/artist";
import { paintings } from "@/data/paintings";
import { t } from "@/content/en";
import { whatsappLink } from "@/lib/whatsapp";

export function Footer() {
  const year = 2026;
  return (
    <footer className="footer wrap">
      <div className="grid gap-10 md:grid-cols-12">
        <div className="md:col-span-6">
          <p className="display t-section">{artist.studio}</p>
          <p className="t-lede muted mt-4 max-w-[30ch]">{artist.tagline}</p>
        </div>
        <ul className="grid content-start gap-2 md:col-span-3">
          {paintings.map((p) => (
            <li key={p.slug}>
              <Link className="link" href={`/works/${p.slug}`}>
                {p.title}
              </Link>
            </li>
          ))}
        </ul>
        <ul className="grid content-start gap-2 md:col-span-3">
          <li>
            <a className="link" href={whatsappLink(artist.whatsappNumber, `Hello ${artist.studio}`)} target="_blank" rel="noreferrer">
              {t.footer.whatsapp}
            </a>
          </li>
          {artist.email ? (
            <li>
              <a className="link" href={`mailto:${artist.email}`}>
                {t.footer.email}
              </a>
            </li>
          ) : null}
          {artist.instagram ? (
            <li>
              <a className="link" href={artist.instagram} target="_blank" rel="noreferrer">
                {t.footer.instagram}
              </a>
            </li>
          ) : null}
          <li>
            <Link className="link" href="/selection">
              {t.nav.selection}
            </Link>
          </li>
        </ul>
      </div>
      <p className="t-small muted mt-14">{t.footer.rights(year, artist.studio)}</p>
    </footer>
  );
}
