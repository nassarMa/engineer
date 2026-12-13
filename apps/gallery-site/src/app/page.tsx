import Image from "next/image";
import Link from "next/link";
import { Hall } from "@/components/hall/Hall";
import { Reveal } from "@/components/ui/Reveal";
import { artist } from "@/data/artist";
import { paintings, paintingSrc } from "@/data/paintings";
import { t } from "@/content/en";

export default function HomePage() {
  const detail = paintings[1];
  return (
    <>
      <Hall />

      <Reveal as="section" className="container-x relative py-24 md:py-36 noise" stagger={0.1}>
        <div className="grid gap-12 md:grid-cols-12 md:items-center" id="about">
          <div className="md:col-span-5">
            <p className="eyebrow mb-5" data-reveal>
              {t.about.eyebrow}
            </p>
            <h2 className="display text-title" data-reveal>
              {t.about.title}
            </h2>
            {artist.about.map((para) => (
              <p key={para} className="text-lede mt-6 text-muted" data-reveal>
                {para}
              </p>
            ))}
            <Link href="/works" className="btn btn-outline mt-9" data-reveal>
              {t.hero.viewAll}
            </Link>
          </div>
          <div className="md:col-span-6 md:col-start-7" data-reveal>
            <div className="relative overflow-hidden">
              <Image
                src={paintingSrc(detail)}
                alt={`Detail of ${detail.title}`}
                width={2000}
                height={Math.round(2000 / detail.ratio)}
                sizes="(min-width: 768px) 50vw, 100vw"
                className="h-auto w-full scale-[1.6] origin-[30%_40%]"
              />
            </div>
            <p className="mt-3 text-xs text-faint">Detail, {detail.title}</p>
          </div>
        </div>
      </Reveal>

      <Reveal as="section" className="hairline-t container-x py-20 md:py-28">
        <dl className="grid gap-10 md:grid-cols-3">
          {[
            ["Originals", `${paintings.length} works, each sold once. No prints, no editions.`],
            ["Delivery", `${artist.delivery.local} ${artist.delivery.abroad}`],
            ["Payment", artist.delivery.payment],
          ].map(([k, v]) => (
            <div key={k} data-reveal>
              <dt className="eyebrow mb-3">{k}</dt>
              <dd className="text-muted">{v}</dd>
            </div>
          ))}
        </dl>
      </Reveal>
    </>
  );
}
