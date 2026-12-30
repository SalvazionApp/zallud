import { createHash } from "node:crypto";
import { brandedMailHtml, sendBrandedMail, type MailBlock, type MailLocale } from "./account-mail";
import { isPaidPlan, planName, type PaidPlanId } from "./plans";
import { getSupabase } from "./supabase";

export type CancellationInfo = {
  plan: PaidPlanId | null;
  until: string | null;
  ended?: boolean;
};

export type CancellationNotice = {
  provider: "stripe" | "mercadopago";
  subscriptionId: string;
  companionId: string;
  plan?: PaidPlanId | null;
  until?: string | null;
  ended?: boolean;
  email?: string;
};

const ORDER: MailLocale[] = ["es", "en", "fr", "it", "pt"];
const PLANS_URL = "https://www.zallud.com/plans";
export const CANCELLATION_SUBJECT = "Cancelación confirmada · Cancellation confirmed · Zallud";

const LOCALES: Record<MailLocale, string> = {
  es: "es-US",
  en: "en-US",
  fr: "fr-FR",
  it: "it-IT",
  pt: "pt-BR",
};

function validDate(value: unknown): string | null {
  if (typeof value !== "string" || !value) return null;
  const time = Date.parse(value);
  return Number.isFinite(time) ? new Date(time).toISOString() : null;
}

function formatDate(value: string, locale: MailLocale): string {
  return (
    new Intl.DateTimeFormat(LOCALES[locale], {
      timeZone: "UTC",
      day: "numeric",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).format(new Date(value)) + " (UTC)"
  );
}

type Copy = {
  title: string;
  cancelled: (plan: string) => string;
  active: (plan: string, date: string) => string;
  ended: (plan: string) => string;
  noCharges: string;
  minutes: string;
  resubscribe: string;
  button: string;
  contact: string;
  genericPlan: string;
};

const COPY: Record<MailLocale, Copy> = {
  es: {
    title: "Tu cancelación está confirmada",
    cancelled: (p) => `Confirmamos la cancelación de tu suscripción a Zallud (plan ${p}).`,
    active: (p, d) => `Tu plan ${p} seguirá activo hasta el final del ciclo pagado actual: ${d}.`,
    ended: (p) => `Tu plan ${p} ha finalizado.`,
    noCharges: "No haremos más cobros por esta suscripción.",
    minutes: "Hasta entonces, puedes seguir usando los minutos que te queden.",
    resubscribe: "Para volver a suscribirte, inicia sesión en Zallud, entra en la página Planes y elige el plan que prefieras cuando termine este ciclo.",
    button: "Ver planes",
    contact: "Si tienes alguna pregunta o no solicitaste esta cancelación, escríbenos a info@salvazion.org.",
    genericPlan: "Zallud",
  },
  en: {
    title: "Your cancellation is confirmed",
    cancelled: (p) => `We confirm the cancellation of your Zallud subscription (${p} plan).`,
    active: (p, d) => `Your ${p} plan will remain active until the end of the current paid cycle: ${d}.`,
    ended: (p) => `Your ${p} plan has ended.`,
    noCharges: "You will not be charged again for this subscription.",
    minutes: "Until then, you can continue using any minutes you have left.",
    resubscribe: "To resubscribe, sign in to Zallud, open the Plans page and choose the plan you prefer when this cycle ends.",
    button: "View plans",
    contact: "If you have any questions or did not request this cancellation, write to us at info@salvazion.org.",
    genericPlan: "Zallud",
  },
  fr: {
    title: "Votre résiliation est confirmée",
    cancelled: (p) => `Nous confirmons la résiliation de votre abonnement à Zallud (formule ${p}).`,
    active: (p, d) => `Votre formule ${p} restera active jusqu’à la fin du cycle payé en cours\u00a0: ${d}.`,
    ended: (p) => `Votre formule ${p} a pris fin.`,
    noCharges: "Aucun autre paiement ne sera prélevé pour cet abonnement.",
    minutes: "D’ici là, vous pouvez continuer à utiliser les minutes qu’il vous reste.",
    resubscribe: "Pour vous réabonner, connectez-vous à Zallud, ouvrez la page des formules et choisissez celle que vous préférez à la fin de ce cycle.",
    button: "Voir les formules",
    contact: "Si vous avez des questions ou si vous n’avez pas demandé cette résiliation, écrivez-nous à info@salvazion.org.",
    genericPlan: "Zallud",
  },
  it: {
    title: "La tua disdetta è confermata",
    cancelled: (p) => `Confermiamo la disdetta del tuo abbonamento a Zallud (piano ${p}).`,
    active: (p, d) => `Il tuo piano ${p} resterà attivo fino alla fine del ciclo pagato in corso: ${d}.`,
    ended: (p) => `Il tuo piano ${p} è terminato.`,
    noCharges: "Non verrà effettuato alcun altro addebito per questo abbonamento.",
    minutes: "Fino ad allora, puoi continuare a usare i minuti che ti restano.",
    resubscribe: "Per abbonarti di nuovo, accedi a Zallud, apri la pagina dei piani e scegli il piano che preferisci al termine di questo ciclo.",
    button: "Vedi i piani",
    contact: "Se hai domande o non hai richiesto questa disdetta, scrivici a info@salvazion.org.",
    genericPlan: "Zallud",
  },
  pt: {
    title: "Seu cancelamento está confirmado",
    cancelled: (p) => `Confirmamos o cancelamento da sua assinatura do Zallud (plano ${p}).`,
    active: (p, d) => `Seu plano ${p} continuará ativo até o fim do ciclo pago atual: ${d}.`,
    ended: (p) => `Seu plano ${p} foi encerrado.`,
    noCharges: "Não faremos novas cobranças por esta assinatura.",
    minutes: "Até lá, você pode continuar usando os minutos que restarem.",
    resubscribe: "Para assinar novamente, entre no Zallud, abra a página de planos e escolha o plano de sua preferência quando este ciclo terminar.",
    button: "Ver planos",
    contact: "Se tiver alguma dúvida ou não tiver solicitado este cancelamento, escreva para info@salvazion.org.",
    genericPlan: "Zallud",
  },
};

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string);
}

