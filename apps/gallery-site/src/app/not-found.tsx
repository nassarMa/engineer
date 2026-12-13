import Link from "next/link";
import { t } from "@/content/en";

export default function NotFound() {
  return (
    <div className="wrap page flex min-h-[80svh] flex-col items-start justify-center">
      <h1 className="display t-section max-w-[14ch]">{t.notFound.title}</h1>
      <p className="t-lede muted mt-5 max-w-[40ch]">{t.notFound.lede}</p>
      <Link href="/works" className="btn mt-8">
        {t.hero.primary}
      </Link>
    </div>
  );
}
