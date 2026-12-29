import { actor } from "@/lib/companion-id";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { listCalls, loadAccess, loadCompanion } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const limited = rateLimit(`account:${clientIp(req)}`, 60, 10 * 60 * 1000);
  if (!limited.ok) {
    return Response.json(
      { error: "rate" },
      { status: 429, headers: { "Retry-After": String(limited.retryAfterSec) } },
    );
  }
  const access = await actor();
  if (!access.signedIn) {
    const profile = await loadCompanion(access);
    return Response.json(
      {
        signedIn: false,
        email: "",
        name: profile.name,
        access: "anonymous",
        plan: null,
        premium: false,
        minutesLeft: null,
        calls: [],
        memories: profile.memories,
        persisted: profile.persisted,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  }
  const profile = await loadCompanion(access);
  const loaded = await loadAccess(access);
  const state = loaded.state;
  const calls = await listCalls(access);
  return Response.json(
    {
      signedIn: true,
      email: access.email,
      name: profile.name,
      access: state.kind,
      plan: state.kind === "paid" ? state.plan : null,
      premium: state.kind === "paid",
      trialEndsAt: state.kind === "trial" ? new Date(state.endsAt).toISOString() : null,
      trialDaysLeft: state.kind === "trial" ? state.daysLeft : null,
      paidUntil: state.kind === "paid" && state.until ? new Date(state.until).toISOString() : null,
      minutesLeft: state.kind === "paid" ? loaded.minutesLeft : null,
      calls,
      memories: profile.memories,
      persisted: profile.persisted,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
