import { companionId } from "@/lib/companion-id";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { loadCompanion } from "@/lib/store";
import {
  CLIENT_SECRETS_URL,
  REALTIME_URL,
  TOKEN_SECONDS,
  VOICE_MODEL,
  buildSession,
  cleanMemories,
  cleanName,
  readClientSecret,
} from "@/lib/voice-session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 15;

export async function POST(req: Request) {
  const limited = rateLimit(`voice:${clientIp(req)}`, 8, 10 * 60 * 1000);
  if (!limited.ok) {
    return Response.json(
      { error: "rate" },
      { status: 429, headers: { "Retry-After": String(limited.retryAfterSec) } },
    );
  }

  const key = process.env.XAI_API_KEY?.trim() || "";
  if (!key) {
    console.error(JSON.stringify({ service: "zallud", route: "voice", code: "unconfigured" }));
    return Response.json({ error: "unavailable" }, { status: 503 });
  }

  const body = await req.json().catch(() => ({}));
  const id = await companionId();
  const stored = await loadCompanion(id);
  const name = cleanName(body?.name) || stored.name;
  const memories = stored.persisted
    ? stored.memories.map((memory) => memory.body)
    : cleanMemories(body?.memories);

  let upstream: Response;
  try {
    upstream = await fetch(CLIENT_SECRETS_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ expires_after: { seconds: TOKEN_SECONDS } }),
      signal: AbortSignal.timeout(12_000),
    });
  } catch {
    console.error(JSON.stringify({ service: "zallud", route: "voice", code: "timeout" }));
    return Response.json({ error: "unavailable" }, { status: 503 });
  }

  const secret = readClientSecret(await upstream.json().catch(() => null));
  if (!upstream.ok || !secret) {
    console.error(
      JSON.stringify({
        service: "zallud",
        route: "voice",
        code: "upstream",
        status: upstream.status,
      }),
    );
    return Response.json({ error: "unavailable" }, { status: 503 });
  }

  return Response.json(
    {
      token: secret.token,
      expiresAt: secret.expiresAt,
      model: VOICE_MODEL,
      url: REALTIME_URL,
      session: buildSession(name, memories),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
