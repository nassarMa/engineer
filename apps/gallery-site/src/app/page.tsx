import Link from "next/link";
import { Journey } from "@/components/journey/Journey";
import { ScaleWall } from "@/components/work/ScaleWall";
import { artist } from "@/data/artist";
import { paintings, paintingSrc } from "@/data/paintings";
import { t } from "@/content/en";

/** One enlarged detail from three different paintings, for the About section. */
const surfaces = [
  { slug: "shore-runner", detail: 1 },
  { slug: "under-the-milky-way", detail: 1 },
  { slug: "mirror-swans", detail: 1 },
];

export default function Home() {
  return (
    <>
      <Journey />

      <section className="wrap section" aria-labelledby="wall-title">
        <header className="section-head">
          <h2 id="wall-title" className="display t-section">
            {t.works.title}
          </h2>
          <p className="t-lede muted max-w-[44ch]">{t.works.lede}</p>
        </header>
        <ScaleWall />
      </section>

      <section id="buying" className="wrap section section-tint" aria-labelledby="buying-title">
        <header className="section-head">
          <h2 id="buying-title" className="display t-section">
            {t.buying.title}
          </h2>
          <Link href="/selection" className="btn btn-quiet justify-self-start md:justify-self-end">
            {t.buying.cta}
          </Link>
        </header>
        <ol className="steps">
          {artist.buying.map((step, i) => (
            <li key={step.title}>
              <span className="display steps-n tabular" aria-hidden="true">
                {i + 1}
              </span>
              <h3 className="display t-item mt-4">{step.title}</h3>
              <p className="muted mt-2 max-w-[34ch]">{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section id="about" className="wrap section" aria-labelledby="about-title">
        <div className="grid gap-x-10 gap-y-8 lg:grid-cols-12">
          <h2 id="about-title" className="display t-section lg:col-span-6">
            {t.about.title}
          </h2>
          <div className="lg:col-span-6">
            {artist.about.map((para) => (
              <p key={para} className="t-lede mb-5 max-w-[52ch]">
                {para}
              </p>
            ))}
            <dl className="facts mt-8 max-w-[560px]">
              {t.about.facts.map(([k, v]) => (
                <div key={k} className="contents">
                  <dt>{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
        <h3 className="t-item display mt-20 mb-6">{t.about.surface}</h3>
        <ul className="grid gap-x-6 gap-y-10 md:grid-cols-3">
          {surfaces.map(({ slug, detail }) => {
            const p = paintings.find((x) => x.slug === slug);
            if (!p) return null;
            const d = p.details[detail];
            return (
              <li key={slug}>
                <Link href={`/works/${p.slug}`} className="block">
                  <div
                    className="closer"
                    role="img"
                    aria-label={`Detail of ${p.title}: ${d.caption}`}
                    style={{ backgroundImage: `url(${paintingSrc(p)})`, backgroundPosition: `${d.x}% ${d.y}%` }}
                  />
                  <span className="mt-3 block">{d.caption}</span>
                  <span className="t-small muted block">{p.title}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
    </>
  );
}
