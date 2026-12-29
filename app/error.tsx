"use client";

import { useEffect, useState } from "react";
import { textFor } from "@/lib/copy";
import { LOCALE_COOKIE, parseLocale, type Locale } from "@/lib/locale";

function readLocale(): Locale {
  const match = document.cookie.match(new RegExp(`(?:^|; )${LOCALE_COOKIE}=([^;]+)`));
  return parseLocale(match?.[1]);
}

export default function Error({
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
    <main className="shell">
      <h1>{text.errorTitle}</h1>
      <p>{text.errorBody}</p>
      {error.digest ? <p className="quiet">Ref {error.digest}</p> : null}
      <button type="button" className="end" onClick={reset}>
        {text.retry}
      </button>
    </main>
  );
}