export function cancellationMail(info: CancellationInfo, now = Date.now()) {
  const until = validDate(info.until);
  const ended = Boolean(info.ended) || !until || Date.parse(until) <= now;
  const content = {} as Record<MailLocale, MailBlock>;
  for (const locale of ORDER) {
    const t = COPY[locale];
    const plan = info.plan ? planName(info.plan, locale) : t.genericPlan;
    const paragraphs = [ended || !until ? t.ended(plan) : t.active(plan, formatDate(until, locale)), t.noCharges];
    if (!ended) paragraphs.push(t.minutes);
    paragraphs.push(t.resubscribe);
    content[locale] = {
      title: t.title,
      body: t.cancelled(plan),
      extra: paragraphs,
      button: t.button,
      ignore: t.contact,
    };
  }
  const htmlContent = {} as Record<MailLocale, MailBlock>;
  for (const locale of ORDER) {
    const t = content[locale];
    htmlContent[locale] = { ...t, title: escapeHtml(t.title), body: escapeHtml(t.body), ignore: escapeHtml(t.ignore) };
  }
  const text = ORDER.map((locale) => {
    const t = content[locale];
    return [t.title, t.body, ...(t.extra || []), `${t.button}: ${PLANS_URL}`, t.ignore].join("\n\n");
  }).join("\n\n----------\n\n");
  return {
    subject: CANCELLATION_SUBJECT,
    html: brandedMailHtml(CANCELLATION_SUBJECT, PLANS_URL, htmlContent),
    text,
  };
}

export function cancellationKey(provider: string, subscriptionId: string) {
  return `${provider}:${subscriptionId}`;
}

function log(code: string) {
  console.error(JSON.stringify({ service: "zallud", route: "cancellation-mail", code }));
}

/**
 * Envía la confirmación de cancelación una sola vez por suscripción.
 * Nunca lanza un error: un fallo del correo no debe afectar la cancelación.
 */
export async function notifyCancellation(notice: CancellationNotice): Promise<"sent" | "duplicate" | "failed"> {
  try {
    const db = getSupabase();
    if (!db) {
      log("db_unconfigured");
      return "failed";
    }
    const eventKey = cancellationKey(notice.provider, notice.subscriptionId);
    const companion = await db
      .from("companions")
      .select("email, user_id, plan, premium_until")
      .eq("id", notice.companionId)
      .maybeSingle();
    if (companion.error) {
      log("companion");
      return "failed";
    }
    let email = notice.email?.trim() || "";
    const userId = companion.data?.user_id;
    if (!email && typeof userId === "string" && userId) {
      const user = await db.auth.admin.getUserById(userId);
      email = user.data.user?.email?.trim() || "";
    }
    if (!email && typeof companion.data?.email === "string") email = companion.data.email.trim();
    if (!email) {
      log("no_recipient");
      return "failed";
    }

    const claim = await db.from("cancellation_emails").insert({
      event_key: eventKey,
      companion_id: notice.companionId,
      provider: notice.provider,
      subscription_id: notice.subscriptionId,
      status: "sending",
    });
    if (claim.error) {
      if (claim.error.code !== "23505") {
        log("claim");
        return "failed";
      }
      // Solo se reintenta si el envío anterior falló. La actualización es atómica.
      const retry = await db
        .from("cancellation_emails")
        .update({ status: "sending" })
        .eq("event_key", eventKey)
        .eq("status", "failed")
        .select("event_key");
      if (retry.error || !retry.data?.length) return retry.error ? "failed" : "duplicate";
    }

    let ok = false;
    let id: string | undefined;
    try {
      const storedPlan = companion.data?.plan;
      const plan = notice.plan || (isPaidPlan(storedPlan) ? storedPlan : storedPlan === "premium" ? "companero" : null);
      const mail = cancellationMail({
        plan,
        until: validDate(notice.until) || validDate(companion.data?.premium_until),
        ended: notice.ended,
      });
      const digest = createHash("sha256").update(eventKey).digest("hex");
      const result = await sendBrandedMail({
        to: email,
        ...mail,
        idempotencyKey: `zallud-cancel-${digest}`,
        timeoutMs: 8000,
      });
      ok = result.ok;
      id = result.id;
    } catch {
      log("send");
    }
    const saved = await db
      .from("cancellation_emails")
      .update({
        status: ok ? "sent" : "failed",
        resend_id: id || null,
        sent_at: ok ? new Date().toISOString() : null,
      })
      .eq("event_key", eventKey);
    if (saved.error) log("record");
    return ok ? "sent" : "failed";
  } catch {
    log("unexpected");
    return "failed";
  }
}
