import Link from "next/link";
import { t } from "@/content/en";

export default function NotFound() {
  return (
    <div className="container-x flex min-h-screen flex-col items-start justify-center gap-6 pt-[var(--nav-h)]">
      <h1 className="display text-hero text-cream-50">Not on the menu</h1>
      <p className="max-w-[40ch] text-muted">That page does not exist. The burgers do.</p>
      <Link href="/menu" className="btn btn-primary">
        {t.nav.menu}
      </Link>
    </div>
  );
}
