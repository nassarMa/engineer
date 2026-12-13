import Link from "next/link";
import { t } from "@/content/en";

export default function NotFound() {
  return (
    <div className="container-x flex min-h-svh flex-col items-start justify-center">
      <p className="eyebrow mb-4">404</p>
      <h1 className="display text-title">Not on these walls.</h1>
      <Link href="/works" className="btn btn-outline mt-8">
        {t.hero.viewAll}
      </Link>
    </div>
  );
}
