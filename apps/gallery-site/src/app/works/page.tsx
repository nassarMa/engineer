import type { Metadata } from "next";
import Link from "next/link";
import { ScaleWall } from "@/components/work/ScaleWall";
import { Dabs } from "@/components/ui/Dabs";
import { artist } from "@/data/artist";
import { paintings } from "@/data/paintings";
import { formatMoney } from "@/lib/money";
import { t } from "@/content/en";

export const metadata: Metadata = { title: t.works.pageTitle, description: t.works.lede };

const money = { currency: artist.currency, locale: artist.locale };

export default function WorksPage() {
  return (
    <div className="wrap page">
      <header className="section-head">
        <h1 className="display t-section">{t.works.title}</h1>
        <p className="t-lede muted max-w-[44ch]">{t.works.lede}</p>
      </header>
      <ScaleWall />

      <h2 className="display t-item mt-24 mb-4">{t.works.list}</h2>
      <ul className="pricelist">
        {paintings.map((p) => (
          <li key={p.slug}>
            <Link href={`/works/${p.slug}`} className="pricelist-row">
              <Dabs colors={p.palette} />
              <span className="pricelist-title">{p.title}</span>
              <span className="muted max-md:hidden">{p.medium}</span>
              <span className="muted tabular">{t.work.dims(p.size.w, p.size.h)}</span>
              <span className="tabular text-end">{p.status === "available" ? formatMoney(p.price, money) : t.work[p.status]}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
