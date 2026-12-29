"use client";

import { Roboto } from "next/font/google";
import { useEffect, useRef, useState } from "react";
import { GIS_SRC, gisButtonOptions, gisOriginAllowed, gisWidth, googleClientId, makeNonce } from "@/lib/google-gis";
import type { Locale } from "@/lib/locale";

// Botón oficial de Google Identity Services, tema oscuro (filled_black).
// El botón propio (mismo estilo oscuro) se muestra mientras carga y, solo si GIS no carga,
// inicia el flujo anterior (onClick → POST /api/auth/google → redirección OAuth de Supabase).
const roboto = Roboto({ subsets: ["latin", "latin-ext"], weight: "500", display: "swap" });

const CONTINUE_WITH_GOOGLE: Record<Locale, string> = {
  es: "Continuar con Google",
  en: "Continue with Google",
  fr: "Continuer avec Google",
  it: "Continua con Google",
  pt: "Continuar com o Google",
};

type GisId = {
  initialize: (config: Record<string, unknown>) => void;
  renderButton: (el: HTMLElement, options: Record<string, unknown>) => void;
};

declare global {
  interface Window {
    google?: { accounts?: { id?: GisId } };
  }
}

const GIS_TIMEOUT_MS = 8000;
let loader: Promise<GisId> | null = null;
// Una sola inicialización por ronda: cambiar idioma o ancho solo redibuja el botón.
let session: { round: number; nonce: Promise<string>; handler: (token: string, nonce: string) => Promise<void> } | null = null;

let rounds = 0;
const nextRound = () => ++rounds;

function gisSession(gis: GisId, round: number, handler: (token: string, nonce: string) => Promise<void>) {
  if (session && session.round === round) {
    session.handler = handler;
    return session.nonce;
  }
  const current = {
    round,
    handler,
    nonce: makeNonce().then((nonce) => {
      gis.initialize({
        client_id: googleClientId(),
        nonce: nonce.hashed,
        ux_mode: "popup",
        auto_select: false,
        itp_support: true,
        callback: (res: { credential?: string }) => {
          void current.handler(res.credential || "", nonce.raw);
        },
      });
      return nonce.raw;
    }),
  };
  session = current;
  return current.nonce;
}

function loadGis(): Promise<GisId> {
  const ready = window.google?.accounts?.id;
  if (ready) return Promise.resolve(ready);
  if (loader) return loader;
  loader = new Promise<GisId>((resolve, reject) => {
    const script = document.createElement("script");
    const fail = () => {
      window.clearTimeout(timer);
      loader = null;
      script.remove();
      reject(new Error("gis_load_failed"));
    };
    const timer = window.setTimeout(fail, GIS_TIMEOUT_MS);
    script.src = GIS_SRC;
    script.async = true;
    script.onload = () => {
      const api = window.google?.accounts?.id;
      if (!api) return fail();
      window.clearTimeout(timer);
      resolve(api);
    };
    script.onerror = fail;
    document.head.appendChild(script);
  });
  return loader;
}

export function GoogleSignInButton({
  locale,
  onClick,
  onCredential,
  disabled,
}: {
  locale: Locale;
  /** Flujo anterior; solo se usa si GIS no carga. */
  onClick: () => void;
  /** Recibe el ID token de Google y el nonce original. */
  onCredential: (token: string, nonce: string) => Promise<void>;
  disabled?: boolean;
}) {
  const frame = useRef<HTMLDivElement>(null);
  const slot = useRef<HTMLDivElement>(null);
  const handler = useRef(onCredential);
  const [state, setState] = useState<"loading" | "ready" | "fallback">("loading");
  const [width, setWidth] = useState(0);
  const [round, setRound] = useState(nextRound);

  useEffect(() => {
    handler.current = onCredential;
  }, [onCredential]);

  useEffect(() => {
    const el = frame.current;
    if (!el) return;
    const measure = () => setWidth(gisWidth(el.clientWidth));
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!width) return;
    if (!gisOriginAllowed(window.location.origin)) {
      setState("fallback");
      return;
    }
    let cancelled = false;
    void loadGis()
      .then(async (gis) => {
        if (cancelled) return;
        await gisSession(gis, round, (token, nonce) =>
          handler.current(token, nonce).finally(() => setRound(nextRound())),
        );
        const el = slot.current;
        if (cancelled || !el) return;
        el.replaceChildren();
        gis.renderButton(el, gisButtonOptions(locale, width));
        setState("ready");
      })
      .catch(() => {
        if (!cancelled) setState("fallback");
      });
    return () => {
      cancelled = true;
    };
  }, [locale, width, round]);

  return (
    <div ref={frame} className="gis-frame" data-gis={state} data-provider="google" aria-busy={state === "loading"}>
      <link rel="preload" href={GIS_SRC} as="script" />
      <div ref={slot} className={disabled ? "gis-slot gis-slot-busy" : "gis-slot"} hidden={state !== "ready"} />
      {state === "ready" ? null : (
        <button
          type="button"
          className={`gsi-official ${roboto.className}`}
          onClick={state === "fallback" ? onClick : undefined}
          disabled={disabled}
          aria-disabled={state === "loading" || undefined}
        >
          <span className="gsi-official-logo" aria-hidden="true">
            <svg version="1.1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="20" height="20">
              <path
                fill="#EA4335"
                d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
              />
              <path
                fill="#4285F4"
                d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
              />
              <path
                fill="#FBBC05"
                d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
              />
              <path
                fill="#34A853"
                d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
              />
              <path fill="none" d="M0 0h48v48H0z" />
            </svg>
          </span>
          <span className="gsi-official-text">{CONTINUE_WITH_GOOGLE[locale] ?? CONTINUE_WITH_GOOGLE.es}</span>
        </button>
      )}
    </div>
  );
}
