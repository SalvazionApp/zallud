import { createHmac, randomInt, timingSafeEqual } from "node:crypto";
import { sendBrandedMail, type MailLocale } from "./account-mail";
import { hashClientIp } from "./guest-trial";
import { getSupabase } from "./supabase";

const ORDER: MailLocale[] = ["es", "en", "fr", "it", "pt"];
export const LOGIN_CODE_MINUTES = 10;
export const LOGIN_CODE_MAX_ATTEMPTS = 5;
export const LOGIN_CODE_SUBJECT = "Tu código para entrar · Your sign-in code · Zallud";

const CODE_COPY: Record<
  MailLocale,
  { title: string; body: string; expire: string; ignore: string }
> = {
  es: {
    title: "Tu código para entrar a Zallud",
    body: "Escribe este código en la pantalla donde pediste entrar:",
    expire: `Este código vence en ${LOGIN_CODE_MINUTES} minutos y sirve una sola vez.`,
    ignore: "Si no pediste entrar a Zallud, puedes ignorar este mensaje.",
  },
  en: {
    title: "Your Zallud sign-in code",
    body: "Enter this code on the screen where you asked to sign in:",
    expire: `This code expires in ${LOGIN_CODE_MINUTES} minutes and works once.`,
    ignore: "If you did not ask to sign in to Zallud, you can ignore this message.",
  },
  fr: {
    title: "Votre code pour entrer sur Zallud",
    body: "Saisissez ce code sur l’écran où vous avez demandé à vous connecter :",
    expire: `Ce code expire dans ${LOGIN_CODE_MINUTES} minutes et ne sert qu’une fois.`,
    ignore: "Si vous n’avez pas demandé à vous connecter à Zallud, ignorez ce message.",
  },
  it: {
    title: "Il tuo codice per entrare su Zallud",
    body: "Inserisci questo codice nella schermata in cui hai chiesto di accedere:",
    expire: `Questo codice scade tra ${LOGIN_CODE_MINUTES} minuti e vale una sola volta.`,
    ignore: "Se non hai chiesto di accedere a Zallud, puoi ignorare questo messaggio.",
  },
  pt: {
    title: "Seu código para entrar no Zallud",
    body: "Digite este código na tela em que você pediu para entrar:",
    expire: `Este código expira em ${LOGIN_CODE_MINUTES} minutos e vale uma única vez.`,
    ignore: "Se você não pediu para entrar no Zallud, pode ignorar esta mensagem.",
  },
};

export function generateLoginCode(): string {
  return String(randomInt(0, 1_000_000)).padStart(6, "0");
}

export function cleanLoginCode(raw: unknown): string {
  if (typeof raw !== "string") return "";
  const digits = raw.replace(/\D/g, "");
  return digits.length === 6 ? digits : "";
}

export function hashLoginCode(
  email: string,
  code: string,
  env: Record<string, string | undefined> = process.env,
): string | null {
  const secret = env.GUEST_COOKIE_SECRET?.trim() || env.SUPABASE_SERVICE_ROLE_KEY?.trim() || "";
  if (!secret) return null;
  const key = createHmac("sha256", secret).update("zallud-email-code-v1").digest();
  return createHmac("sha256", key).update(`${email.toLowerCase()}:${code}`).digest("hex");
}

export function loginCodeMail(code: string) {
  const formatted = `${code.slice(0, 3)} ${code.slice(3)}`;
  const blocks = ORDER.map((locale, index) => {
    const t = CODE_COPY[locale];
    const first = index === 0;
    return `
      <tr><td style="padding:${first ? "8px" : "22px"} 28px 0;border-top:${first ? "0" : "1px solid #1d3a42"}">
        <p style="margin:0 0 6px;font-size:12px;letter-spacing:2px;color:#68e0f0;text-transform:uppercase">${locale}</p>
        <h2 style="margin:0 0 8px;font-size:${first ? "24px" : "19px"};line-height:1.3;color:#f4fbff;font-weight:600">${t.title}</h2>
        <p style="margin:0 0 14px;font-size:16px;line-height:1.6;color:#d8f4f9">${t.body}</p>
        <div style="display:inline-block;padding:14px 26px;border-radius:16px;background:#082028;border:1px solid #68e0f0;font-size:32px;font-weight:700;letter-spacing:6px;color:#68e0f0;font-family:Poppins,'Segoe UI',Helvetica,Arial,sans-serif">${formatted}</div>
        <p style="margin:14px 0 8px;font-size:14px;line-height:1.5;color:#d8f4f9">${t.expire}</p>
        <p style="margin:0 0 18px;font-size:13px;line-height:1.5;color:#9fd3dc">${t.ignore}</p>
      </td></tr>`;
  }).join("");

  const html = `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${LOGIN_CODE_SUBJECT}</title></head>
<body style="margin:0;padding:0;background:#000000;font-family:Poppins,'Segoe UI',Helvetica,Arial,sans-serif">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#000000"><tr><td align="center" style="padding:28px 12px">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#041014;border:1px solid #2aa9bd;border-radius:22px;box-shadow:0 0 28px rgba(104,224,240,.35)">
      <tr><td align="center" style="padding:28px 28px 6px">
        <img src="https://www.zallud.com/logo.png" width="96" height="96" alt="Zallud" style="display:block;border:0;border-radius:50%">
        <p style="margin:10px 0 0;font-size:22px;font-weight:600;letter-spacing:1px;color:#68e0f0">Zallud</p>
      </td></tr>
      ${blocks}
      <tr><td style="padding:6px 28px 26px;border-top:1px solid #1d3a42">
        <p style="margin:10px 0 0;font-size:12px;color:#7fb4bd">Zallud · Salvazion, Inc. · <a href="https://www.zallud.com" style="color:#68e0f0;text-decoration:none">zallud.com</a></p>
      </td></tr>
    </table>
  </td></tr></table>
</body></html>`;

  const text = ORDER.map((locale) => {
    const t = CODE_COPY[locale];
    return `${t.title}\n\n${t.body}\n\n${formatted}\n\n${t.expire}\n\n${t.ignore}`;
  }).join("\n\n----------\n\n");

  return { subject: LOGIN_CODE_SUBJECT, html, text };
}

