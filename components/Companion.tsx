"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { VoiceCall, type VoiceSessionPayload } from "@/lib/voice-call";

type Memory = { id: string; body: string };
type Line = { id: string; role: "user" | "assistant"; text: string };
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

export function Companion() {
  const [name, setName] = useState("");
  const [memories, setMemories] = useState<Memory[]>([]);
  const [persisted, setPersisted] = useState(false);
  const [phase, setPhase] = useState<Phase>("idle");
  const [lines, setLines] = useState<Line[]>([]);
  const [notice, setNotice] = useState("");
  const [draft, setDraft] = useState("");
  const [ready, setReady] = useState(false);
  const callRef = useRef<VoiceCall | null>(null);
  const audioRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const sessionRef = useRef<string | null>(null);
  const persistedRef = useRef(false);
  const memoriesRef = useRef<Memory[]>([]);
  const nameRef = useRef("");
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const runRef = useRef(0);
  const transcriptRef = useRef<HTMLDivElement | null>(null);
  const liveUser = useRef("");
  const liveAssistant = useRef("");

  useEffect(() => {
    memoriesRef.current = memories;
  }, [memories]);
  useEffect(() => {
    nameRef.current = name;
  }, [name]);
  useEffect(() => {
    persistedRef.current = persisted;
  }, [persisted]);

  useEffect(() => {
    const cachedName = localStorage.getItem(NAME_KEY) || "";
    const cachedMemories = readLocalMemories();
    setName(cachedName);
    setMemories(cachedMemories);
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/companion");
        if (!res.ok || cancelled) return;
        const data = (await res.json()) as {
          name?: string;
          memories?: Memory[];
          persisted?: boolean;
        };
        if (cancelled) return;
        if (data.persisted) {
          setPersisted(true);
          setName(data.name || cachedName);
          setMemories(Array.isArray(data.memories) ? data.memories : []);
          if (!data.name && cachedName) {
            void fetch("/api/companion", {
              method: "POST",
              headers: { "content-type": "application/json" },
              body: JSON.stringify({ name: cachedName }),
            });
          }
        }
      } catch {
        /* the call still works with the name kept on this device */
      } finally {
        if (!cancelled) setReady(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    transcriptRef.current?.scrollTo({ top: transcriptRef.current.scrollHeight });
  }, [lines]);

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
    runRef.current += 1;
    clearTimers();
    callRef.current?.stop();
    callRef.current = null;
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    void audioRef.current?.close();
    audioRef.current = null;
    const sessionId = sessionRef.current;
    sessionRef.current = null;
    if (sessionId) {
      void fetch("/api/sessions", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "end", id: sessionId }),
      });
    }
    setPhase("idle");
  }

  function rememberLocal(next: Memory[]) {
    if (!persistedRef.current) localStorage.setItem(MEMORY_KEY, JSON.stringify(next));
  }

  async function saveMemory(text: string) {
    const clean = text.trim().replace(/\s+/g, " ").slice(0, 280);
    if (!clean) return false;
    try {
      const res = await fetch("/api/memories", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ text: clean }),
      });
      const data = (await res.json().catch(() => null)) as {
        memory?: Memory;
        persisted?: boolean;
      } | null;
      if (!res.ok || !data?.memory) return false;
      const next = [...memoriesRef.current, data.memory].slice(-12);
      memoriesRef.current = next;
      setMemories(next);
      if (!data.persisted) rememberLocal(next);
      return true;
    } catch {
      return false;
    }
  }

  function postTurn(role: "user" | "assistant", text: string) {
    if (!sessionRef.current) return;
    void fetch("/api/turns", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        sessionId: sessionRef.current,
        role,
        transcript: text,
      }),
    });
  }

  function upsertLine(role: "user" | "assistant", text: string, final: boolean) {
    const live = role === "user" ? liveUser : liveAssistant;
    setLines((current) => {
      const copy = [...current];
      const last = copy[copy.length - 1];
      if (last && last.role === role && last.id.startsWith("live-")) {
        if (final) {
          copy[copy.length - 1] = { id: crypto.randomUUID(), role, text };
          live.current = "";
        } else {
          copy[copy.length - 1] = { ...last, text };
          live.current = text;
        }
        return copy;
      }
      if (!final) {
        live.current = text;
        return [...copy, { id: `live-${role}`, role, text }];
      }
      live.current = "";
      return [...copy, { id: crypto.randomUUID(), role, text }];
    });
    if (final) postTurn(role, text);
  }

  async function saveName(next: string) {
    const clean = next.trim().slice(0, 40);
    setName(clean);
    localStorage.setItem(NAME_KEY, clean);
    if (!clean) return;
    await fetch("/api/companion", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: clean }),
    }).catch(() => undefined);
  }

  async function talk() {
    if (phase === "connecting") return;
    if (phase === "speaking") {
      callRef.current?.interrupt();
      setPhase("listening");
      return;
    }
    if (phase === "listening") return;

    const run = runRef.current + 1;
    runRef.current = run;
    setNotice("");
    setLines([]);
    setPhase("connecting");
    let audioCtx: AudioContext;
    try {
      audioCtx = new AudioContext();
      await audioCtx.resume();
    } catch {
      setPhase("idle");
      setNotice("Este navegador no puede abrir el audio.");
      return;
    }
    audioRef.current = audioCtx;

    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
    } catch {
      void audioCtx.close();
      audioRef.current = null;
      setPhase("idle");
      setNotice("Zallud necesita el micrófono. Permítelo en el navegador y toca Hablar otra vez.");
      return;
    }
    streamRef.current = stream;
    if (runRef.current !== run) {
      stream.getTracks().forEach((track) => track.stop());
      void audioCtx.close();
      setPhase("idle");
      return;
    }

    let payload: VoiceSessionPayload & { expiresAt?: number };
    try {
      const res = await fetch("/api/voice/session", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name: nameRef.current,
          memories: memoriesRef.current,
        }),
      });
      if (res.status === 429) {
        throw new Error("rate");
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
      setNotice(
        error instanceof Error && error.message === "rate"
          ? "Hay muchas llamadas seguidas. Espera un momento y toca Hablar otra vez."
          : "La voz todavía no está lista. Revisa la conexión, o pídele a la familia que configure Grok.",
      );
      return;
    }

    const call = new VoiceCall({
      onPhase: (next) => setPhase(next),
      onUserText: (text, final) => upsertLine("user", text, final),
      onAssistantText: (text, final) => upsertLine("assistant", text, final),
      onUnexpectedClose: () => {
        hangup();
        setNotice("La llamada se cortó. Toca Hablar para seguir.");
      },
      saveMemory,
    });
    callRef.current = call;
    call.start(audioCtx, stream, payload);
    setPhase("listening");

    const started = await fetch("/api/sessions", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: "start", name: nameRef.current }),
    })
      .then((res) => res.json())
      .catch(() => null);
    if (started && typeof started.id === "string") sessionRef.current = started.id;

    if (typeof payload.expiresAt === "number") {
      const warnIn = payload.expiresAt * 1000 - Date.now() - 70_000;
      const stopIn = payload.expiresAt * 1000 - Date.now() - 20_000;
      if (warnIn > 0) {
        timers.current.push(
          setTimeout(() => {
            setNotice("La llamada termina en un minuto. Podrás tocar Hablar para seguir.");
          }, warnIn),
        );
      }
      if (stopIn > 0) {
        timers.current.push(
          setTimeout(() => {
            hangup();
            setNotice("La llamada llegó a su tiempo. Toca Hablar si quieres seguir.");
          }, stopIn),
        );
      }
    }
  }

  async function forget(id: string) {
    const next = memoriesRef.current.filter((memory) => memory.id !== id);
    memoriesRef.current = next;
    setMemories(next);
    rememberLocal(next);
    await fetch("/api/memories", {
      method: "DELETE",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id }),
    }).catch(() => undefined);
  }

  function sendDraft(event: FormEvent) {
    event.preventDefault();
    const text = draft.trim();
    if (!text || !callRef.current || phase === "idle" || phase === "connecting") return;
    setDraft("");
    upsertLine("user", text, true);
    callRef.current.sendText(text);
  }

  const buttonLabel =
    phase === "connecting"
      ? "Conectando…"
      : phase === "speaking"
        ? "Quiero hablar"
        : phase === "listening"
          ? "Te escucho"
          : "Hablar";

  return (
    <main className="shell">
      <header className="mast">
        <p className="brand">Zallud</p>
        <h1>Te acompaño con la voz.</h1>
      </header>

      <form
        className="name"
        onSubmit={(event) => {
          event.preventDefault();
          const field = event.currentTarget.elements.namedItem("nombre");
          const value = field instanceof HTMLInputElement ? field.value : name;
          void saveName(value);
        }}
      >
        <label htmlFor="nombre">¿Cómo te llamo?</label>
        <div className="name-row">
          <input
            id="nombre"
            name="nombre"
            value={name}
            autoComplete="given-name"
            maxLength={40}
            onChange={(event) => setName(event.target.value)}
            disabled={!ready || phase !== "idle"}
          />
          <button type="submit" className="secondary" disabled={!ready || phase !== "idle"}>
            Guardar
          </button>
        </div>
      </form>

      <button
        type="button"
        className={`talk ${phase}`}
        onClick={() => void talk()}
        disabled={phase === "connecting" || phase === "listening"}
      >
        {buttonLabel}
      </button>
      <p className="hint">Sube el volumen del aparato.</p>

      {phase !== "idle" ? (
        <button type="button" className="end" onClick={hangup}>
          Terminar
        </button>
      ) : null}

      <p className="notice" role="status" aria-live="polite">
        {notice}
      </p>

      <section className="transcript" ref={transcriptRef} aria-live="polite">
        {lines.length === 0 ? (
          <p className="empty">Aquí vas a leer lo que conversemos.</p>
        ) : (
          lines.map((line) => (
            <p key={line.id} className={line.role}>
              <span>{line.role === "assistant" ? "Zallud" : "Tú"}</span>
              {line.text}
            </p>
          ))
        )}
      </section>

      <form className="write" onSubmit={sendDraft}>
        <label htmlFor="escrito">O escríbeme</label>
        <div className="name-row">
          <input
            id="escrito"
            value={draft}
            maxLength={500}
            onChange={(event) => setDraft(event.target.value)}
            disabled={phase === "idle" || phase === "connecting"}
          />
          <button
            type="submit"
            className="secondary"
            disabled={phase === "idle" || phase === "connecting" || !draft.trim()}
          >
            Enviar
          </button>
        </div>
      </form>

      <section className="memories">
        <h2>Lo que recuerdo</h2>
        <p className="quiet">
          {persisted
            ? "Zallud guarda lo que le pides recordar."
            : "Por ahora los recuerdos se quedan en este aparato."}
        </p>
        {memories.length === 0 ? (
          <p className="empty">Pídeme que recuerde un nombre o una fecha.</p>
        ) : (
          <ul>
            {memories.map((memory) => (
              <li key={memory.id}>
                <span>{memory.body}</span>
                <button type="button" onClick={() => void forget(memory.id)}>
                  Olvidar
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <p className="safety">
        Si es una emergencia, llama al 131 en Chile, o al número de emergencias de tu país, y
        avisa a tu familia. Zallud acompaña. No reemplaza a un médico.
      </p>
      <p className="company">Salvazion Inc.</p>
    </main>
  );
}
