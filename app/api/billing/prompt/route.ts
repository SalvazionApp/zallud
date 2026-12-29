import { actor } from "@/lib/companion-id";
import { firstConversationPrompt } from "@/lib/billing-copy";
import { parseLocale } from "@/lib/locale";
import { FIRST_PROMPT_SECONDS } from "@/lib/plans";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { loadAccess, markPromptShown } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Called by the browser about 15 minutes into the first conversation.
 * Returns show:true only once per account, and only while the account is on the 3-day trial.
 */
export async function POST(req: Request) {
  const limited = rateLimit(`prompt:${clientIp(req)}`, 10, 10 * 60 * 1000);
  if (!limited.ok) return Response.json({ show: false }, { status: 429 });
  const access = await actor();
  if (!access.signedIn) return Response.json({ show: false }, { headers: { "Cache-Control": "no-store" } });
  const body = await req.json().catch(() => ({}));
  const locale = parseLocale(body?.locale);
  const loaded = await loadAccess(access);
  if (loaded.state.kind !== "trial" || loaded.promptShown) {
    return Response.json({ show: false }, { headers: { "Cache-Control": "no-store" } });
  }
  // Allow a small margin for clock differences between browser and server.
  if (loaded.spokenSeconds < FIRST_PROMPT_SECONDS - 90) {
    return Response.json({ show: false }, { headers: { "Cache-Control": "no-store" } });
  }
  const first = await markPromptShown(access.id);
  if (!first) return Response.json({ show: false }, { headers: { "Cache-Control": "no-store" } });
  return Response.json(
    { show: true, instruction: firstConversationPrompt(locale) },
    { headers: { "Cache-Control": "no-store" } },
  );
}
