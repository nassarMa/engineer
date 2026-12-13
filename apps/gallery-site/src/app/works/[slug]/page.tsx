import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Turntable } from "@/components/work/Turntable";
import { AddButton } from "@/components/work/AddButton";
import { WallView } from "@/components/work/WallView";
import { Closer } from "@/components/work/Closer";
import { Dabs } from "@/components/ui/Dabs";
import { ThemeVars } from "@/components/ui/ThemeVars";
import { artist } from "@/data/artist";
import { paintingBySlug, paintings, paintingSrc } from "@/data/paintings";
import { formatMoney } from "@/lib/money";
import { askMessage } from "@/lib/inquiry";
import { whatsappLink } from "@/lib/whatsapp";
import { t } from "@/content/en";

const money = { currency: artist.currency, locale: artist.locale };

type Params = Promise<{ slug: string }>;

export function generateStaticParams() {
  return paintings.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const p = paintingBySlug((await params).slug);
  if (!p) return {};
  return {
    title: p.title,
    description: `${p.line}. ${p.medium}, ${t.work.dims(p.size.w, p.size.h)}.`,
    openGraph: { images: [{ url: paintingSrc(p) }] },
  };
}

export default async function WorkPage({ params }: { params: Params }) {
  const { slug } = await params;
  const painting = paintingBySlug(slug);
  if (!painting) notFound();
  const index = paintings.indexOf(painting);
  const prev = paintings[(index - 1 + paintings.length) % paintings.length];
  const next = paintings[(index + 1) % paintings.length];
  const room = { "--wall": painting.wall, "--fg": painting.fg } as React.CSSProperties;

  return (
    <article>
      <ThemeVars fg={painting.fg} bg={painting.wall} />

      <section className="work-wall" style={room}>
        <div className="wrap work-top">
          <Turntable painting={painting} />
          <div className="work-label">
            <p className="flex items-center gap-4 t-small">
              <Dabs colors={painting.palette} />
              <Link href="/works" className="link muted">
                {t.work.back}
              </Link>
            </p>
            <h1 className="display t-room mt-5">{painting.title}</h1>
            <p className="t-lede mt-5 max-w-[32ch]">{painting.line}</p>
            <p className="mt-6 flex flex-wrap items-baseline gap-x-5 gap-y-1">
              <span className="t-item display tabular">{formatMoney(painting.price, money)}</span>
              <span className="t-small muted tabular">{t.work.dims(painting.size.w, painting.size.h)}</span>
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <AddButton painting={painting} />
              <a
                className="btn btn-quiet"
                href={whatsappLink(artist.whatsappNumber, askMessage(painting, artist.studio))}
                target="_blank"
                rel="noreferrer"
              >
                {t.work.ask}
              </a>
            </div>
          </div>
        </div>
      </section>

      <section className="wrap section">
        <div className="grid gap-x-10 gap-y-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <p className="t-lede max-w-[40ch]">{painting.story}</p>
            <dl className="facts mt-8">
              <div className="contents">
                <dt>{t.work.factMedium}</dt>
                <dd>{painting.medium}</dd>
              </div>
              <div className="contents">
                <dt>{t.work.factSize}</dt>
                <dd className="tabular">{t.work.dims(painting.size.w, painting.size.h)}</dd>
              </div>
              {painting.year ? (
                <div className="contents">
                  <dt>{t.work.factYear}</dt>
                  <dd className="tabular">{painting.year}</dd>
                </div>
              ) : null}
              <div className="contents">
                <dt>{t.work.factSigned}</dt>
                <dd>{t.work.factSignedValue}</dd>
              </div>
              <div className="contents">
                <dt>{t.work.factHanging}</dt>
                <dd>{t.work.factHangingValue}</dd>
              </div>
              <div className="contents">
                <dt>{t.work.factStatus}</dt>
                <dd>{t.work[painting.status]}</dd>
              </div>
            </dl>
          </div>
          <div className="lg:col-span-6 lg:col-start-7">
            <h2 className="display t-item mb-5">{t.work.onWall}</h2>
            <WallView painting={painting} />
          </div>
        </div>
      </section>

      <section className="wrap section pt-0!">
        <h2 className="display t-section mb-10">{t.work.closer}</h2>
        <Closer painting={painting} />
      </section>

      <nav className="doors" aria-label="More rooms">
        {[
          { p: prev, label: t.work.prev },
          { p: next, label: t.work.next },
        ].map(({ p, label }) => (
          <Link key={label} href={`/works/${p.slug}`} className="door" style={{ "--wall": p.wall, "--fg": p.fg } as React.CSSProperties}>
            <span className="t-small door-label">{label}</span>
            <span className="display t-section">{p.title}</span>
            <Dabs colors={p.palette} className="mt-5" />
          </Link>
        ))}
      </nav>
    </article>
  );
}
