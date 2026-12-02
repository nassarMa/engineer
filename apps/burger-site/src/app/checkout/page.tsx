import type { Metadata } from "next";
import { Checkout } from "@/components/checkout/Checkout";
import { t } from "@/content/en";

export const metadata: Metadata = { title: t.checkout.title };

export default function CheckoutPage() {
  return <Checkout />;
}
