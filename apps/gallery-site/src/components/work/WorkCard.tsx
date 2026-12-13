"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef } from "react";
import type { Painting } from "@/lib/types";
import { paintingSrc } from "@/data/paintings";
import { artist } from "@/data/artist";
import { formatMoney } from "@/lib/money";
import { t } from "@/content/en";

const money = { currency: artist.currency, locale: artist.locale };

/** Grid card that tilts toward the pointer, like a canvas lifted off the wall. */
export function WorkCard({ painting, priority = false }: { painting: Painting; priority?: boolean }) {
  const frame = useRef<HTMLDivElement>(null);

  const onMove = (e: React.PointerEvent<HTMLAnchorElement>) => {
    const el = frame.current;
    if (!el || e.pointerType === "touch") return;
    const r = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    el.style.transform = `rotateY(${x * 14}deg) rotateX(${-y * 14}deg) translateZ(12px)`;
  };
  const onLeave = () => {
    const el = frame.current;
    if (el) el.style.transform = "";
  };

  return (
    <Link
      href={`/works/${painting.slug}`}
      className="work-card group"
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      aria-label={`${painting.title}, ${formatMoney(painting.price, money)}`}
    >
      <div className="work-card-frame" ref={frame}>
        <Image
          src={paintingSrc(painting, "sm")}
          alt={`${painting.title}, ${painting.medium}`}
          width={640}
          height={Math.round(640 / painting.ratio)}
          sizes="(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 92vw"
          priority={priority}
          className="block h-auto w-full"
        />
        <span className="work-card-sheen" />
      </div>
      <div className="mt-4 flex items-baseline justify-between gap-4">
        <span>
          <span className="display block text-[26px] leading-tight">{painting.title}</span>
          <span className="mt-1 block text-sm text-faint">
            {t.work.dims(painting.size.w, painting.size.h)}
            {painting.year ? ` · ${painting.year}` : ""}
          </span>
        </span>
        <span className="tabular text-sm text-muted">
          {painting.status === "available" ? formatMoney(painting.price, money) : t.work[painting.status]}
        </span>
      </div>
    </Link>
  );
}
