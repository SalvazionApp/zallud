import type { Metadata } from "next";
import { cookies, headers } from "next/headers";
import { RootShell, siteMetadata, siteViewport } from "@/components/RootShell";
import { resolveRequestLocale } from "@/lib/geo-locale";
import { LOCALE_COOKIE, LOCALE_PICK_COOKIE } from "@/lib/locale";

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

export const viewport = siteViewport;

export async function generateMetadata(): Promise<Metadata> {
  const { locale } = await currentLocale();
  return siteMetadata(locale);
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const resolved = await currentLocale();
  return (
    <RootShell locale={resolved.locale} pick={resolved.pick}>
      {children}
    </RootShell>
  );
}
