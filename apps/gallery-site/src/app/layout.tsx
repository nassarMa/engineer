import type { Metadata, Viewport } from "next";
import { Fraunces, Manrope } from "next/font/google";
import "./globals.css";
import { artist } from "@/data/artist";
import { t } from "@/content/en";
import { Nav } from "@/components/Nav";
import { Footer } from "@/components/Footer";
import { Toast } from "@/components/ui/Toast";
import { ClientBoot } from "@/components/ClientBoot";

const display = Fraunces({
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
  axes: ["opsz", "SOFT"],
  style: ["normal", "italic"],
  weight: "variable",
});
const sans = Manrope({ subsets: ["latin"], variable: "--font-sans", display: "swap" });

export const metadata: Metadata = {
  title: { default: `${artist.studio} - ${artist.tagline}`, template: `%s - ${artist.studio}` },
  description: artist.description,
  openGraph: {
    title: `${artist.studio} - ${artist.tagline}`,
    description: artist.description,
    type: "website",
    images: [{ url: "/paintings/horse.webp", width: 1972, height: 1420 }],
  },
};

export const viewport: Viewport = {
  themeColor: "#0b0b0f",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" dir={artist.dir} className={`${display.variable} ${sans.variable} h-full`}>
      <body className="flex min-h-full flex-col">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:start-3 focus:z-[100] focus:bg-gilt-400 focus:px-4 focus:py-2 focus:text-ink-950"
        >
          {t.nav.skip}
        </a>
        <ClientBoot />
        <Nav />
        <main id="main" className="flex-1">
          {children}
        </main>
        <Footer />
        <Toast />
      </body>
    </html>
  );
}
