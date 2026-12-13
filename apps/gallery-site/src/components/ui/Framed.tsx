import Image from "next/image";
import type { Painting } from "@/lib/types";
import { paintingSrc } from "@/data/paintings";

/** A painting in the CSS twin of the oak frame. */
export function Framed({ painting, sizes, priority = false, alt }: { painting: Painting; sizes: string; priority?: boolean; alt?: string }) {
  const w = 800;
  return (
    <span className="framed">
      <Image
        src={paintingSrc(painting, "sm")}
        alt={alt ?? `${painting.title}, ${painting.medium.toLowerCase()}`}
        width={w}
        height={Math.round(w / painting.ratio)}
        sizes={sizes}
        priority={priority}
      />
    </span>
  );
}
