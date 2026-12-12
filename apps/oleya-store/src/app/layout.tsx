import type { Metadata, Viewport } from "next";
import { Assistant, Bodoni_Moda, Frank_Ruhl_Libre, IBM_Plex_Sans_Arabic, Jost, Noto_Naskh_Arabic } from "next/font/google";
import { CartProvider } from "@/components/CartProvider";
import "./globals.css";

const bodoni = Bodoni_Moda({ subsets: ["latin"], variable: "--f-bodoni", display: "swap" });
const jost = Jost({ subsets: ["latin"], variable: "--f-jost", display: "swap" });
const frank = Frank_Ruhl_Libre({ subsets: ["hebrew", "latin"], variable: "--f-he-display", display: "swap" });
const assistant = Assistant({ subsets: ["hebrew", "latin"], variable: "--f-he-text", display: "swap" });
const naskh = Noto_Naskh_Arabic({ subsets: ["arabic"], variable: "--f-ar-display", display: "swap" });
const plexAr = IBM_Plex_Sans_Arabic({ subsets: ["arabic"], weight: ["400", "500", "600"], variable: "--f-ar-text", display: "swap" });

export const metadata: Metadata = {
  title: "Oleya Studio",
  description: "פריטי עיצוב וסידור לבית בהדפסת תלת מימד · قطع تصميم وتنظيم للبيت بطباعة ثلاثية الأبعاد",
};

export const viewport: Viewport = { themeColor: "#ECDFD6" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const fonts = [bodoni, jost, frank, assistant, naskh, plexAr].map((f) => f.variable).join(" ");
  return (
    <html lang="he" dir="rtl" className={fonts}>
      <body>
        <CartProvider>{children}</CartProvider>
      </body>
    </html>
  );
}
