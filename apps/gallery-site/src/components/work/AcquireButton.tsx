"use client";

import type { Painting } from "@/lib/types";
import { useCollection } from "@/store/collection-store";
import { t } from "@/content/en";

export function AcquireButton({ painting }: { painting: Painting }) {
  const inCollection = useCollection((s) => s.slugs.includes(painting.slug));
  const hydrated = useCollection((s) => s.hydrated);
  const add = useCollection((s) => s.add);
  const remove = useCollection((s) => s.remove);
  const showToast = useCollection((s) => s.showToast);

  if (painting.status !== "available") {
    return (
      <button type="button" className="btn btn-outline" disabled>
        {t.work[painting.status]}
      </button>
    );
  }
  if (hydrated && inCollection) {
    return (
      <button
        type="button"
        className="btn btn-outline"
        onClick={() => {
          remove(painting.slug);
          showToast(t.work.removed(painting.title));
        }}
      >
        <span className="text-gilt-400">✓</span> {t.work.inCollection}
      </button>
    );
  }
  return (
    <button
      type="button"
      className="btn btn-primary"
      onClick={() => {
        add(painting.slug);
        showToast(t.work.added(painting.title));
      }}
    >
      {t.work.acquire}
    </button>
  );
}
