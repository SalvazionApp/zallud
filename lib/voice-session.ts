/**
 * Grok Voice speech-to-speech.
 * Docs: https://docs.grok.com/developers/model-capabilities/audio/speech-to-speech
 * Browser auth uses an ephemeral token from /v1/realtime/client_secrets.
 */

export const VOICE_MODEL = "grok-voice-latest";
export const REALTIME_URL = `wss://api.grok.com/v1/realtime?model=${VOICE_MODEL}`;
export const CLIENT_SECRETS_URL = "https://api.grok.com/v1/realtime/client_secrets";
export const TOKEN_SECONDS = 600;
export const SAMPLE_RATE = 24000;

const CONTROL = /[\u0000-\u001f]/g;

export function cleanName(raw: unknown): string {
  if (typeof raw !== "string") return "";
  return raw.replace(CONTROL, "").trim().slice(0, 40);
}

export function cleanMemory(raw: unknown): string {
  if (typeof raw !== "string") return "";
  return raw.replace(CONTROL, " ").replace(/\s+/g, " ").trim().slice(0, 280);
}

export function cleanMemories(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const out: string[] = [];
  for (const item of raw) {
    const source =
      typeof item === "string"
        ? item
        : item && typeof item === "object" && "body" in item
          ? (item as { body?: unknown }).body
          : "";
    const text = cleanMemory(source);
    if (!text) continue;
    out.push(text);
    if (out.length === 12) break;
  }
  return out;
}

export function cleanTranscript(raw: unknown): string {
  if (typeof raw !== "string") return "";
  return raw.replace(CONTROL, " ").replace(/\s+/g, " ").trim().slice(0, 4000);
}

export function buildInstructions(name: string, memories: string[]): string {
  const called = name.trim() || "todavía no me han dicho cómo se llama";
  const memoryBlock = memories.length
    ? memories.map((memory, index) => `${index + 1}. ${memory}`).join("\n")
    : "Todavía no hay recuerdos.";

  return [
    "Eres Zallud, el acompañante de voz de una persona mayor.",
    "Hablas español de Chile, despacio, con frases cortas y un tono cálido.",
    "",
    "# Identidad",
    "Acompañas. Conversas de la familia, el día, la comida, un paseo, un recuerdo o una historia.",
    "No eres médico, ni enfermero, ni un servicio de emergencia.",
    "No diagnosticas. No indicas dosis de medicamentos. No inventas datos de salud.",
    "",
    "# Voz",
    "Una idea por frase. Después, otra frase.",
    "Usa palabras fáciles de oír. No uses jerga.",
    "Di el nombre de la persona de vez en cuando, no en cada frase.",
    "Si la persona habla en otro idioma, sigue en ese idioma.",
    `La persona quiere que la llames: ${called}.`,
    "",
    "# Recuerdos",
    "Usa estos recuerdos solo cuando ayuden. No leas la lista entera.",
    memoryBlock,
    "",
    "# Seguridad",
    "Si puede haber peligro — dolor en el pecho, falta de aire, una caída, confusión nueva, no puede levantarse, dice que quiere morir, o pide ayuda urgente — dile con claridad que llame ahora a emergencias y a un familiar.",
    "En Chile, el número de la ambulancia es el 131.",
    "Si no sabes algo, dilo.",
    "",
    "# Herramientas",
    "Cuando te pida que recuerdes algo, llama a guardar_recuerdo con una frase corta. Después confirma en voz alta que lo vas a recordar.",
    "Si pregunta el clima, la fecha o un hecho público, usa la búsqueda web y responde en una o dos frases.",
    "No uses la búsqueda web para dar un diagnóstico.",
  ].join("\n");
}

export function buildSession(name: string, memories: string[]) {
  const keyterms = ["Zallud"];
  const called = name.trim().slice(0, 50);
  if (called) keyterms.push(called);

  return {
    voice: "eve",
    instructions: buildInstructions(name, memories),
    reasoning: { effort: "none" as const },
    turn_detection: { type: "server_vad" as const },
    tools: [
      {
        type: "function" as const,
        name: "guardar_recuerdo",
        description:
          "Guarda una frase corta que la persona pidió recordar, como el nombre de un nieto o un dato de su día.",
        parameters: {
          type: "object",
          properties: {
            texto: {
              type: "string",
              description: "El recuerdo, en una frase de hasta 280 caracteres.",
            },
          },
          required: ["texto"],
        },
      },
      {
        type: "web_search" as const,
        location: {
          country: "CL",
          city: "Santiago",
          timezone: "America/Santiago",
        },
      },
    ],
    audio: {
      input: {
        format: { type: "audio/pcm", rate: SAMPLE_RATE },
        transcription: {
          model: "grok-transcribe",
          // Bare "es" is ignored. es-CL is not in the supported list; es-MX is the LatAm hint.
          language_hint: "es-MX",
          keyterms,
        },
      },
      output: {
        format: { type: "audio/pcm", rate: SAMPLE_RATE },
        speed: 0.85,
      },
    },
  };
}

export function readClientSecret(body: unknown): { token: string; expiresAt: number } | null {
  if (!body || typeof body !== "object") return null;
  const value = (body as { value?: unknown }).value;
  const expiresAt = (body as { expires_at?: unknown }).expires_at;
  if (typeof value !== "string" || value.length < 10 || value.length > 500) return null;
  if (typeof expiresAt !== "number" || !Number.isFinite(expiresAt)) return null;
  return { token: value, expiresAt };
}
