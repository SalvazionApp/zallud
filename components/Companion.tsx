"use client";

import { useEffect, useRef, useState } from "react";
import { ConsentGate } from "@/components/ConsentGate";
import { HeroVideo } from "@/components/HeroVideo";
import { HomeFooter } from "@/components/HomeFooter";
import { PlanPromptCard } from "@/components/PlanPromptCard";
import { HeaderBar } from "@/components/SiteChrome";
import { VoiceOrb, type VoiceTaps } from "@/components/VoiceOrb";
import { clearBrowserConsent, consentSubject, consentValid, makeConsent, readBrowserConsent, saveServerConsent, storeBrowserConsent } from "@/lib/consent";
import { textFor } from "@/lib/copy";
import { localeMeta, type Locale } from "@/lib/locale";
import { useLocale } from "@/lib/locale-context";
import { billingCopy } from "@/lib/billing-copy";
import { guestText } from "@/lib/guest-copy";
import { guestInviteInstruction } from "@/lib/voice-session";
import { speak } from "@/lib/speak";
import { VoiceCall, type VoiceSessionPayload, type VoiceToolResult } from "@/lib/voice-call";

/** Ronda 10: en mobile el título va en 3 líneas con cortes por idioma que acortan la línea más larga,
 *  para que un solo tamaño común sea lo más grande posible. En escritorio los saltos móviles no se muestran
 *  y el título sigue en 2 líneas: la primera frase y la segunda frase. */
const titleMobile: Record<Locale, [string, string, string, string]> = {
  // [inicio de la 1.ª frase, resto de la 1.ª frase, inicio de la 2.ª frase, resto de la 2.ª frase]
  es: ["Compañía y cuidado", "por voz", "para", "personas mayores."],
  en: ["Company and", "care by voice", "", "for older adults."],
  fr: ["Compagnie et soin", "par la voix", "pour les", "personnes âgées."],
  it: ["Compagnia e", "cura a voce", "per le", "persone anziane."],
  pt: ["Companhia e", "cuidado por voz", "para", "pessoas idosas."],
};

type Memory = { id: string; body: string };
type Phase = "idle" | "connecting" | "listening" | "speaking";

const NAME_KEY = "zallud_name";
const MEMORY_KEY = "zallud_memories";

function readLocalMemories(): Memory[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(MEMORY_KEY) || "[]") as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is Memory =>
          !!item &&
          typeof item === "object" &&
          typeof (item as Memory).id === "string" &&
          typeof (item as Memory).body === "string",
      )
      .slice(-12);
  } catch {
    return [];
  }
}

