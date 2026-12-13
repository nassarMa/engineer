import type { Metadata } from "next";
import { CollectionView } from "@/components/collection/CollectionView";
import { t } from "@/content/en";

export const metadata: Metadata = { title: t.collection.title };

export default function CollectionPage() {
  return (
    <div className="container-x pt-[calc(var(--nav-h)+40px)] pb-24">
      <CollectionView />
    </div>
  );
}
