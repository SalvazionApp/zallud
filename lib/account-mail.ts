// Correos de cuenta de Zallud enviados por Resend desde «Zallud <info@salvazion.org>».
// Supabase solo genera el enlace (admin.generateLink); el envío lo hace la app,
// así el remitente es siempre info@salvazion.org aunque Supabase use su correo por defecto.
// Cada correo trae los 5 idiomas, con el español primero.

export type MailKind = "confirm" | "recovery";

const ORDER = ["es", "en", "fr", "it", "pt"] as const;

const TEXT: Record<MailKind, Record<(typeof ORDER)[number], { title: string; body: string; button: string; ignore: string }>> = {
  confirm: {
    es: {
      title: "Confirma tu correo",
      body: "Gracias por crear tu cuenta en Zallud. Toca el botón para confirmar tu correo y empezar a conversar.",
      button: "Confirmar mi correo",
      ignore: "Si no creaste esta cuenta, puedes ignorar este mensaje.",
    },
    en: {
      title: "Confirm your email",
      body: "Thank you for creating your Zallud account. Tap the button to confirm your email and start talking.",
      button: "Confirm my email",
      ignore: "If you did not create this account, you can ignore this message.",
    },
    fr: {
      title: "Confirmez votre e-mail",
      body: "Merci d'avoir créé votre compte Zallud. Touchez le bouton pour confirmer votre e-mail et commencer à discuter.",
      button: "Confirmer mon e-mail",
      ignore: "Si vous n'avez pas créé ce compte, vous pouvez ignorer ce message.",
    },
    it: {
      title: "Conferma la tua email",
      body: "Grazie per aver creato il tuo account Zallud. Tocca il pulsante per confermare la tua email e iniziare a conversare.",
      button: "Conferma la mia email",
      ignore: "Se non hai creato questo account, puoi ignorare questo messaggio.",
    },
    pt: {
      title: "Confirme seu e-mail",
      body: "Obrigado por criar sua conta no Zallud. Toque no botão para confirmar seu e-mail e começar a conversar.",
      button: "Confirmar meu e-mail",
      ignore: "Se você não criou esta conta, pode ignorar esta mensagem.",
    },
  },
  recovery: {
    es: {
      title: "Crea una nueva contraseña",
      body: "Recibimos una solicitud para cambiar la contraseña de tu cuenta Zallud. Toca el botón para crear una nueva.",
      button: "Crear nueva contraseña",
      ignore: "Si no lo pediste, ignora este mensaje: tu contraseña sigue igual.",
    },
    en: {
      title: "Create a new password",
      body: "We received a request to change the password of your Zallud account. Tap the button to create a new one.",
      button: "Create new password",
      ignore: "If you did not ask for this, ignore this message: your password stays the same.",
    },
    fr: {
      title: "Créez un nouveau mot de passe",
      body: "Nous avons reçu une demande de changement du mot de passe de votre compte Zallud. Touchez le bouton pour en créer un nouveau.",
      button: "Créer un nouveau mot de passe",
      ignore: "Si vous n'êtes pas à l'origine de cette demande, ignorez ce message : votre mot de passe reste inchangé.",
    },
    it: {
      title: "Crea una nuova password",
      body: "Abbiamo ricevuto una richiesta di cambio della password del tuo account Zallud. Tocca il pulsante per crearne una nuova.",
      button: "Crea una nuova password",
      ignore: "Se non l'hai chiesto tu, ignora questo messaggio: la tua password resta invariata.",
    },
    pt: {
      title: "Crie uma nova senha",
      body: "Recebemos um pedido para alterar a senha da sua conta Zallud. Toque no botão para criar uma nova.",
      button: "Criar nova senha",
      ignore: "Se você não fez este pedido, ignore esta mensagem: sua senha continua a mesma.",
    },
  },
};

export const MAIL_SUBJECT: Record<MailKind, string> = {
  confirm: "Confirma tu correo · Confirm your email · Zallud",
  recovery: "Recupera tu contraseña · Reset your password · Zallud",
};

export const MAIL_FROM = "Zallud <info@salvazion.org>";

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string);
}

