import type { Locale } from "./locale";

/** Prefijo interno de las páginas estáticas por idioma. La URL visible no cambia. */
export const CACHED_PREFIX = "/cached";
export const CACHED_PAGES = ["/", "/privacy", "/terms"];

export function cachedPath(pathname: string, locale: Locale): string | null {
  if (!CACHED_PAGES.includes(pathname)) return null;
  return `${CACHED_PREFIX}/${locale}${pathname === "/" ? "" : pathname}`;
}

/** Devuelve la URL pública de una ruta interna, para que nadie la abra directamente. */
export function publicPath(pathname: string): string | null {
  if (pathname !== CACHED_PREFIX && !pathname.startsWith(`${CACHED_PREFIX}/`)) return null;
  const rest = "/" + pathname.split("/").slice(3).join("/");
  return CACHED_PAGES.includes(rest) ? rest : "/";
}
