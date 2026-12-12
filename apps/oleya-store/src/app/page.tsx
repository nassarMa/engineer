import { HomePage } from "@/components/HomePage";
import { PreviewApp } from "@/components/PreviewApp";
import { Shell } from "@/components/Shell";
import { PREVIEW } from "@/lib/preview";
import { DEFAULT_LOCALE } from "@/lib/i18n";

export default function Root() {
  if (PREVIEW) return <PreviewApp />;
  return (
    <Shell locale={DEFAULT_LOCALE}>
      <HomePage locale={DEFAULT_LOCALE} />
    </Shell>
  );
}
