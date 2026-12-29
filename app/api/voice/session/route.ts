import { consentRequired, hasConsent } from "@/lib/consent-server";
import { actor } from "@/lib/companion-id";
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
  const access = await actor();
  // No account: ask to create one before anything else (the 3-day trial starts at account creation).
  if (!access.signedIn) {
    return Response.json(
      { error: "account", access: "account", plan: null },
      { status: 402, headers: { "Cache-Control": "no-store" } },
    );
  }
  if (!(await hasConsent(access))) return consentRequired();
  const loaded = await loadAccess(access);
  const state = loaded.state;

  // Access rules: no account -> ask to create one (the 3-day trial starts at account creation).
  // Trial ended -> blocked until a plan is chosen. Paid plan -> monthly minute quota.
  let brief: VoiceBrief;
  let blocked: "trial_ended" | "quota" | "account" | null = null;
  if (!access.signedIn || state.kind === "anonymous") {
    // The trial starts at account creation, so there is no voice without an account.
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

  // First-conversation subscribe prompt: only for accounts on the trial, only once, and only if the
  // recorded conversation time plus this call can reach 15 minutes.
  const promptEligible =
    brief.access === "trial" && !loaded.promptShown && loaded.spokenSeconds < FIRST_PROMPT_SECONDS + TOKEN_SECONDS;
  const promptAfterSeconds = Math.max(0, FIRST_PROMPT_SECONDS - loaded.spokenSeconds);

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
      url: realtimeUrl(agentId),
      access: brief.access,
      prompt: { eligible: promptEligible, afterSeconds: promptAfterSeconds },
      session: buildSession(name, memories, voiceId, agentId, brief, parseLocale(body?.locale)),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
