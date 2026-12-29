import type { Metadata, Viewport } from "next";
import { cookies, headers } from "next/headers";
import { Poppins } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { textFor } from "@/lib/copy";
import { resolveRequestLocale } from "@/lib/geo-locale";
import { LocaleProvider } from "@/lib/locale-context";
import { LOCALE_COOKIE, LOCALE_PICK_COOKIE, localeMeta } from "@/lib/locale";
import "./globals.css";
import "./legal.css";

async function currentLocale() {
  const jar = await cookies();
  const headerList = await headers();
  return resolveRequestLocale({
    saved: jar.get(LOCALE_COOKIE)?.value,
    pick: jar.get(LOCALE_PICK_COOKIE)?.value,
    country: headerList.get("x-vercel-ip-country"),
    region: headerList.get("x-vercel-ip-country-region"),
  });
}

// Ronda 7c: Poppins (la tipografía del logo) como fuente global de todo el sitio.
const poppins = Poppins({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: "#000000",
  width: "device-width",
  initialScale: 1,
};

export async function generateMetadata(): Promise<Metadata> {
  const { locale } = await currentLocale();
  return {
    metadataBase: new URL("https://www.zallud.com"),
    title: "Zallud",
    description: textFor(locale).promise,
    alternates: { canonical: "/" },
    applicationName: "Zallud",
    authors: [{ name: "Salvazion, Inc.", url: "https://salvazion.org" }],
    creator: "Salvazion, Inc.",
    manifest: "/manifest.webmanifest",
    appleWebApp: { capable: true, title: "Zallud", statusBarStyle: "black" },
    icons: {
      icon: [
        { url: "/favicon.ico?v=7", sizes: "16x16 32x32 48x48" },
        { url: "/icon-192.png?v=6", sizes: "192x192", type: "image/png" },
        { url: "/icon-512.png?v=6", sizes: "512x512", type: "image/png" },
      ],
      apple: "/apple-touch-icon.png?v=6",
    },
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const resolved = await currentLocale();
  const locale = resolved.locale;
  return (
    <html lang={localeMeta[locale].htmlLang}>
      <head>
        <link rel="manifest" href="/manifest.webmanifest" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png?v=6" sizes="180x180" />
        <link rel="icon" href="/favicon.ico?v=7" sizes="16x16 32x32 48x48" />
        <link rel="icon" href="/icon-192.png?v=6" sizes="192x192" type="image/png" />
        <link rel="icon" href="/icon-512.png?v=6" sizes="512x512" type="image/png" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-title" content="Zallud" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black" />
      </head>
      <body className={poppins.className}>
        <LocaleProvider initialLocale={locale} initialPick={resolved.pick}>
          {children}
        </LocaleProvider>
        <Analytics />
      </body>
    </html>
  );
}
