import type { Painting } from "@/lib/types";
import { paintingSrc } from "@/data/paintings";

/** Three places on the canvas, enlarged, each with a line about how it was painted. */
export function Closer({ painting }: { painting: Painting }) {
  return (
    <ul className="grid gap-x-6 gap-y-10 md:grid-cols-3">
      {painting.details.map((d) => (
        <li key={d.caption}>
          <div
            className="closer"
            role="img"
            aria-label={`Detail of ${painting.title}: ${d.caption}`}
            style={{ backgroundImage: `url(${paintingSrc(painting)})`, backgroundPosition: `${d.x}% ${d.y}%` }}
          />
          <p className="mt-3">{d.caption}</p>
        </li>
      ))}
    </ul>
  );
}
