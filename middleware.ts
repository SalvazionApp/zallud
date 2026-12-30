import { NextResponse, type NextRequest } from "next/server";
import { cachedPath, publicPath } from "@/lib/cached-pages";
import { resolveRequestLocale } from "@/lib/geo-locale";
import { LOCALE_COOKIE, LOCALE_PICK_COOKIE } from "@/lib/locale";

// Elige el idioma igual que app/(site)/layout.tsx y sirve la versión estática de esa página.
// La sesión y los avisos (?aviso=, ?plan=) se resuelven en el navegador.
export function middleware(request: NextRequest) {
  const url = request.nextUrl.clone();
  // Enlaces anteriores de pago, registro e ingreso: conservan sus parámetros y llevan a /app.
  if (
    url.pathname === "/" &&
    (["listo", "premium"].includes(url.searchParams.get("plan") || "") ||
      url.searchParams.get("aviso") === "hola")
  ) {
    url.pathname = "/app";
    const response = NextResponse.redirect(url, 307);
    response.headers.set("Cache-Control", "no-store");
    return response;
  }
  const direct = publicPath(url.pathname);
  if (direct) {
    url.pathname = direct;
    return NextResponse.redirect(url, 308);
  }
  const { locale } = resolveRequestLocale({
    saved: request.cookies.get(LOCALE_COOKIE)?.value,
    pick: request.cookies.get(LOCALE_PICK_COOKIE)?.value,
    country: request.headers.get("x-vercel-ip-country"),
    region: request.headers.get("x-vercel-ip-country-region"),
  });
  const target = cachedPath(url.pathname, locale);
  if (!target) return NextResponse.next();
  url.pathname = target;
  return NextResponse.rewrite(url);
}

export const config = {
  matcher: ["/", "/privacy", "/terms", "/cached", "/cached/:path*"],
};
