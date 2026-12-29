"use client";

import { LOCALES, localeMeta } from "@/lib/locale";
import { useLocale } from "@/lib/locale-context";
import { textFor } from "@/lib/copy";

export function LanguageSwitcher() {
  const { locale, setLocale } = useLocale();
  const labels = textFor(locale);

  return (
    <nav className="langs" aria-label={labels.language}>
      {LOCALES.map((code) => {
        const meta = localeMeta[code];
        const active = code === locale;
        return (
          <button
            key={code}
            type="button"
            title={meta.name}
            aria-label={meta.name}
            aria-current={active ? "true" : undefined}
            className={`lang-flag ${active ? "lang-flag-active" : ""}`}
            onClick={() => setLocale(code)}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/flags/${meta.flag}.svg`} alt="" width={48} height={32} />
          </button>
        );
      })}
    </nav>
  );
}
