import type { Metadata } from "next";
import { SelectionView } from "@/components/selection/SelectionView";
import { t } from "@/content/en";

export const metadata: Metadata = { title: t.selection.title };

export default function SelectionPage() {
  return (
    <div className="wrap page">
      <SelectionView />
    </div>
  );
}
