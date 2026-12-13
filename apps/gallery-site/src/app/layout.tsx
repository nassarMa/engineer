import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque } from "next/font/google";
import "./globals.css";
import { artist } from "@/data/artist";
import { t } from "@/content/en";
import { Nav } from "@/components/Nav";
import { Footer } from "@/components/Footer";
import { Toast } from "@/components/ui/Toast";
import { ClientBoot } from "@/components/ClientBoot";

// One family for everything: its width axis gives the condensed display cut.
const sans = Bricolage_Grotesque({
  subsets: ["latin"],
  variable: "--font-bricolage",
  display: "swap",
  axes: ["opsz", "wdth"],
  weight: "variable",
});

export const metadata: Metadata = {
  title: { default: `${artist.studio} - ${artist.tagline}`, template: `%s - ${artist.studio}` },
  description: artist.description,
  openGraph: {
    title: `${artist.studio} - ${artist.tagline}`,
    description: artist.description,
    type: "website",
    images: [{ url: "/paintings/horse.webp", width: 2000, height: 1395 }],
  },
};

export const viewport: Viewport = {
  themeColor: "#f2f1ed",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

/** Marks the document before first paint so entrance text can start hidden without a flash. */
const jsFlag = "document.documentElement.classList.add('js')";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" dir={artist.dir} className={`${sans.variable} h-full`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: jsFlag }} />
      </head>
      <body className="flex min-h-full flex-col">
        <a href="#main" className="btn sr-only focus:not-sr-only focus:fixed focus:top-3 focus:start-3 focus:z-[100]">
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
