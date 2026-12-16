import type { Metadata, Viewport } from "next";
import { Aref_Ruqaa, Assistant, Bodoni_Moda, El_Messiri, Frank_Ruhl_Libre, IBM_Plex_Sans_Arabic, Jost } from "next/font/google";
import { CartProvider } from "@/components/CartProvider";
import "./globals.css";

const bodoni = Bodoni_Moda({ subsets: ["latin"], variable: "--f-bodoni", display: "swap" });
const jost = Jost({ subsets: ["latin"], variable: "--f-jost", display: "swap" });
const frank = Frank_Ruhl_Libre({ subsets: ["hebrew", "latin"], variable: "--f-he-display", display: "swap" });
const assistant = Assistant({ subsets: ["hebrew", "latin"], variable: "--f-he-text", display: "swap" });
const messiri = El_Messiri({ subsets: ["arabic"], variable: "--f-ar-display", display: "swap" });
// The name studio's calligraphy keychain preview.
const ruqaa = Aref_Ruqaa({ subsets: ["arabic"], weight: ["700"], variable: "--f-ar-script", display: "swap" });
const plexAr = IBM_Plex_Sans_Arabic({ subsets: ["arabic"], weight: ["400", "500", "600"], variable: "--f-ar-text", display: "swap" });

export const metadata: Metadata = {
  title: "Oleya Studio",
  description: "قطع تصميم وتنظيم للبيت بطباعة ثلاثية الأبعاد · פריטי עיצוב וסידור לבית בהדפסת תלת מימד",
};

const MOTION_SCRIPT =
  "try{if(matchMedia('(prefers-reduced-motion: no-preference)').matches)document.documentElement.classList.add('motion')}catch(e){}";

export const viewport: Viewport = { themeColor: "#1D1816" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const fonts = [bodoni, jost, frank, assistant, messiri, ruqaa, plexAr].map((f) => f.variable).join(" ");
  return (
    <html lang="ar" dir="rtl" className={fonts} data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        {/* Marks motion before first paint, so the scroll hero never shows its still layout first. */}
        <script dangerouslySetInnerHTML={{ __html: MOTION_SCRIPT }} />
      </head>
      <body>
        <CartProvider>{children}</CartProvider>
      </body>
    </html>
  );
}
