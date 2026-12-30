"use client";

import { FormEvent, useEffect, useState } from "react";
import { LegalFooter } from "@/components/LegalFooter";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { authEmailText } from "@/lib/auth-email-copy";
import { textFor } from "@/lib/copy";
import { useLocale } from "@/lib/locale-context";

export function ResetPasswordForm() {
  const { locale } = useLocale();
  const mail = authEmailText(locale);
  const text = textFor(locale);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [session, setSession] = useState<"checking" | "ok" | "missing">("checking");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void fetch("/api/account")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { signedIn?: boolean } | null) => {
        if (!cancelled) setSession(data?.signedIn ? "ok" : "missing");
      })
      .catch(() => {
        if (!cancelled) setSession("missing");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setNotice("");
    if (password.length < 8) {
      setNotice(text.passwordShort);
      return;
    }
    if (password !== confirm) {
      setNotice(text.passwordMismatch);
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/auth/password", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      if (res.ok) {
        setSaved(true);
        setNotice(mail.saved);
        window.setTimeout(() => window.location.assign("/app?aviso=hola"), 1200);
        return;
      }
      if (data?.error === "password") setNotice(text.passwordShort);
      else if (data?.error === "same") setNotice(mail.samePassword);
      else if (data?.error === "session") {
        setSession("missing");
        setNotice(mail.sessionMissing);
      } else if (data?.error === "rate") setNotice(mail.tooMany);
      else setNotice(text.accountDown);
    } catch {
      setNotice(text.accountDown);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="account">
      <LanguageSwitcher />
      <h1>{mail.resetTitle}</h1>
      {session === "missing" && !saved ? (
        <>
          <p className="account-lead">{mail.sessionMissing}</p>
          <a className="invite account-home" href="/account">
            {mail.backToSignIn}
          </a>
        </>
      ) : (
        <>
          <p className="account-lead">{mail.resetLead}</p>
          <form className="account-form" onSubmit={(event) => void submit(event)}>
            <label>
              {mail.newPassword}
              <input
                type="password"
                name="password"
                autoComplete="new-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
                minLength={8}
                disabled={saved}
              />
            </label>
            <label>
              {mail.repeatPassword}
              <input
                type="password"
                name="confirm"
                autoComplete="new-password"
                value={confirm}
                onChange={(event) => setConfirm(event.target.value)}
                required
                minLength={8}
                disabled={saved}
              />
            </label>
            <button type="submit" className="invite" disabled={busy || saved || session !== "ok"}>
              {mail.savePassword}
            </button>
          </form>
        </>
      )}
      <p className="notice" role="status" aria-live="polite">
        {notice}
      </p>
      <LegalFooter />
    </main>
  );
}
