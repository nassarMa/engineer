"use client";

import { useCollection } from "@/store/collection-store";

export function Toast() {
  const toast = useCollection((s) => s.toast);
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-6 z-[70] flex justify-center px-4" aria-live="polite">
      {toast ? (
        <p key={toast.id} className="toast pointer-events-auto">
          {toast.text}
        </p>
      ) : null}
    </div>
  );
}
