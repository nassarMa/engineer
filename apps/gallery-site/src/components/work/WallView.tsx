import Image from "next/image";
import type { Painting } from "@/lib/types";
import { paintingSrc } from "@/data/paintings";
import { t } from "@/content/en";

/**
 * The painting drawn to scale on a 300 cm wide wall above a 210 cm sofa, so
 * its real size is clear before anyone measures a room.
 */
export function WallView({ painting }: { painting: Painting }) {
  const sofa = painting.palette[0];
  return (
    <figure>
      <div className="wallview" style={{ "--w": painting.size.w, "--sofa": sofa } as React.CSSProperties}>
        <div className="wallview-art">
          <Image
            src={paintingSrc(painting, "sm")}
            alt={`${painting.title} hanging above a sofa, to scale`}
            width={800}
            height={Math.round(800 / painting.ratio)}
            sizes="(max-width: 1023px) 40vw, 22vw"
          />
        </div>
        <svg className="wallview-sofa" viewBox="0 0 210 80" aria-hidden="true">
          <rect x="6" y="72" width="5" height="8" rx="1" fill="#2a2420" />
          <rect x="199" y="72" width="5" height="8" rx="1" fill="#2a2420" />
          <rect x="14" y="2" width="182" height="46" rx="9" fill="var(--sofa)" />
          <rect x="14" y="2" width="182" height="46" rx="9" fill="#000" opacity="0.16" />
          <rect x="0" y="24" width="24" height="50" rx="9" fill="var(--sofa)" />
          <rect x="186" y="24" width="24" height="50" rx="9" fill="var(--sofa)" />
          <rect x="0" y="24" width="24" height="50" rx="9" fill="#000" opacity="0.08" />
          <rect x="186" y="24" width="24" height="50" rx="9" fill="#000" opacity="0.08" />
          <rect x="22" y="40" width="83" height="24" rx="7" fill="var(--sofa)" />
          <rect x="105" y="40" width="83" height="24" rx="7" fill="var(--sofa)" />
          <rect x="22" y="40" width="83" height="24" rx="7" fill="#fff" opacity="0.1" />
          <rect x="105" y="40" width="83" height="24" rx="7" fill="#fff" opacity="0.06" />
          <rect x="18" y="60" width="174" height="14" rx="5" fill="var(--sofa)" />
          <rect x="18" y="60" width="174" height="14" rx="5" fill="#000" opacity="0.22" />
        </svg>
        <p className="wallview-rule">
          <span>{t.work.sofa}</span>
        </p>
      </div>
      <figcaption className="t-small muted mt-3 tabular">{t.work.onWallNote(painting.size.w, painting.size.h)}</figcaption>
    </figure>
  );
}
