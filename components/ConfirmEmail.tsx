"use client";

import { useEffect, useState } from "react";
import { LegalFooter } from "@/components/LegalFooter";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { authEmailText } from "@/lib/auth-email-copy";
import { useLocale } from "@/lib/locale-context";

// Página que abre el enlace del correo. El token solo se usa al tocar el botón (POST),
// para que los antivirus o vistas previas del correo no lo gasten antes.
export function ConfirmEmail() {
  const { locale } = useLocale();
  const mail = authEmailText(locale);
  const [token, setToken] = useState("");
  const [type, setType] = useState<"signup" | "recovery">("signup");
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const hash = params.get("token_hash") || "";
    setToken(/^[A-Za-z0-9_-]{16,256}$/.test(hash) ? hash : "");
    setType(params.get("type") === "recovery" ? "recovery" : "signup");
    setReady(true);
  }, []);

  async function confirm() {
    setBusy(true);
    setNotice("");
    try {
      const res = await fetch("/api/auth/confirm", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ token_hash: token, type }),
      });
      const data = (await res.json().catch(() => null)) as { next?: string; error?: string } | null;
      if (res.ok && data?.next) {
        if (type === "recovery") {
          window.location.assign("/reset-password");
          return;
        }
        try {
          localStorage.setItem("zallud_confirmed", String(Date.now()));
        } catch {
          /* The confirmation still opens the app in this tab. */
        }
        try {
          const channel = new BroadcastChannel("zallud-confirm");
          channel.postMessage("confirmed");
          channel.close();
        } catch {
          /* localStorage remains the fallback. */
        }
        const care = new URLSearchParams(window.location.search).get("next") === "/cuidado";
        window.location.assign(care ? "/cuidado" : "/app?aviso=hola");
        return;
      }
      setNotice(data?.error === "rate" ? mail.tooMany : mail.linkExpired);
    } catch {
      setNotice(mail.linkExpired);
    } finally {
      setBusy(false);
    }
  }

  const recovery = type === "recovery";
  return (
    <main className="account">
      <LanguageSwitcher />
      <h1>{recovery ? mail.recoveryTitle : mail.confirmTitle}</h1>
      {ready && !token ? (
        <p className="account-lead">{mail.linkMissing}</p>
      ) : (
        <>
          <p className="account-lead">{recovery ? mail.recoveryLead : mail.confirmLead}</p>
          <button type="button" className="invite" onClick={() => void confirm()} disabled={busy || !ready}>
            {recovery ? mail.recoveryButton : mail.confirmButton}
          </button>
        </>
      )}
      {notice ? (
        <a className="account-switch" href="/account">
          {mail.backToSignIn}
        </a>
      ) : null}
      <p className="notice" role="status" aria-live="polite">
        {notice}
      </p>
      <LegalFooter />
    </main>
  );
}
