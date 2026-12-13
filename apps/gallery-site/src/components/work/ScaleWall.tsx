import Link from "next/link";
import { paintings } from "@/data/paintings";
import { artist } from "@/data/artist";
import { formatMoney } from "@/lib/money";
import { Framed } from "@/components/ui/Framed";
import { t } from "@/content/en";

const money = { currency: artist.currency, locale: artist.locale };

/** Hanging order for the wall: tall canvases at the ends, wide ones between. */
const order = ["the-golden-dome", "shore-runner", "mirror-swans", "under-the-milky-way", "tide-over-stone", "held-together"];

/** All six on one wall, each as wide as its real width in centimetres. */
export function ScaleWall() {
  const hung = order.map((slug) => paintings.find((p) => p.slug === slug)).filter((p) => p !== undefined);
  return (
    <ul className="scale-wall">
      {hung.map((p) => (
        <li key={p.slug} className="scale-wall-item" style={{ "--cm": p.size.w } as React.CSSProperties}>
          <Link href={`/works/${p.slug}`} className="block">
            <Framed painting={p} sizes="(max-width: 700px) 80vw, 30vw" />
            <span className="mt-4 block t-item display">{p.title}</span>
          </Link>
          <p className="t-small muted mt-1 tabular">
            {t.work.dims(p.size.w, p.size.h)}
            <span className="mx-2" aria-hidden="true">
              /
            </span>
            {p.status === "available" ? formatMoney(p.price, money) : t.work[p.status]}
          </p>
        </li>
      ))}
    </ul>
  );
}