export function Companion({ conversationApp = false }: { conversationApp?: boolean }) {
  const { locale } = useLocale();
  const text = textFor(locale);
  const [phase, setPhase] = useState<Phase>("idle");
  const [notice, setNotice] = useState("");
  const [asking, setAsking] = useState(false);
  const subjectRef = useRef<string | null>(null);
  const consentSaveRef = useRef<ReturnType<typeof saveServerConsent> | null>(null);
  const [blocked, setBlocked] = useState<"trial_ended" | "quota" | "account" | "guest_ended" | "guest_used" | "guest_cap" | null>(null);
  const [handoffAvailable, setHandoffAvailable] = useState(false);
  const [handoffBusy, setHandoffBusy] = useState(false);
  const [showPlans, setShowPlans] = useState(false);
  // Ronda 5b: el círculo animado con el logo solo aparece al entrar a conversar.
  const [entered, setEntered] = useState(false);
  const callRef = useRef<VoiceCall | null>(null);
  const audioRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const sessionRef = useRef<string | null>(null);
  const persistedRef = useRef(false);
  const memoriesRef = useRef<Memory[]>([]);
  const nameRef = useRef("");
  const signedInRef = useRef(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const runRef = useRef(0);
  const startedAt = useRef(0);
  const phaseRef = useRef<Phase>("idle");
  const localeRef = useRef(locale);
  const tapsRef = useRef<VoiceTaps>({ mic: null, voice: null });

  localeRef.current = locale;

  function say(message: string) {
    speak(message, localeMeta[localeRef.current].speechLang);
  }

  function words() {
    return textFor(localeRef.current);
  }

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  useEffect(() => {
    nameRef.current = localStorage.getItem(NAME_KEY) || "";
    memoriesRef.current = readLocalMemories();
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/account");
        if (!res.ok || cancelled) return;
        const data = (await res.json()) as {
          signedIn?: boolean;
          email?: string;
          name?: string;
          memories?: Memory[];
          persisted?: boolean;
        };
        signedInRef.current = Boolean(data.signedIn);
        subjectRef.current = consentSubject(Boolean(data.signedIn), data.email || "");
        if (data.signedIn && conversationApp) {
          void fetch("/api/account/handoff")
            .then((hRes) => (hRes.ok ? hRes.json() : null))
            .then((hData: { available?: boolean } | null) => {
              if (!cancelled && hData?.available) setHandoffAvailable(true);
            })
            .catch(() => undefined);
        }
        if (data.persisted) {
          persistedRef.current = true;
          nameRef.current = data.name || nameRef.current;
          memoriesRef.current = Array.isArray(data.memories) ? data.memories : [];
          if (!data.name && nameRef.current && consentValid(readBrowserConsent(), subjectRef.current)) {
            void fetch("/api/companion", {
              method: "POST",
              headers: { "content-type": "application/json" },
              body: JSON.stringify({ name: nameRef.current }),
            });
          }
        }
      } catch {
        /* the conversation still starts with what this device remembers */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const aviso = params.get("aviso");
    const plan = params.get("plan");
    const lines = words();
    if (!conversationApp && (plan === "listo" || plan === "premium" || aviso === "hola")) {
      window.location.replace("/app" + window.location.search + window.location.hash);
      return;
    }
    if (conversationApp) {
      if (aviso === "hola") setNotice(lines.signedIn);
      else if (aviso === "entrar") setNotice(lines.signInFailed);
      else if (plan === "listo" || plan === "premium") setNotice(lines.paid);
    }
    if (aviso === "hola") say(lines.signedIn);
    else if (aviso === "entrar") say(lines.signInFailed);
    else if (plan === "listo" || plan === "premium") say(lines.paid);
    else if (plan === "volver") say(lines.payFailed);
    if (aviso || plan) window.history.replaceState({}, "", conversationApp ? "/app" : "/");
    // Spoken once, in the language already chosen on this visit.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    return () => {
      hangup();
    };
    // The unmount cleanup closes the live call once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function clearTimers() {
    for (const timer of timers.current) clearTimeout(timer);
    timers.current = [];
  }

  function hangup() {
    setEntered(false);
    runRef.current += 1;
    clearTimers();
    callRef.current?.stop();
    callRef.current = null;
    tapsRef.current = { mic: null, voice: null };
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    void audioRef.current?.close();
    audioRef.current = null;
    const sessionId = sessionRef.current;
    sessionRef.current = null;
    startedAt.current = 0;
    if (sessionId) {
      void fetch("/api/sessions", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "end", id: sessionId }),
      });
    }
    setPhase("idle");
  }

  function postTurn(role: "user" | "assistant", transcript: string) {
    if (!sessionRef.current) return;
    void fetch("/api/turns", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ sessionId: sessionRef.current, role, transcript }),
    });
  }

  async function saveName(next: string) {
    const clean = next.trim().replace(/\s+/g, " ").slice(0, 40);
    if (!clean) return false;
    nameRef.current = clean;
    localStorage.setItem(NAME_KEY, clean);
    await fetch("/api/companion", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: clean }),
    }).catch(() => undefined);
    return true;
  }

  async function saveMemory(body: string) {
    const clean = body.trim().replace(/\s+/g, " ").slice(0, 280);
    if (!clean) return false;
    try {
      const res = await fetch("/api/memories", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ text: clean }),
      });
      const data = (await res.json().catch(() => null)) as { memory?: Memory; persisted?: boolean } | null;
      if (!res.ok || !data?.memory) return false;
      const next = [...memoriesRef.current, data.memory].slice(-12);
      memoriesRef.current = next;
      if (!data.persisted) localStorage.setItem(MEMORY_KEY, JSON.stringify(next));
      return true;
    } catch {
      return false;
    }
  }

  async function onTool(name: string, args: Record<string, unknown>): Promise<VoiceToolResult> {
    const lines = words();
    if (name === "guardar_nombre" && typeof args.nombre === "string") {
      const ok = await saveName(args.nombre);
      return { ok, siguiente: ok ? lines.nameSaved : lines.nameFailed };
    }
    if (name === "guardar_recuerdo" && typeof args.texto === "string") {
      const ok = await saveMemory(args.texto);
      return { ok, siguiente: ok ? lines.memorySaved : lines.memoryFailed };
    }
    if (name === "entrar_gmail") {
      // El botón oficial de Google necesita un toque de la persona: la llevamos a /account.
      return {
        ok: true,
        siguiente: signedInRef.current ? lines.accountOpen : lines.gmailOpen,
        leaveUrl: `${window.location.origin}/account`,
      };
    }
    if (name === "abrir_cuenta") {
      return {
        ok: true,
        siguiente: lines.accountOpen,
        leaveUrl: `${window.location.origin}/account`,
      };
    }
    if (name === "abrir_pago") {
      if (!signedInRef.current) return { ok: false, siguiente: lines.needAccount };
      return {
        ok: true,
        siguiente: lines.payOpen,
        leaveUrl: `${window.location.origin}/plans`,
      };
    }
    return { ok: false, siguiente: lines.keepTalking };
  }

  async function refreshSubject() {
    try {
      const res = await fetch("/api/account");
      if (!res.ok) return;
      const data = (await res.json()) as { signedIn?: boolean; email?: string };
      signedInRef.current = Boolean(data.signedIn);
      subjectRef.current = consentSubject(Boolean(data.signedIn), data.email || "");
    } catch {
      /* Falls back to the last known subject; the server checks it again. */
    }
  }

  async function acceptConsent(improve: boolean) {
    setAsking(false);
    if (!subjectRef.current) await refreshSubject();
    const record = makeConsent(subjectRef.current ?? consentSubject(false, ""), localeRef.current, improve);
    storeBrowserConsent(record);
    // Saved while the audio starts, so the tap still unlocks sound on iPhone. talk() waits for it.
    consentSaveRef.current = saveServerConsent(record);
    await talk();
  }

  async function talk() {
    if (phaseRef.current === "connecting") return;
    if (phaseRef.current === "listening" || phaseRef.current === "speaking") {
      hangup();
      return;
    }
    setEntered(true);

    if (!subjectRef.current) await refreshSubject();
    if (!consentValid(readBrowserConsent(), subjectRef.current ?? undefined)) {
      setAsking(true);
      return;
    }

    const run = runRef.current + 1;
    runRef.current = run;
    setNotice("");
    setBlocked(null);
    setPhase("connecting");
    const lines = words();
    let audioCtx: AudioContext;
    try {
      audioCtx = new AudioContext();
      await audioCtx.resume();
    } catch {
      setPhase("idle");
      setNotice(lines.noAudio);
      say(lines.noAudio);
      return;
    }
    audioRef.current = audioCtx;

    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
    } catch {
      void audioCtx.close();
      audioRef.current = null;
      setPhase("idle");
      setNotice(lines.needMic);
      say(lines.needMic);
      return;
    }
    streamRef.current = stream;
    if (runRef.current !== run) {
      stream.getTracks().forEach((track) => track.stop());
      void audioCtx.close();
      setPhase("idle");
      return;
    }

    let payload: VoiceSessionPayload & {
      expiresAt?: number;
      guest?: { limitSeconds?: number; inviteAfterSeconds?: number };
      prompt?: { eligible?: boolean; afterSeconds?: number };
    };
    try {
      if (consentSaveRef.current) {
        const saved = await consentSaveRef.current;
        consentSaveRef.current = null;
        if (saved !== "ok") {
          clearBrowserConsent();
          throw new Error(saved === "account" ? "account" : "unavailable");
        }
      }
      const res = await fetch("/api/voice/session", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name: nameRef.current,
          memories: memoriesRef.current,
          locale: localeRef.current,
        }),
      });
      if (res.status === 429) {
        const rateBody = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(rateBody?.error === "guest_cap" ? "guest_cap" : "rate");
      }
      if (res.status === 403) throw new Error("consent");
      if (res.status === 402) {
        const blockedBody = (await res.json().catch(() => null)) as { error?: string } | null;
        const reason = blockedBody?.error;
        throw new Error(
          reason === "quota" || reason === "account" || reason === "guest_used" ? reason : "trial_ended",
        );
      }
      if (!res.ok) throw new Error("unavailable");
      payload = (await res.json()) as VoiceSessionPayload & { expiresAt?: number };
      if (!payload.token || !payload.url || !payload.session) throw new Error("unavailable");
      if (runRef.current !== run) throw new Error("cancelled");
    } catch (error) {
      stream.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
      void audioCtx.close();
      audioRef.current = null;
      setPhase("idle");
      if (error instanceof Error && error.message === "cancelled") return;
      if (error instanceof Error && error.message === "consent") {
        clearBrowserConsent();
        await refreshSubject();
        setAsking(true);
        return;
      }
      const code = error instanceof Error ? error.message : "";
      if (code === "trial_ended" || code === "quota" || code === "account" || code === "guest_used" || code === "guest_cap") {
        const copy = billingCopy(localeRef.current);
        const g = guestText(localeRef.current);
        const message =
          code === "quota"
            ? copy.blockedQuota
            : code === "account"
              ? copy.needsAccount
              : code === "guest_used"
                ? g.guestUsed
                : code === "guest_cap"
                  ? g.guestCap
                  : copy.blockedTrialEnded;
        setBlocked(code);
        setNotice(message);
        say(message);
        return;
      }
      const message = code === "rate" ? lines.rate : lines.voiceDown;
      setNotice(message);
      say(message);
      return;
    }

    const call = new VoiceCall({
      greet: lines.greet,
      onPhase: (next) => setPhase(next),
      onUserText: (transcript, final) => {
        if (final) postTurn("user", transcript);
      },
      onAssistantText: (transcript, final) => {
        if (final) postTurn("assistant", transcript);
      },
      onUnexpectedClose: () => {
        hangup();
        const message = words().dropped;
        setNotice(message);
        say(message);
      },
      onTool,
      onLeave: (url) => {
        window.location.assign(url);
      },
    });
    callRef.current = call;
    call.start(audioCtx, stream, payload);
    tapsRef.current = call.taps();
    startedAt.current = Date.now();
    setPhase("listening");
    setBlocked(null);

    if (payload.guest && typeof payload.guest.limitSeconds === "number") {
      const inviteWait = Math.max(10, Number(payload.guest.inviteAfterSeconds) || 255) * 1000;
      const endWait = Math.max(15, Number(payload.guest.limitSeconds) || 300) * 1000;
      timers.current.push(
        setTimeout(() => {
          if (runRef.current !== run) return;
          callRef.current?.nudge(guestInviteInstruction(localeRef.current));
        }, inviteWait),
      );
      timers.current.push(
        setTimeout(() => {
          if (runRef.current !== run) return;
          hangup();
          const message = guestText(localeRef.current).guestEnded;
          setBlocked("guest_ended");
          setNotice(message);
          say(message);
        }, endWait),
      );
    } else if (payload.prompt?.eligible) {
      const wait = Math.max(0, Number(payload.prompt.afterSeconds) || 0) * 1000;
      timers.current.push(setTimeout(() => void showSubscribePrompt(run), wait));
    }

    const started = await fetch("/api/sessions", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: "start", name: nameRef.current }),
    })
      .then((res) => res.json())
      .catch(() => null);
    if (started && typeof started.id === "string") sessionRef.current = started.id;

    if (!payload.guest && typeof payload.expiresAt === "number") {
      const stopIn = payload.expiresAt * 1000 - Date.now() - 20_000;
      if (stopIn > 0) {
        timers.current.push(
          setTimeout(() => {
            hangup();
            const message = words().timedOut;
            setNotice(message);
            say(message);
          }, stopIn),
        );
      }
    }
  }

  async function showSubscribePrompt(run: number) {
    if (runRef.current !== run || !callRef.current) return;
    const res = await fetch("/api/billing/prompt", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ locale: localeRef.current }),
    }).catch(() => null);
    const data = res && res.ok ? ((await res.json().catch(() => null)) as { show?: boolean; instruction?: string } | null) : null;
    if (!data?.show || runRef.current !== run || !callRef.current) return;
    if (data.instruction) callRef.current.nudge(data.instruction);
    setShowPlans(true);
  }

  async function resolveHandoff(action: "move" | "discard") {
    setHandoffBusy(true);
    try {
      const res = await fetch("/api/account/handoff", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action }),
      });
      if (res.ok) {
        setHandoffAvailable(false);
        const g = guestText(localeRef.current);
        setNotice(action === "move" ? g.handoffMoved : g.handoffDiscarded);
        if (action === "move") {
          const acc = await fetch("/api/account").then((r) => (r.ok ? r.json() : null)).catch(() => null);
          if (acc) {
            if (typeof acc.name === "string" && acc.name) nameRef.current = acc.name;
            if (Array.isArray(acc.memories)) memoriesRef.current = acc.memories;
          }
        }
      }
    } finally {
      setHandoffBusy(false);
    }
  }

  const talkLabel = phase === "idle" ? text.talk : phase === "connecting" ? text.connecting : text.end;

  return (
    <main className={`hero-home${entered || phase !== "idle" ? " in-talk" : ""}`}>
      <div className="hero-backdrop" aria-hidden="true" />
      <HeroVideo />
      <div className="hero-veil" aria-hidden="true" />
      <HeaderBar priority logoHref={conversationApp ? "/" : "/app"} />
      <div className="stage">
      <h1>
        <span>
          {titleMobile[locale][0]}
          <br className="title-mbr" />
          {" "}
          {titleMobile[locale][1]}
        </span>
        <span className="title-tail">
          {titleMobile[locale][2] ? (
            <>
              <span className="title-mspace"> </span>
              {titleMobile[locale][2]}
              <br className="title-mbr" />
              {" "}
            </>
          ) : (
            <br className="title-mbr" />
          )}
          {titleMobile[locale][3]}
        </span>
      </h1>
      {entered || phase !== "idle" ? (
        <div className="orbit">
          <VoiceOrb phase={phase} taps={tapsRef} />
          <button
            type="button"
            className={`mark ${phase}`}
            aria-label={talkLabel}
            onClick={() => void talk()}
            disabled={phase === "connecting"}
          />
        </div>
      ) : null}
      {!conversationApp ? (
        <a className="invite home-app-link" href="/app">
          {text.talk}
        </a>
      ) : (
        <button type="button" className="invite" onClick={() => void talk()} disabled={phase === "connecting"}>
          {phase === "listening" || phase === "speaking" ? text.end : text.talk}
        </button>
      )}
      <p className="notice" role="status" aria-live="polite">
        {notice}
      </p>
      {blocked ? (
        <a
          className="invite"
          href={
            blocked === "account" || blocked === "guest_ended" || blocked === "guest_used" || blocked === "guest_cap"
              ? "/account"
              : "/plans"
          }
        >
          {blocked === "guest_ended" || blocked === "guest_used" || blocked === "guest_cap"
            ? guestText(locale).createFreeAccount
            : blocked === "account"
              ? text.accountTitle || billingCopy(locale).seePlans
              : billingCopy(locale).seePlans}
        </a>
      ) : null}
      {handoffAvailable ? (
        <div className="plan-prompt handoff-card" role="dialog" aria-modal="false">
          <p className="plan-prompt-title">{guestText(locale).handoffTitle}</p>
          <p className="plan-prompt-body">{guestText(locale).handoffBody}</p>
          <div className="plan-prompt-actions">
            <button type="button" className="invite" disabled={handoffBusy} onClick={() => void resolveHandoff("move")}>
              {guestText(locale).handoffMove}
            </button>
            <button type="button" className="account-switch" disabled={handoffBusy} onClick={() => void resolveHandoff("discard")}>
              {guestText(locale).handoffDiscard}
            </button>
          </div>
        </div>
      ) : null}
      {showPlans ? <PlanPromptCard locale={locale} onClose={() => setShowPlans(false)} /> : null}
      </div>
      <HomeFooter />
      {asking ? (
        <ConsentGate guest={!signedInRef.current} onAccept={(improve) => void acceptConsent(improve)} onDecline={() => {
            setAsking(false);
            setEntered(false);
          }} />
      ) : null}
    </main>
  );
}