export async function issueEmailLoginCode(
  email: string,
  ip: string,
): Promise<{ status: "ok"; id?: string } | { status: "rate" | "mail" | "unavailable" }> {
  const db = getSupabase();
  const ipHash = hashClientIp(ip);
  if (!db || !ipHash) return { status: "unavailable" };

  const since = new Date(Date.now() - 10 * 60 * 1000).toISOString();
  const [byEmail, byIp] = await Promise.all([
    db.from("email_login_codes").select("id", { count: "exact", head: true }).eq("email", email).gte("created_at", since),
    db.from("email_login_codes").select("id", { count: "exact", head: true }).eq("ip_hash", ipHash).gte("created_at", since),
  ]);
  if (byEmail.error || byIp.error) return { status: "unavailable" };
  if ((byEmail.count ?? 0) >= 3 || (byIp.count ?? 0) >= 8) return { status: "rate" };

  const code = generateLoginCode();
  const codeHash = hashLoginCode(email, code);
  if (!codeHash) return { status: "unavailable" };

  const expiresAt = new Date(Date.now() + LOGIN_CODE_MINUTES * 60 * 1000).toISOString();
  const { data: inserted, error } = await db
    .from("email_login_codes")
    .insert({ email, code_hash: codeHash, ip_hash: ipHash, expires_at: expiresAt, max_attempts: LOGIN_CODE_MAX_ATTEMPTS })
    .select("id")
    .single();
  if (error || !inserted) return { status: "unavailable" };

  const mail = loginCodeMail(code);
  const sent = await sendBrandedMail({ to: email, ...mail, idempotencyKey: `zallud-otp-${inserted.id}`, timeoutMs: 8000 });
  if (!sent.ok) {
    await db.from("email_login_codes").delete().eq("id", inserted.id);
    return { status: "mail" };
  }
  return { status: "ok", id: sent.id };
}

export async function consumeEmailLoginCode(
  email: string,
  code: string,
): Promise<"ok" | "invalid" | "unavailable"> {
  const db = getSupabase();
  const expected = hashLoginCode(email, code);
  if (!db || !expected) return "unavailable";

  const { data: row, error } = await db
    .from("email_login_codes")
    .select("id, code_hash, attempts, max_attempts, expires_at, used_at")
    .eq("email", email)
    .is("used_at", null)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) return "unavailable";
  if (!row) return "invalid";
  if (Date.parse(String(row.expires_at)) <= Date.now()) return "invalid";
  const attempts = Number(row.attempts) || 0;
  const maxAttempts = Number(row.max_attempts) || LOGIN_CODE_MAX_ATTEMPTS;
  if (attempts >= maxAttempts) return "invalid";

  // Incrementa intentos primero para evitar carreras por fuerza bruta.
  const { data: bumped, error: bumpErr } = await db
    .from("email_login_codes")
    .update({ attempts: attempts + 1 })
    .eq("id", row.id)
    .eq("attempts", attempts)
    .is("used_at", null)
    .select("id");
  if (bumpErr || !bumped?.length) return "invalid";

  const a = Buffer.from(expected);
  const b = Buffer.from(String(row.code_hash || ""));
  if (a.length !== b.length || !timingSafeEqual(a, b)) return "invalid";

  const { data: used, error: useErr } = await db
    .from("email_login_codes")
    .update({ used_at: new Date().toISOString() })
    .eq("id", row.id)
    .is("used_at", null)
    .select("id");
  if (useErr || !used?.length) return "invalid";

  return "ok";
}
