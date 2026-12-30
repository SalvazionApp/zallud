"use client";

import { CONSENT_COPY } from "@/lib/consent-copy";
import { useLocale } from "@/lib/locale-context";
import { LEGAL_LABELS, SALVAZION_SITE } from "@/components/HomeFooter";

export function LegalFooter() {
  const { locale } = useLocale();
  const t = CONSENT_COPY[locale];
  return (
    <footer
      className="legal-footer"
      style={{
        flexDirection: "column",
        alignItems: "center",
      }}
    >
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "center",
          alignItems: "center",
          gap: "0.4rem 0.9rem",
        }}
      >
        <a href="/privacy">{t.privacy}</a>
        <span aria-hidden="true">·</span>
        <a href="/terms">{t.terms}</a>
      </div>
      <p
        className="legal-rights"
        style={{
          margin: "0.35rem 0 0",
          width: "100%",
          textAlign: "center",
          fontSize: "0.92rem",
          lineHeight: 1.35,
        }}
      >
        <a href={SALVAZION_SITE[locale]} target="_blank" rel="noopener">
          {LEGAL_LABELS[locale].rights}
        </a>
      </p>
    </footer>
  );
}
