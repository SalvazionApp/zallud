"use client";

import { useEffect, useState } from "react";
import { textFor } from "@/lib/copy";
import { LOCALE_COOKIE, localeMeta, parseLocale, type Locale } from "@/lib/locale";

function readLocale(): Locale {
  const match = document.cookie.match(new RegExp(`(?:^|; )${LOCALE_COOKIE}=([^;]+)`));
  return parseLocale(match?.[1]);
}

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const [locale, setLocale] = useState<Locale>("es");
  useEffect(() => {
    setLocale(readLocale());
  }, []);
  const text = textFor(locale);

  return (
    <html lang={localeMeta[locale].htmlLang}>
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
          background: "#000000",
          color: "#f4fbff",
          fontFamily: "Poppins, Segoe UI, Helvetica, Arial, sans-serif",
          textAlign: "center",
          padding: "24px",
        }}
      >
        <main>
          <h1 style={{ fontSize: "2rem" }}>{text.errorTitle}</h1>
          <p style={{ fontSize: "1.25rem" }}>{text.errorBody}</p>
          {error.digest ? (
            <p style={{ fontFamily: "ui-monospace, monospace" }}>Ref {error.digest}</p>
          ) : null}
          <button
            type="button"
            onClick={reset}
            style={{
              marginTop: "16px",
              minHeight: "3.2rem",
              background: "#68E0F0",
              color: "#000000",
              border: 0,
              borderRadius: "999px",
              padding: "12px 22px",
              fontSize: "1.2rem",
              fontWeight: 700,
            }}
          >
            {text.retry}
          </button>
        </main>
      </body>
    </html>
  );
}
