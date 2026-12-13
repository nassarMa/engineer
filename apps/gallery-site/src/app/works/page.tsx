import type { Metadata } from "next";
import { WorkCard } from "@/components/work/WorkCard";
import { Reveal } from "@/components/ui/Reveal";
import { paintings } from "@/data/paintings";
import { t } from "@/content/en";

export const metadata: Metadata = { title: t.works.title };

export default function WorksPage() {
  return (
    <div className="container-x pt-[calc(var(--nav-h)+40px)] pb-24">
      <Reveal className="mb-12 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow mb-4" data-reveal>
            {t.works.count(paintings.length)}
          </p>
          <h1 className="display text-title" data-reveal>
            {t.works.title}
          </h1>
        </div>
        <p className="max-w-[36ch] text-muted" data-reveal>
          {t.works.lede}
        </p>
      </Reveal>
      <Reveal className="grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3" stagger={0.06}>
        {paintings.map((p, i) => (
          <div key={p.slug} data-reveal>
            <WorkCard painting={p} priority={i < 3} />
          </div>
        ))}
      </Reveal>
    </div>
  );
}
