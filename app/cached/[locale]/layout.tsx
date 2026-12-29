import type { Metadata } from "next";
import { RootShell, siteMetadata, siteViewport } from "@/components/RootShell";
import { LOCALES, parseLocale } from "@/lib/locale";

// Páginas públicas generadas en el build, una por idioma. middleware.ts elige cuál servir.
type Props = { params: Promise<{ locale: string }> };

export const viewport = siteViewport;
export const dynamicParams = false;

export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return siteMetadata(parseLocale((await params).locale));
}

export default async function CachedLayout({ children, params }: Props & { children: React.ReactNode }) {
  return (
    <RootShell locale={parseLocale((await params).locale)} pickFromCookie>
      {children}
    </RootShell>
  );
}
