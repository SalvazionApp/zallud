"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { localeFromPoint } from "./geo-locale";
import {
  DEFAULT_LOCALE,
  LOCALE_COOKIE,
  LOCALE_PICK_COOKIE,
  isLocale,
  isLocalePick,
  localeMeta,
  type Locale,
  type LocalePick,
} from "./locale";

type LocaleContextValue = {
  locale: Locale;
  setLocale: (next: Locale) => void;
};

const LocaleContext = createContext<LocaleContextValue>({
  locale: DEFAULT_LOCALE,
  setLocale: () => {},
});

function readCookie(name: string) {
  const match = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]+)`));
  return match ? decodeURIComponent(match[1]) : null;
}

/** En las páginas estáticas por idioma, la elección guardada se lee de las mismas cookies que usó middleware.ts. */
function cookiePickFor(locale: Locale): LocalePick | null {
  if (typeof document === "undefined") return null;
  try {
    const pick = readCookie(LOCALE_PICK_COOKIE);
    return isLocalePick(pick) && readCookie(LOCALE_COOKIE) === locale ? pick : null;
  } catch {
    return null;
  }
}

function persist(locale: Locale, pick: LocalePick) {
  document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=31536000; samesite=lax`;
  document.cookie = `${LOCALE_PICK_COOKIE}=${pick}; path=/; max-age=31536000; samesite=lax`;
  try {
    localStorage.setItem(LOCALE_COOKIE, locale);
    localStorage.setItem(LOCALE_PICK_COOKIE, pick);
  } catch {
    /* private mode */
  }
  document.documentElement.lang = localeMeta[locale].htmlLang;
  document.documentElement.dataset.locale = locale;
}

function readStored(): { locale: Locale | null; pick: LocalePick | null } {
  try {
    const locale = localStorage.getItem(LOCALE_COOKIE);
    const pick = localStorage.getItem(LOCALE_PICK_COOKIE);
    return {
      locale: isLocale(locale) ? locale : null,
      pick: isLocalePick(pick) ? pick : null,
    };
  } catch {
    return { locale: null, pick: null };
  }
}

let locating: Promise<Locale | null> | null = null;

function locateLocale() {
  if (!locating) {
    locating = new Promise((resolve) => {
      if (typeof navigator === "undefined" || !navigator.geolocation) {
        resolve(null);
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (pos) => resolve(localeFromPoint(pos.coords.latitude, pos.coords.longitude)),
        () => resolve(null),
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 600000 },
      );
    });
  }
  return locating;
}

export function LocaleProvider({
  initialLocale,
  initialPick: givenPick = null,
  pickFromCookie = false,
  children,
}: {
  initialLocale: Locale;
  initialPick?: LocalePick | null;
  pickFromCookie?: boolean;
  children: React.ReactNode;
}) {
  // Solo se usa en refs y efectos, así que el HTML hidratado es el mismo que el del servidor.
  const [initialPick] = useState<LocalePick | null>(() => (pickFromCookie ? cookiePickFor(initialLocale) : givenPick));
  const [locale, setLocaleState] = useState<Locale>(initialLocale);
  const pickedByUser = useRef(initialPick === "user");

  useEffect(() => {
    const sync = () => document.documentElement.classList.toggle("tab-hidden", document.hidden);
    sync();
    document.addEventListener("visibilitychange", sync);
    return () => document.removeEventListener("visibilitychange", sync);
  }, []);

  const setLocale = useCallback((next: Locale) => {
    pickedByUser.current = true;
    persist(next, "user");
    setLocaleState(next);
  }, []);

  useEffect(() => {
    if (initialPick === "user") return;

    const stored = readStored();
    if (initialPick === null && stored.pick === "user" && stored.locale) {
      pickedByUser.current = true;
      persist(stored.locale, "user");
      setLocaleState(stored.locale);
      return;
    }
    if (initialPick === "place") return;
    if (stored.pick === "place" && stored.locale) {
      persist(stored.locale, "place");
      setLocaleState(stored.locale);
      return;
    }

    const cookiePick = readCookie(LOCALE_PICK_COOKIE);
    if (cookiePick === "user" || cookiePick === "place") return;

    let cancel = false;
    locateLocale().then((detected) => {
      if (cancel || pickedByUser.current) return;
      const next = detected ?? initialLocale;
      persist(next, "place");
      setLocaleState(next);
    });
    return () => {
      cancel = true;
    };
  }, [initialLocale, initialPick]);

  const value = useMemo(() => ({ locale, setLocale }), [locale, setLocale]);
  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useLocale() {
  return useContext(LocaleContext);
}
