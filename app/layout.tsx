import type { Metadata } from "next";
import { Geist, Geist_Mono, Outfit } from "next/font/google";
import Image from "next/image";
import Link from "next/link";
import SiteNav from "@/components/SiteNav";
import HiddenAdminTrigger from "@/components/HiddenAdminTrigger";
import { getAdminSessionUsername } from "@/lib/adminAuth";
import { ADMIN_NEW_SONG_PATH } from "@/lib/adminPaths";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const outfit = Outfit({
  variable: "--font-outfit",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://cantasjb.vercel.app";
const siteDescription = "Calendario liturgico y repertorio de cantos para la misa.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "CantaSJB",
    template: "%s | CantaSJB",
  },
  description: siteDescription,
  applicationName: "CantaSJB",
  keywords: [
    "cantos liturgicos",
    "misa",
    "repertorio",
    "calendario liturgico",
    "iglesia",
  ],
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: "CantaSJB",
    description: siteDescription,
    type: "website",
    url: siteUrl,
    siteName: "CantaSJB",
    locale: "es_PE",
  },
  twitter: {
    card: "summary_large_image",
    title: "CantaSJB",
    description: siteDescription,
  },
  icons: {
    icon: "/logo/logoA.svg",
    shortcut: "/logo/logoA.svg",
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const adminUsername = await getAdminSessionUsername();

  return (
    <html lang="es">
      <body
        className={`${geistSans.variable} ${geistMono.variable} ${outfit.variable} antialiased`}
      >
        <div className="flex min-h-screen flex-col bg-white">
          <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/95 print:static print:border-b print:bg-white">
            <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:py-4">
              <Link href="/" className="inline-flex items-center" aria-label="Ir al inicio">
                <Image
                  src="/logo/logo.svg"
                  alt="CantaSJB"
                  width={170}
                  height={54}
                  priority
                  className="h-10 w-auto sm:h-12"
                />
              </Link>
              <div className="print:hidden">
                <SiteNav adminUsername={adminUsername} />
              </div>
            </div>
          </header>

          <main className="flex-1">
            {children}
          </main>

          <footer className="border-t border-slate-200/90 bg-white px-4 py-5 text-sm text-slate-600 print:hidden">
            <div className="mx-auto flex max-w-7xl flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <span>CantaSJB</span>
              <span>Calendario liturgico y repertorio de cantos</span>
              <span>
                Desarrollado por{" "}
                <HiddenAdminTrigger>
                  <span>Alexpiper</span>
                </HiddenAdminTrigger>
              </span>
            </div>
          </footer>
        </div>
      </body>
    </html>
  );
}
