import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductDetail } from "@/components/ProductDetail";
import { PRODUCTS, productBySlug } from "@/lib/catalog";
import { LOCALES, isLocale } from "@/lib/i18n";

export const dynamicParams = false;
export function generateStaticParams() {
  return LOCALES.flatMap((locale) => PRODUCTS.map((p) => ({ locale, slug: p.slug })));
}

type Params = { params: Promise<{ locale: string; slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { locale, slug } = await params;
  const product = productBySlug(slug);
  if (!product || !isLocale(locale)) return {};
  return { title: `${product.name[locale]} · Oleya Studio`, description: product.short[locale] };
}

export default async function ProductPage({ params }: Params) {
  const { locale, slug } = await params;
  const product = productBySlug(slug);
  if (!product || !isLocale(locale)) notFound();
  return <ProductDetail product={product} locale={locale} />;
}
