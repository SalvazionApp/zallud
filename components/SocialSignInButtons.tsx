"use client";

import { useEffect, useState } from "react";
import type { Locale } from "@/lib/locale";

// Botones "Continuar con Facebook" y "Continuar con Microsoft", con el mismo tamaño y forma
// que el botón oficial de Google (.gsi-official) y los colores de cada marca.
// Todos en estilo oscuro, como el botón filled_black de Google.
// Facebook: círculo azul con "f" blanca. Microsoft: logo de 4 cuadrados. X: logo blanco.
// Ocultos por defecto: Facebook solo con NEXT_PUBLIC_AUTH_FACEBOOK=1 o ?fb=1;
// Microsoft solo con NEXT_PUBLIC_AUTH_MICROSOFT=1 o ?ms=1; X solo con NEXT_PUBLIC_AUTH_X=1 o ?x=1
// (la app de Meta sigue en modo desarrollo y Microsoft/Azure aún no está configurado en Supabase).

export type SocialProvider = "facebook" | "azure" | "x";

const FACEBOOK_ENV = process.env.NEXT_PUBLIC_AUTH_FACEBOOK === "1";
const MICROSOFT_ENV = process.env.NEXT_PUBLIC_AUTH_MICROSOFT === "1";
const X_ENV = process.env.NEXT_PUBLIC_AUTH_X === "1";

const CONTINUE_WITH_FACEBOOK: Record<Locale, string> = {
  es: "Continuar con Facebook",
  en: "Continue with Facebook",
  fr: "Continuer avec Facebook",
  it: "Continua con Facebook",
  pt: "Continuar com o Facebook",
};

const CONTINUE_WITH_MICROSOFT: Record<Locale, string> = {
  es: "Continuar con Microsoft",
  en: "Continue with Microsoft",
  fr: "Continuer avec Microsoft",
  it: "Continua con Microsoft",
  pt: "Continuar com a Microsoft",
};

const CONTINUE_WITH_X: Record<Locale, string> = {
  es: "Continuar con X",
  en: "Continue with X",
  fr: "Continuer avec X",
  it: "Continua con X",
  pt: "Continuar com X",
};

export function SocialSignInButtons({
  locale,
  onProvider,
  disabled,
}: {
  locale: Locale;
  onProvider: (provider: SocialProvider) => void;
  disabled?: boolean;
}) {
  const [show, setShow] = useState({ facebook: FACEBOOK_ENV, microsoft: MICROSOFT_ENV, x: X_ENV });

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setShow({
      facebook: FACEBOOK_ENV || params.get("fb") === "1",
      microsoft: MICROSOFT_ENV || params.get("ms") === "1",
      x: X_ENV || params.get("x") === "1",
    });
  }, []);

  if (!show.facebook && !show.microsoft && !show.x) return null;

  return (
    <div className="social-signin">
      {show.facebook ? (
        <button
          type="button"
          className="gsi-official social-facebook"
          onClick={() => onProvider("facebook")}
          disabled={disabled}
          data-provider="facebook"
        >
          <span className="gsi-official-logo social-facebook-logo" aria-hidden="true">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="20" height="20">
              <circle cx="12" cy="12" r="11.2" fill="#FFFFFF" />
              <path
                fill="#0866FF"
                d="M24 12.073C24 5.405 18.627 0 12 0S0 5.405 0 12.073C0 18.1 4.388 23.094 10.125 24v-8.437H7.078v-3.49h3.047V9.41c0-3.025 1.792-4.697 4.533-4.697 1.312 0 2.686.235 2.686.235v2.97h-1.513c-1.491 0-1.956.93-1.956 1.886v2.269h3.328l-.532 3.49h-2.796V24C19.612 23.094 24 18.1 24 12.073z"
              />
            </svg>
          </span>
          <span className="gsi-official-text">{CONTINUE_WITH_FACEBOOK[locale] ?? CONTINUE_WITH_FACEBOOK.es}</span>
        </button>
      ) : null}
      {show.microsoft ? (
        <button
          type="button"
          className="gsi-official social-microsoft"
          onClick={() => onProvider("azure")}
          disabled={disabled}
          data-provider="azure"
        >
          <span className="gsi-official-logo" aria-hidden="true">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 23 23" width="20" height="20">
              <path fill="#F25022" d="M1 1h10v10H1z" />
              <path fill="#7FBA00" d="M12 1h10v10H12z" />
              <path fill="#00A4EF" d="M1 12h10v10H1z" />
              <path fill="#FFB900" d="M12 12h10v10H12z" />
            </svg>
          </span>
          <span className="gsi-official-text">{CONTINUE_WITH_MICROSOFT[locale] ?? CONTINUE_WITH_MICROSOFT.es}</span>
        </button>
      ) : null}
      {show.x ? (
        <button
          type="button"
          className="gsi-official social-x"
          onClick={() => onProvider("x")}
          disabled={disabled}
          data-provider="x"
        >
          <span className="gsi-official-logo social-x-logo" aria-hidden="true">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="20" height="20">
              <path
                fill="#FFFFFF"
                d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"
              />
            </svg>
          </span>
          <span className="gsi-official-text">{CONTINUE_WITH_X[locale] ?? CONTINUE_WITH_X.es}</span>
        </button>
      ) : null}
    </div>
  );
}
