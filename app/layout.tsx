import type { Metadata, Viewport } from "next";
import { Atkinson_Hyperlegible } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";

const atkinson = Atkinson_Hyperlegible({
  subsets: ["latin"],
  weight: ["400", "700"],
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: "#f3eee4",
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  title: "Zallud",
  description: "Acompañante de voz para adultos mayores.",
  applicationName: "Zallud",
  authors: [{ name: "Salvazion, Inc.", url: "https://salvazion.org" }],
  creator: "Salvazion, Inc.",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "Zallud", statusBarStyle: "default" },
  icons: { icon: "/icon.svg", apple: "/icon.svg" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body className={atkinson.className}>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
