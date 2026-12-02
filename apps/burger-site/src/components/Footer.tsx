import Link from "next/link";
import { products } from "@/data/menu";
import { restaurant } from "@/data/restaurant";
import { t } from "@/content/en";

export function Footer() {
  const credits = Array.from(new Map(products.map((p) => [p.image.credit?.name, p.image.credit])).values()).filter(Boolean) as NonNullable<
    (typeof products)[number]["image"]["credit"]
  >[];
  return (
    <footer className="border-t border-hairline bg-char-950 py-12 text-cream-50">
      <div className="container-x grid gap-10 md:grid-cols-[2fr_1fr_1fr]">
        <div>
          <p className="display text-[44px] leading-none">{restaurant.name}</p>
          <p className="mt-3 max-w-[40ch] text-sm text-muted">{restaurant.blurb}</p>
        </div>
        <nav aria-label="Footer">
          <ul className="flex flex-col gap-2 text-sm">
            <li>
              <Link href="/menu" className="hover:underline">
                {t.nav.menu}
              </Link>
            </li>
            <li>
              <Link href="/#story" className="hover:underline">
                {t.nav.story}
              </Link>
            </li>
            <li>
              <Link href="/#visit" className="hover:underline">
                {t.nav.visit}
              </Link>
            </li>
            <li>
              <Link href="/checkout" className="hover:underline">
                {t.cart.checkout}
              </Link>
            </li>
          </ul>
        </nav>
        <div className="text-sm">
          <p className="text-faint">{t.footer.credits}</p>
          <ul className="mt-2 flex flex-col gap-1">
            {credits.map((c) => (
              <li key={c.name}>
                <a href={c.url} target="_blank" rel="noreferrer" className="hover:underline">
                  {c.name}
                </a>{" "}
                <span className="text-faint">({c.license})</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="container-x mt-10 border-t border-hairline pt-6 text-xs text-faint">
        <p>{t.footer.demo}</p>
      </div>
    </footer>
  );
}
