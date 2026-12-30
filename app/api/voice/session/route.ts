import { consentRequired, hasConsent } from "@/lib/consent-server";
import { actor } from "@/lib/companion-id";
import { claimGuestTrial, releaseGuestTrial } from "@/lib/guest-trial";
import { FIRST_PROMPT_SECONDS } from "@/lib/plans";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { loadAccess, loadCompanion } from "@/lib/store";
import {
  CLIENT_SECRETS_URL,
  TOKEN_SECONDS,
  VOICE_MODEL,
  buildSession,
  cleanMemories,
  cleanName,
  readAgentId,
  readClientSecret,
  readVoiceId,
  realtimeUrl,
  type VoiceBrief,
} from "@/lib/voice-session";
import { parseLocale } from "@/lib/locale";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 15;

export async function POST(req: Request) {
  const ip = clientIp(req);
  const limited = rateLimit(`voice:${ip}`, 8, 10 * 60 * 1000);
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
  const access = await actor();
  let guestClaim: { deviceId: string; reused: boolean } | null = null;

  let brief: VoiceBrief;
  let tokenSeconds = TOKEN_SECONDS;
  let guestLimit: { limitSeconds: number; inviteAfterSeconds: number; expiresAt: number } | null = null;
  let promptEligible = false;
  let promptAfterSeconds = 0;

  if (!access.signedIn) {
    // Prueba sin cuenta: 5 minutos por dispositivo, con cookie firmada, consentimiento y tope diario atómico.
    if (!access.verifiedDevice) {
      return Response.json({ error: "unavailable" }, { status: 503, headers: { "Cache-Control": "no-store" } });
    }
    if (!(await hasConsent(access))) return consentRequired();

    const claimed = await claimGuestTrial(access.id, ip);
    if (claimed.status === "unavailable") {
      // Fail closed: si el limitador no está disponible, no se entregan tokens de invitado.
      return Response.json({ error: "unavailable" }, { status: 503, headers: { "Cache-Control": "no-store" } });
    }
    if (claimed.status === "used") {
      return Response.json(
        { error: "guest_used", access: "guest_used", plan: null },
        { status: 402, headers: { "Cache-Control": "no-store" } },
      );
    }
    if (claimed.status === "cap") {
      return Response.json(
        { error: "guest_cap", access: "guest_cap", plan: null },
        { status: 429, headers: { "Cache-Control": "no-store" } },
      );
    }

    guestClaim = { deviceId: access.id, reused: claimed.reused };
    tokenSeconds = claimed.remainingSeconds;
    guestLimit = {
      limitSeconds: claimed.remainingSeconds,
      inviteAfterSeconds: Math.max(15, claimed.remainingSeconds - 45),
      expiresAt: claimed.expiresAt,
    };
    brief = {
      signedIn: false,
      access: "guest",
      plan: null,
      minutesLeft: Math.max(1, Math.ceil(claimed.remainingSeconds / 60)),
      email: "",
      limited: true,
    };
  } else {
    if (!(await hasConsent(access))) return consentRequired();
    const loaded = await loadAccess(access);
    const state = loaded.state;

    let blocked: "trial_ended" | "quota" | "account" | null = null;
    if (state.kind === "anonymous") {
      blocked = "account";
      brief = { signedIn: false, access: "account", plan: null, minutesLeft: null, email: "", limited: true };
    } else if (state.kind === "trial_ended") {
      blocked = "trial_ended";
      brief = { signedIn: true, access: "trial_ended", plan: null, minutesLeft: 0, email: access.email, limited: true };
    } else if (state.kind === "paid") {
      const left = loaded.minutesLeft ?? 0;
      if (loaded.usedSeconds >= state.monthlyMinutes * 60) blocked = "quota";
      brief = {
        signedIn: true,
        access: "paid",
        plan: state.plan,
        minutesLeft: left,
        email: access.email,
        limited: blocked === "quota",
      };
    } else {
      brief = {
        signedIn: true,
        access: "trial",
        plan: null,
        minutesLeft: null,
        trialDaysLeft: state.daysLeft,
        email: access.email,
        limited: false,
      };
    }

    if (blocked) {
      return Response.json(
        { error: blocked, access: brief.access, plan: brief.plan },
        { status: 402, headers: { "Cache-Control": "no-store" } },
      );
    }

    promptEligible =
      brief.access === "trial" && !loaded.promptShown && loaded.spokenSeconds < FIRST_PROMPT_SECONDS + TOKEN_SECONDS;
    promptAfterSeconds = Math.max(0, FIRST_PROMPT_SECONDS - loaded.spokenSeconds);
  }

  const stored = await loadCompanion(access);
  const name = cleanName(body?.name) || stored.name;
  const memories = stored.persisted
    ? stored.memories.map((memory) => memory.body)
    : cleanMemories(body?.memories);

  const agentId = readAgentId(process.env.XAI_AGENT_ID);
  const voiceId = readVoiceId(process.env.XAI_VOICE_ID);

  let upstream: Response;
  try {
    upstream = await fetch(CLIENT_SECRETS_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ expires_after: { seconds: tokenSeconds } }),
      signal: AbortSignal.timeout(12_000),
    });
  } catch {
    console.error(JSON.stringify({ service: "zallud", route: "voice", code: "timeout" }));
    if (guestClaim) await releaseGuestTrial(guestClaim.deviceId, guestClaim.reused);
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
    // Si no hubo token, la prueba sin cuenta no se consume: se libera el reclamo y los topes.
    if (guestClaim) await releaseGuestTrial(guestClaim.deviceId, guestClaim.reused);
    return Response.json({ error: "unavailable" }, { status: 503 });
  }

  const expiresAt = guestLimit ? Math.min(secret.expiresAt, guestLimit.expiresAt) : secret.expiresAt;

  return Response.json(
    {
      token: secret.token,
      expiresAt,
      model: VOICE_MODEL,
      url: realtimeUrl(agentId),
      access: brief.access,
      ...(guestLimit
        ? { guest: { limitSeconds: guestLimit.limitSeconds, inviteAfterSeconds: guestLimit.inviteAfterSeconds } }
        : {}),
      prompt: { eligible: promptEligible, afterSeconds: promptAfterSeconds },
      session: buildSession(name, memories, voiceId, agentId, brief, parseLocale(body?.locale)),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
