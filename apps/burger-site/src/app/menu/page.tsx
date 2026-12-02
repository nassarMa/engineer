import type { Metadata } from "next";
import { Footer } from "@/components/Footer";
import { MenuBrowser } from "@/components/menu/MenuBrowser";
import { t } from "@/content/en";

export const metadata: Metadata = { title: t.menu.title };

export default function MenuPage() {
  return (
    <>
      <MenuBrowser />
      <Footer />
    </>
  );
}
