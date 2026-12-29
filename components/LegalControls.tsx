"use client";

import { useEffect, useState } from "react";
import {
  clearBrowserConsent,
  consentValid,
  readBrowserConsent,
  revokeServerConsent,
  withdrawImproveConsent,
  type ConsentRecord,
} from "@/lib/consent";
import { CONSENT_COPY } from "@/lib/consent-copy";
import { localeMeta } from "@/lib/locale";
import { useLocale } from "@/lib/locale-context";

export function LegalTop() {
  const { locale } = useLocale();
  const t = CONSENT_COPY[locale];
  return (
    <div className="legal-top" lang={localeMeta[locale].htmlLang}>
      <a href="/">← {t.back}</a>
      {t.onlySpanish ? <p>{t.onlySpanish}</p> : null}
    </div>
  );
}

export function ConsentStatus() {
  const { locale } = useLocale();
  const t = CONSENT_COPY[locale];
  const lang = localeMeta[locale].htmlLang;
  const [record, setRecord] = useState<ConsentRecord | null>(null);
  const [done, setDone] = useState(false);
  const [improveDone, setImproveDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<"" | "auth" | "failed">("");

  async function withdraw(scope: "all" | "improve") {
    setBusy(true);
    setProblem("");
    const result = await revokeServerConsent(scope);
    setBusy(false);
    // Without a session this device can still forget its consent; the optional permission needs the account.
    if (result === "failed" || (result === "auth" && scope === "improve")) {
      setProblem(result);
      return;
    }
    if (scope === "all") {
      clearBrowserConsent();
      setRecord(null);
      setDone(true);
    } else {
      const next = withdrawImproveConsent();
      if (next) setRecord(next);
      setImproveDone(true);
    }
  }
  useEffect(() => {
    const saved = readBrowserConsent();
    setRecord(consentValid(saved) ? saved : null);
  }, []);
  return (
    <section className="legal-consent" lang={lang} aria-live="polite">
      {done ? (
        <p>{t.revoked}</p>
      ) : record ? (
        <>
          <p>
            {t.given} {new Date(record.acceptedAt).toLocaleString(lang)} ({record.version}).
          </p>
          <button
            type="button"
            className="consent-decline"
            disabled={busy}
            onClick={() => void withdraw("all")}
          >
            {t.revoke}
          </button>
          {improveDone ? (
            <p>{t.improveWithdrawn}</p>
          ) : record.improve ? (
            <>
              <p>{t.improveOn}</p>
              <button
                type="button"
                className="consent-decline"
                disabled={busy}
                onClick={() => void withdraw("improve")}
              >
                {t.withdrawImprove}
              </button>
            </>
          ) : (
            <p>{t.improveOff}</p>
          )}
          {problem === "failed" ? <p role="alert">{t.revokeFailed}</p> : null}
          {problem === "auth" ? (
            <p role="alert">
              <a href="/account">{t.revokeSignIn}</a>
            </p>
          ) : null}
        </>
      ) : (
        <p>{t.noConsent}</p>
      )}
    </section>
  );
}
