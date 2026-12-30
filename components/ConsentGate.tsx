"use client";

import { useEffect, useRef, useState } from "react";
import { CONSENT_COPY } from "@/lib/consent-copy";
import { GUEST_COPY } from "@/lib/guest-copy";
import { localeMeta } from "@/lib/locale";
import { useLocale } from "@/lib/locale-context";
import { speak } from "@/lib/speak";

/** onAccept receives the optional, separate permission to improve Zallud. It is never required. */
export function ConsentGate({ onAccept, onDecline, guest = false }: { onAccept: (improve: boolean) => void; onDecline: () => void; guest?: boolean }) {
  const { locale } = useLocale();
  const t = CONSENT_COPY[locale];
  const guestText = GUEST_COPY[locale];
  const ref = useRef<HTMLDialogElement>(null);
  const [terms, setTerms] = useState(false);
  const [data, setData] = useState(false);
  const [improve, setImprove] = useState(false);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => {
      window.speechSynthesis?.cancel();
      dialog?.close();
    };
  }, []);

  return (
    <dialog
      ref={ref}
      className="consent"
      aria-labelledby="consent-title"
      onCancel={(event) => {
        event.preventDefault();
        onDecline();
      }}
    >
      <h2 id="consent-title">{t.title}</h2>
      <ul>
        {t.points.map((point) => (
          <li key={point}>{point}</li>
        ))}
      </ul>
      <p className="consent-emergency">{t.emergency}</p>
      <p className="consent-links">
        <a href="/privacy" target="_blank" rel="noopener">{t.privacy}</a>
        <a href="/terms" target="_blank" rel="noopener">{t.terms}</a>
        <button
          type="button"
          onClick={() =>
            speak(
              [t.title, ...t.points, t.emergency, t.checkTerms, t.checkData, t.checkImprove].join(". "),
              localeMeta[locale].speechLang,
            )
          }
        >
          {t.listen}
        </button>
      </p>
      {t.onlySpanish ? <p className="consent-note">{t.onlySpanish}</p> : null}
      <label className="consent-check">
        <input type="checkbox" checked={terms} onChange={(event) => { setTerms(event.target.checked); setMissing(false); }} />
        <span>{t.checkTerms}</span>
      </label>
      <label className="consent-check">
        <input type="checkbox" checked={data} onChange={(event) => { setData(event.target.checked); setMissing(false); }} />
        <span>{t.checkData}</span>
      </label>
      {guest ? (
        <p className="consent-note">{guestText.guestConsentNote}</p>
      ) : (
        <label className="consent-check consent-optional">
          <input type="checkbox" checked={improve} onChange={(event) => setImprove(event.target.checked)} />
          <span>{t.checkImprove}</span>
        </label>
      )}
      {missing ? <p className="consent-missing" role="alert">{t.missing}</p> : null}
      <div className="consent-actions">
        <button
          type="button"
          className="consent-accept"
          aria-disabled={!(terms && data)}
          onClick={() => (terms && data ? onAccept(guest ? false : improve) : setMissing(true))}
        >
          {t.accept}
        </button>
        <button type="button" className="consent-decline" onClick={onDecline}>
          {t.decline}
        </button>
      </div>
    </dialog>
  );
}
