"use client";

import { useEffect, useState } from "react";
import { textFor } from "@/lib/copy";
import type { Locale } from "@/lib/locale";
import { useLocale } from "@/lib/locale-context";

const SIGN_IN: Record<Locale, string> = {
  es: "Iniciar sesión",
  en: "Sign in",
  fr: "Se connecter",
  it: "Accedi",
  pt: "Entrar",
};

/** Acceso a la cuenta en la parte superior del home. Si ya hay sesión, muestra "Tu cuenta". */
export function AccountLink() {
  const { locale } = useLocale();
  const [signedIn, setSignedIn] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const check = () => {
      fetch("/api/account", { cache: "no-store" })
        .then((res) => (res.ok ? res.json() : null))
        .then((data: { signedIn?: boolean } | null) => {
          if (!cancelled && data) setSignedIn(Boolean(data.signedIn));
        })
        .catch(() => undefined);
    };
    check();
    window.addEventListener("pageshow", check);
    return () => {
      cancelled = true;
      window.removeEventListener("pageshow", check);
    };
  }, []);

  const label = signedIn ? textFor(locale).accountTitle : SIGN_IN[locale];
  return (
    <a className="account-link" href="/account" data-signed-in={signedIn ? "true" : "false"}>
      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false">
        <circle cx="12" cy="8" r="4" fill="none" stroke="currentColor" strokeWidth="2" />
        <path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
      <span>{label}</span>
    </a>
  );
}
