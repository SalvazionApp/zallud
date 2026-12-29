import type { Metadata, Viewport } from "next";
import { Poppins } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { textFor } from "@/lib/copy";
import { LocaleProvider } from "@/lib/locale-context";
import { localeMeta, type Locale, type LocalePick } from "@/lib/locale";
import "@/app/globals.css";
import "@/app/legal.css";

// Documento común a las dos raíces del sitio: app/(site) (dinámica) y app/cached/[locale] (estática).

// Ronda 7c: Poppins (la tipografía del logo) como fuente global de todo el sitio.
const poppins = Poppins({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const siteViewport: Viewport = {
  themeColor: "#000000",
  width: "device-width",
  initialScale: 1,
};

export function siteMetadata(locale: Locale): Metadata {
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

export function RootShell({
  locale,
  pick = null,
  pickFromCookie = false,
  children,
}: {
  locale: Locale;
  pick?: LocalePick | null;
  pickFromCookie?: boolean;
  children: React.ReactNode;
}) {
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
        <LocaleProvider initialLocale={locale} initialPick={pick} pickFromCookie={pickFromCookie}>
          {children}
        </LocaleProvider>
        <Analytics />
      </body>
    </html>
  );
}
