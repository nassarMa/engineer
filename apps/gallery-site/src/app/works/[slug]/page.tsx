import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Turntable } from "@/components/work/Turntable";
import { AcquireButton } from "@/components/work/AcquireButton";
import { Reveal } from "@/components/ui/Reveal";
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
    description: `${p.line} ${p.medium}, ${t.work.dims(p.size.w, p.size.h)}.`,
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

  return (
    <article className="md:grid md:min-h-svh md:grid-cols-12">
      <div className="relative bg-ink-950 pt-(--nav-h) md:col-span-7 md:h-svh md:sticky md:top-0">
        <Turntable painting={painting} />
      </div>

      <Reveal
        as="div"
        className="container-x flex flex-col justify-center py-12 md:col-span-5 md:min-h-svh md:py-[calc(var(--nav-h)+32px)]"
        stagger={0.07}
      >
        <p className="eyebrow mb-5" data-reveal>
          <Link href="/works" className="hover:text-bone-50">
            {t.work.back}
          </Link>
          <span className="mx-3">/</span>
          {t.hall.of(index + 1, paintings.length)}
        </p>
        <h1 className="display text-title" data-reveal>
          {painting.title}
        </h1>
        <p className="mt-3 text-muted" data-reveal>
          {painting.medium}
          {painting.year ? `, ${painting.year}` : ""}
        </p>
        <p className="text-lede mt-7 text-muted" data-reveal>
          {painting.story}
        </p>

        <dl className="mt-9 grid grid-cols-2 gap-x-6 gap-y-5 text-sm" data-reveal>
          <div>
            <dt className="eyebrow mb-1">Size</dt>
            <dd>{t.work.dims(painting.size.w, painting.size.h)}</dd>
          </div>
          <div>
            <dt className="eyebrow mb-1">Status</dt>
            <dd>
              <span className="status-pill" data-status={painting.status}>
                {t.work[painting.status]}
              </span>
            </dd>
          </div>
          <div>
            <dt className="eyebrow mb-1">Edition</dt>
            <dd>{t.work.original}</dd>
          </div>
          <div>
            <dt className="eyebrow mb-1">Presentation</dt>
            <dd>{t.work.unframed}</dd>
          </div>
        </dl>

        <div className="mt-9 flex items-center gap-2" data-reveal aria-label="Palette">
          {painting.palette.map((c) => (
            <span key={c} className="h-6 w-6 rounded-full border border-hairline" style={{ background: c }} />
          ))}
        </div>

        <div className="mt-10 flex flex-wrap items-center gap-4" data-reveal>
          <span className="display text-[34px] tabular">{formatMoney(painting.price, money)}</span>
          <AcquireButton painting={painting} />
          <a
            className="btn btn-ghost"
            href={whatsappLink(artist.whatsappNumber, askMessage(painting, artist.studio))}
            target="_blank"
            rel="noreferrer"
          >
            {t.work.ask}
          </a>
        </div>

        <nav className="hairline-t mt-12 flex justify-between pt-6 text-sm" aria-label="Neighbouring works" data-reveal>
          <Link href={`/works/${prev.slug}`} className="text-muted hover:text-bone-50">
            ← {prev.title}
          </Link>
          <Link href={`/works/${next.slug}`} className="text-muted hover:text-bone-50">
            {next.title} →
          </Link>
        </nav>
      </Reveal>
    </article>
  );
}
