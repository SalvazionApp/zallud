"use client";

import { FormEvent, useEffect, useState } from "react";
import { LegalFooter } from "@/components/LegalFooter";
import { GoogleSignInButton } from "@/components/GoogleSignInButton";
import { SocialSignInButtons, type SocialProvider } from "@/components/SocialSignInButtons";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { billingCopy } from "@/lib/billing-copy";
import { careText } from "@/lib/care-copy";
import { textFor } from "@/lib/copy";
import { useLocale } from "@/lib/locale-context";
import { authEmailText } from "@/lib/auth-email-copy";

type Mode = "signup" | "login" | "forgot" | "check";

export function AccountForm({
  next = "/",
  lead,
  embedded = false,
}: {
  next?: "/cuidado" | "/";
  lead?: string;
  embedded?: boolean;
}) {
  const { locale } = useLocale();
  const text = textFor(locale);
  const care = careText(locale);
  const mail = authEmailText(locale);
  const after = next === "/cuidado" ? "/cuidado" : "/app?aviso=hola";
  const [mode, setMode] = useState<Mode>("signup");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [signedEmail, setSignedEmail] = useState("");
  const [familyCode, setFamilyCode] = useState("");
  const [pendingEmail, setPendingEmail] = useState("");

  useEffect(() => {
    let cancelled = false;
    void fetch("/api/account")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { signedIn?: boolean; email?: string } | null) => {
        if (cancelled || !data?.signedIn) return;
        setSignedEmail(data.email || text.signedAlready);
        void fetch("/api/care/invite")
          .then((inviteRes) => (inviteRes.ok ? inviteRes.json() : null))
          .then((invite: { code?: string } | null) => {
            if (!cancelled && invite?.code) setFamilyCode(invite.code);
          })
          .catch(() => undefined);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [text.signedAlready]);

  async function enterGmail() {
    setBusy(true);
    setNotice("");
    try {
      const res = await fetch("/api/auth/google", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ next }),
      });
      const data = (await res.json().catch(() => null)) as { url?: string } | null;
      if (!res.ok || !data?.url?.startsWith("https://")) {
        setNotice(text.accountDown);
        return;
      }
      window.location.assign(data.url);
    } catch {
      setNotice(text.accountDown);
    } finally {
      setBusy(false);
    }
  }

  async function enterGoogleIdToken(token: string, nonce: string) {
    setBusy(true);
    setNotice("");
    try {
      const res = await fetch("/api/auth/google/id-token", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ token, nonce, next }),
      });
      const data = (await res.json().catch(() => null)) as { next?: string } | null;
      if (!res.ok || !data?.next) {
        setNotice(text.accountDown);
        setBusy(false);
        return;
      }
      window.location.assign(data.next === "/cuidado" ? "/cuidado" : "/app?aviso=hola");
    } catch {
      setNotice(text.accountDown);
      setBusy(false);
    }
  }

  async function enterSocial(provider: SocialProvider) {
    setBusy(true);
    setNotice("");
    try {
      const res = await fetch("/api/auth/oauth", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ provider, next }),
      });
      const data = (await res.json().catch(() => null)) as { url?: string } | null;
      if (!res.ok || !data?.url?.startsWith("https://")) {
        setNotice(text.accountDown);
        return;
      }
      window.location.assign(data.url);
    } catch {
      setNotice(text.accountDown);
    } finally {
      setBusy(false);
    }
  }

  async function submitForgot(event: FormEvent) {
    event.preventDefault();
    setNotice("");
    setBusy(true);
    try {
      const res = await fetch("/api/auth/recover", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      if (res.ok) setNotice(mail.sentNeutral);
      else if (data?.error === "email") setNotice(text.emailBad);
      else if (data?.error === "rate") setNotice(mail.tooMany);
      else if (data?.error === "mail") setNotice(mail.mailFailed);
      else setNotice(text.accountDown);
    } catch {
      setNotice(text.accountDown);
    } finally {
      setBusy(false);
    }
  }

  // Si la persona confirma el correo en otra pestaña de este navegador, esta también continúa.
  useEffect(() => {
    if (mode !== "check" || signedEmail) return;
    let cancelled = false;
    let checking = false;
    let lastCheck = Date.now();

    async function checkConfirmation(force = false) {
      if (cancelled || checking || (document.hidden && !force)) return;
      checking = true;
      lastCheck = Date.now();
      try {
        const res = await fetch("/api/account", { cache: "no-store" });
        const data = res.ok ? ((await res.json()) as { signedIn?: boolean; email?: string }) : null;
        if (!cancelled && data?.signedIn && (!data.email || data.email.toLowerCase() === pendingEmail)) {
          cancelled = true;
          window.location.assign(after);
        }
      } catch {
        /* The person can still continue from the confirmation tab. */
      } finally {
        checking = false;
      }
    }

    let previous = "";
    try {
      previous = localStorage.getItem("zallud_confirmed") || "";
    } catch {
      /* Storage events and BroadcastChannel may still work. */
    }
    function notified() {
      try {
        previous = localStorage.getItem("zallud_confirmed") || previous;
      } catch {
        /* Continue without storage. */
      }
    }
    function onStorage(event: StorageEvent) {
      if (event.key === "zallud_confirmed" && event.newValue) {
        notified();
        void checkConfirmation(true);
      }
    }
    let channel: BroadcastChannel | null = null;
    try {
      channel = new BroadcastChannel("zallud-confirm");
      channel.onmessage = () => {
        notified();
        void checkConfirmation(true);
      };
    } catch {
      channel = null;
    }
    // Algunos navegadores no entregan el evento si la otra pestaña navega de inmediato.
    // Esta comprobación solo lee el almacenamiento local; consulta la sesión únicamente si hubo confirmación.
    const timer = window.setInterval(() => {
      try {
        const current = localStorage.getItem("zallud_confirmed") || "";
        if (current && current !== previous) {
          previous = current;
          void checkConfirmation(true);
        }
      } catch {
        /* Nothing to check. */
      }
    }, 1000);
    function onFocus() {
      if (Date.now() - lastCheck > 15000) void checkConfirmation();
    }
    window.addEventListener("storage", onStorage);
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onFocus);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
      channel?.close();
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onFocus);
    };
  }, [mode, signedEmail, pendingEmail, after]);

  async function resendConfirmation() {
    setBusy(true);
    try {
      const res = await fetch("/api/auth/resend", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: pendingEmail, ...(next === "/cuidado" ? { next } : {}) }),
      });
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      if (res.ok) setNotice(mail.resent);
      else if (data?.error === "rate") setNotice(mail.tooMany);
      else if (data?.error === "mail") setNotice(mail.mailFailed);
      else setNotice(text.accountDown);
    } catch {
      setNotice(text.accountDown);
    } finally {
      setBusy(false);
    }
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (mode === "forgot") return submitForgot(event);
    setNotice("");
    if (mode === "signup" && password.length < 8) {
      setNotice(text.passwordShort);
      return;
    }
    if (mode === "signup" && password !== confirm) {
      setNotice(text.passwordMismatch);
      return;
    }
    setBusy(true);
    try {
      const res = await fetch(mode === "signup" ? "/api/auth/signup" : "/api/auth/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email, password, ...(mode === "signup" && next === "/cuidado" ? { next } : {}) }),
      });
      const data = (await res.json().catch(() => null)) as { error?: string; confirm?: boolean } | null;
      if (res.ok && mode === "signup" && data?.confirm) {
        setPendingEmail(email.trim().toLowerCase());
        setPassword("");
        setConfirm("");
        setMode("check");
        return;
      }
      if (res.ok) {
        window.location.assign(after);
        return;
      }
      if (data?.error === "email") setNotice(text.emailBad);
      else if (data?.error === "password") setNotice(text.passwordShort);
      else if (data?.error === "exists") setNotice(text.accountExists);
      else if (data?.error === "credentials") setNotice(text.badCredentials);
      else if (data?.error === "unconfirmed") {
        setPendingEmail(email.trim().toLowerCase());
        setNotice(mail.unconfirmed);
      } else if (data?.error === "rate") setNotice(mail.tooMany);
      else if (data?.error === "mail") setNotice(mail.mailFailed);
      else setNotice(text.accountDown);
    } catch {
      setNotice(text.accountDown);
    } finally {
      setBusy(false);
    }
  }

  async function leave() {
    setBusy(true);
    await fetch("/api/auth/signout", { method: "POST" }).catch(() => undefined);
    window.location.assign("/");
  }

  const Frame = embedded ? "div" : "main";

  return (
    <Frame className="account">
      <LanguageSwitcher />
      <h1>{text.accountTitle}</h1>
      {signedEmail ? (
        <>
          <p className="account-lead">{text.signedAlready}</p>
          <p className="account-email">{signedEmail}</p>
          {familyCode ? (
            <>
              <p className="account-lead">{care.familyLead}</p>
              <p className="account-code" aria-label={care.familyCode}>
                {familyCode}
              </p>
              <button
                type="button"
                className="account-switch"
                onClick={() => {
                  void navigator.clipboard.writeText(familyCode).then(
                    () => setNotice(care.copied),
                    () => undefined,
                  );
                }}
              >
                {care.copyCode}
              </button>
            </>
          ) : null}
          <a className="invite account-home" href="/plans">
            {billingCopy(locale).plansLink}
          </a>
          <a className="invite account-home" href="/cuidado">
            {care.openBoard}
          </a>
          <button type="button" className="account-switch" onClick={() => void leave()} disabled={busy}>
            {text.signOut}
          </button>
        </>
      ) : mode === "check" ? (
        <>
          <h2 className="account-subtitle">{mail.checkTitle}</h2>
          <p className="account-lead">{mail.checkLead}</p>
          <p className="account-email">{pendingEmail}</p>
          <button type="button" className="invite" onClick={() => void resendConfirmation()} disabled={busy}>
            {mail.resend}
          </button>
          <button
            type="button"
            className="account-switch"
            onClick={() => {
              setMode("login");
              setNotice("");
            }}
          >
            {mail.backToSignIn}
          </button>
        </>
      ) : mode === "forgot" ? (
        <>
          <h2 className="account-subtitle">{mail.forgotTitle}</h2>
          <p className="account-lead">{mail.forgotLead}</p>
          <form className="account-form" onSubmit={(event) => void submitForgot(event)}>
            <label>
              {text.emailLabel}
              <input
                type="email"
                name="email"
                autoComplete="email"
                inputMode="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />
            </label>
            <button type="submit" className="invite" disabled={busy}>
              {mail.sendLink}
            </button>
          </form>
          <button
            type="button"
            className="account-switch"
            onClick={() => {
              setMode("login");
              setNotice("");
            }}
          >
            {mail.backToSignIn}
          </button>
        </>
      ) : (
        <>
          <p className="account-lead">{lead || text.accountLead}</p>
          <GoogleSignInButton
            locale={locale}
            onClick={() => void enterGmail()}
            onCredential={enterGoogleIdToken}
            disabled={busy}
          />
          <SocialSignInButtons
            locale={locale}
            onProvider={(provider) => void enterSocial(provider)}
            disabled={busy}
          />
          <form className="account-form" onSubmit={(event) => void submit(event)}>
            <label>
              {text.emailLabel}
              <input
                type="email"
                name="email"
                autoComplete="email"
                inputMode="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />
            </label>
            <label>
              {text.passwordLabel}
              <input
                type="password"
                name="password"
                autoComplete={mode === "signup" ? "new-password" : "current-password"}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
                minLength={mode === "signup" ? 8 : 1}
              />
            </label>
            {mode === "signup" ? (
              <label>
                {text.confirmLabel}
                <input
                  type="password"
                  name="confirm"
                  autoComplete="new-password"
                  value={confirm}
                  onChange={(event) => setConfirm(event.target.value)}
                  required
                  minLength={8}
                />
              </label>
            ) : null}
            <button type="submit" className="invite" disabled={busy}>
              {mode === "signup" ? text.createAccount : text.enterAccount}
            </button>
          </form>
          {mode === "login" ? (
            <button
              type="button"
              className="account-switch account-forgot"
              onClick={() => {
                setMode("forgot");
                setNotice("");
              }}
            >
              {mail.forgot}
            </button>
          ) : null}
          {notice === mail.unconfirmed && pendingEmail ? (
            <button type="button" className="account-switch" onClick={() => void resendConfirmation()} disabled={busy}>
              {mail.resend}
            </button>
          ) : null}
          <button
            type="button"
            className="account-switch"
            onClick={() => {
              setMode(mode === "signup" ? "login" : "signup");
              setNotice("");
            }}
          >
            {mode === "signup" ? text.haveAccount : text.needNewAccount}
          </button>
        </>
      )}
      <p className="notice" role="status" aria-live="polite">
        {notice}
      </p>
      {embedded ? null : <LegalFooter />}
    </Frame>
  );
}
