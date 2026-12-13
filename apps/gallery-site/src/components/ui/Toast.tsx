"use client";

import { useCollection } from "@/store/collection-store";

export function Toast() {
  const toast = useCollection((s) => s.toast);
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-6 z-[60] flex justify-center px-4" aria-live="polite">
      {toast ? (
        <p
          key={toast.id}
          className="pointer-events-auto rounded-sm border border-hairline bg-ink-800/95 px-4 py-3 text-sm text-bone-50 shadow-2xl backdrop-blur"
        >
          {toast.text}
        </p>
      ) : null}
    </div>
  );
}
