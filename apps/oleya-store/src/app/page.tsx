import { HomePage } from "@/components/HomePage";
import { PreviewApp } from "@/components/PreviewApp";
import { Shell } from "@/components/Shell";
import { PREVIEW } from "@/lib/preview";

export default function Root() {
  if (PREVIEW) return <PreviewApp />;
  return (
    <Shell locale="he">
      <HomePage locale="he" />
    </Shell>
  );
}
