import type { Metadata, Viewport } from "next";
import { Anton, Instrument_Sans } from "next/font/google";
import "./globals.css";
import { restaurant } from "@/data/restaurant";
import { t } from "@/content/en";
import { Nav } from "@/components/Nav";
import { CartDrawer } from "@/components/cart/CartDrawer";
import { Toast } from "@/components/cart/Toast";
import { ProductDialog } from "@/components/product/ProductDialog";
import { ClientBoot } from "@/components/providers/ClientBoot";

const display = Anton({ weight: "400", subsets: ["latin"], variable: "--font-display", display: "swap" });
const sans = Instrument_Sans({ subsets: ["latin"], variable: "--font-sans", display: "swap" });

export const metadata: Metadata = {
  title: { default: `${restaurant.name} - ${restaurant.tagline}`, template: `%s - ${restaurant.name}` },
  description: restaurant.slogan,
  openGraph: {
    title: `${restaurant.name} - ${restaurant.tagline}`,
    description: restaurant.slogan,
    type: "website",
    images: [{ url: "/images/menu/double-trouble.jpg", width: 2400, height: 1600 }],
  },
};

export const viewport: Viewport = {
  themeColor: "#141210",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" dir={restaurant.dir} className={`${display.variable} ${sans.variable} h-full`}>
      <body className="min-h-full flex flex-col">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:start-3 focus:z-[100] focus:rounded-full focus:bg-ember-500 focus:px-4 focus:py-2 focus:text-white"
        >
          {t.nav.skipToContent}
        </a>
        <ClientBoot />
        <Nav />
        <main id="main" className="flex-1">
          {children}
        </main>
        <CartDrawer />
        <ProductDialog />
        <Toast />
      </body>
    </html>
  );
}