export function mailHtml(kind: MailKind, link: string) {
  const href = escapeHtml(link);
  const blocks = ORDER.map((locale, index) => {
    const t = TEXT[kind][locale];
    const first = index === 0;
    return `
      <tr><td style="padding:${first ? "8px" : "22px"} 28px 0;border-top:${first ? "0" : "1px solid #1d3a42"}">
        <p style="margin:0 0 6px;font-size:12px;letter-spacing:2px;color:#68e0f0;text-transform:uppercase">${locale}</p>
        <h2 style="margin:0 0 8px;font-size:${first ? "24px" : "19px"};line-height:1.3;color:#f4fbff;font-weight:600">${t.title}</h2>
        <p style="margin:0 0 16px;font-size:16px;line-height:1.6;color:#d8f4f9">${t.body}</p>
        <table role="presentation" cellpadding="0" cellspacing="0"><tr><td style="border-radius:999px;background:#68e0f0;box-shadow:0 0 14px rgba(104,224,240,.65)">
          <a href="${href}" style="display:inline-block;padding:13px 26px;font-size:16px;font-weight:700;color:#001418;text-decoration:none;border-radius:999px">${t.button}</a>
        </td></tr></table>
        <p style="margin:14px 0 18px;font-size:13px;line-height:1.5;color:#9fd3dc">${t.ignore}</p>
      </td></tr>`;
  }).join("");
  return `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${escapeHtml(MAIL_SUBJECT[kind])}</title></head>
<body style="margin:0;padding:0;background:#000000;font-family:Poppins,'Segoe UI',Helvetica,Arial,sans-serif">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#000000"><tr><td align="center" style="padding:28px 12px">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#041014;border:1px solid #2aa9bd;border-radius:22px;box-shadow:0 0 28px rgba(104,224,240,.35)">
      <tr><td align="center" style="padding:28px 28px 6px">
        <img src="https://www.zallud.com/logo.png" width="96" height="96" alt="Zallud" style="display:block;border:0;border-radius:50%">
        <p style="margin:10px 0 0;font-size:22px;font-weight:600;letter-spacing:1px;color:#68e0f0">Zallud</p>
      </td></tr>
      ${blocks}
      <tr><td style="padding:6px 28px 26px;border-top:1px solid #1d3a42">
        <p style="margin:14px 0 0;font-size:12px;line-height:1.5;color:#7fb4bd;word-break:break-all">${href}</p>
        <p style="margin:10px 0 0;font-size:12px;color:#7fb4bd">Zallud · Salvazion, Inc. · <a href="https://www.zallud.com" style="color:#68e0f0;text-decoration:none">zallud.com</a></p>
      </td></tr>
    </table>
  </td></tr></table>
</body></html>`;
}

export function mailText(kind: MailKind, link: string) {
  return ORDER.map((locale) => {
    const t = TEXT[kind][locale];
    return `${t.title}\n\n${t.body}\n\n${t.button}: ${link}\n\n${t.ignore}`;
  }).join("\n\n----------\n\n");
}

export async function sendAccountMail(kind: MailKind, to: string, link: string): Promise<boolean> {
  const key = process.env.RESEND_API_KEY?.trim() || "";
  if (!key) {
    console.error(JSON.stringify({ service: "zallud", route: "auth-mail", code: "resend_unconfigured" }));
    return false;
  }
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
      body: JSON.stringify({
        from: MAIL_FROM,
        to: [to],
        subject: MAIL_SUBJECT[kind],
        html: mailHtml(kind, link),
        text: mailText(kind, link),
      }),
    });
    if (!res.ok) {
      console.error(JSON.stringify({ service: "zallud", route: "auth-mail", code: "resend_failed", status: res.status }));
      return false;
    }
    return true;
  } catch {
    console.error(JSON.stringify({ service: "zallud", route: "auth-mail", code: "resend_error" }));
    return false;
  }
}

/** Enlace propio (no el de Supabase) para que el token no se gaste al abrir el correo en otro aparato ni por un antivirus. */
export function confirmLink(origin: string, kind: MailKind, hashedToken: string) {
  const type = kind === "confirm" ? "signup" : "recovery";
  const params = new URLSearchParams({ token_hash: hashedToken, type });
  return `${origin}/auth/confirm?${params.toString()}`;
}
