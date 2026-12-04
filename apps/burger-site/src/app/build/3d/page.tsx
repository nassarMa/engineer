import type { Metadata } from "next";
import { Builder } from "@/components/builder/Builder";
import { t } from "@/content/en";

export const metadata: Metadata = { title: t.builder.title };

export default function BuildPage() {
  return <Builder engine="3d" />;
}
