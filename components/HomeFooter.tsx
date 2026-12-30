"use client";

import type { Locale } from "@/lib/locale";
import { useLocale } from "@/lib/locale-context";
import { billingCopy } from "@/lib/billing-copy";

/** salvazion.org no tiene URL distinta por idioma: el idioma se elige en el navegador (localStorage salvazion_locale). */
export const SALVAZION_SITE: Record<Locale, string> = {
  es: "https://salvazion.org/",
  en: "https://salvazion.org/",
  fr: "https://salvazion.org/",
  it: "https://salvazion.org/",
  pt: "https://salvazion.org/",
};

export const LEGAL_LABELS: Record<Locale, { terms: string; privacy: string; rights: string }> = {
  es: { terms: "Términos", privacy: "Privacidad", rights: "© 2027 Salvazion, Inc. Todos los derechos reservados." },
  en: { terms: "Terms", privacy: "Privacy", rights: "© 2027 Salvazion, Inc. All rights reserved." },
  fr: { terms: "Conditions", privacy: "Confidentialité", rights: "© 2027 Salvazion, Inc. Tous droits réservés." },
  it: { terms: "Termini", privacy: "Privacy", rights: "© 2027 Salvazion, Inc. Tutti i diritti riservati." },
  pt: { terms: "Termos", privacy: "Privacidade", rights: "© 2027 Salvazion, Inc. Todos os direitos reservados." },
};

/** Pie discreto del home con los enlaces legales. */
export function HomeFooter() {
  const { locale } = useLocale();
  const t = LEGAL_LABELS[locale];
  return (
    <footer
      className="home-foot"
      style={{
        flexDirection: "column",
        flexWrap: "nowrap",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "center",
          alignItems: "center",
          gap: "0.1rem 0.45rem",
        }}
      >
        <a href="/plans">{billingCopy(locale).plansLink}</a>
        <span aria-hidden="true">·</span>
        <a href="/terms">{t.terms}</a>
        <span aria-hidden="true">·</span>
        <a href="/privacy">{t.privacy}</a>
      </div>
      <p
        className="home-rights"
        style={{
          margin: "0.12rem 0 0",
          width: "100%",
          fontSize: "0.78rem",
          lineHeight: 1.3,
          textAlign: "center",
          color: "rgba(255,255,255,0.78)",
        }}
      >
        <a href={SALVAZION_SITE[locale]} target="_blank" rel="noopener">
          {t.rights}
        </a>
      </p>
    </footer>
  );
}
