"use client";

import type { Painting } from "@/lib/types";
import { useCollection } from "@/store/collection-store";
import { t } from "@/content/en";

/** Adds a painting to the selection, or takes it out again. Each exists once, so there is no quantity. */
export function AddButton({ painting, quiet = false }: { painting: Painting; quiet?: boolean }) {
  const chosen = useCollection((s) => s.hydrated && s.slugs.includes(painting.slug));
  const add = useCollection((s) => s.add);
  const remove = useCollection((s) => s.remove);
  const showToast = useCollection((s) => s.showToast);

  if (painting.status !== "available") {
    return (
      <button type="button" className="btn btn-quiet" disabled>
        {t.work[painting.status]}
      </button>
    );
  }
  return (
    <button
      type="button"
      className={`btn ${quiet || chosen ? "btn-quiet" : ""}`}
      aria-pressed={chosen}
      onClick={() => {
        if (chosen) {
          remove(painting.slug);
          showToast(t.work.toastRemoved(painting.title));
        } else {
          add(painting.slug);
          showToast(t.work.toastAdded(painting.title));
        }
      }}
    >
      {chosen ? (
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <path d="M3 8.5l3.2 3.2L13 4.8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      ) : null}
      {chosen ? t.work.added : t.work.add}
    </button>
  );
}
