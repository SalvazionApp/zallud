import type { Locale } from "./locale";

// Textos de confirmación de correo y recuperación de contraseña, en los 5 idiomas.
export type AuthEmailCopy = {
  forgot: string;
  forgotTitle: string;
  forgotLead: string;
  sendLink: string;
  sentNeutral: string;
  backToSignIn: string;
  checkTitle: string;
  checkLead: string;
  resend: string;
  resent: string;
  unconfirmed: string;
  confirmTitle: string;
  confirmLead: string;
  confirmButton: string;
  recoveryTitle: string;
  recoveryLead: string;
  recoveryButton: string;
  linkExpired: string;
  linkMissing: string;
  resetTitle: string;
  resetLead: string;
  newPassword: string;
  repeatPassword: string;
  savePassword: string;
  saved: string;
  sessionMissing: string;
  samePassword: string;
  mailFailed: string;
  tooMany: string;
};

export const authEmailCopy: Record<Locale, AuthEmailCopy> = {
  es: {
    forgot: "¿Olvidaste tu contraseña?",
    forgotTitle: "Recuperar contraseña",
    forgotLead: "Escribe tu correo y te enviaremos un enlace para crear una nueva contraseña.",
    sendLink: "Enviar enlace",
    sentNeutral: "Si ese correo tiene una cuenta, te enviamos un enlace para crear una nueva contraseña. Revisa tu bandeja de entrada y también el correo no deseado.",
    backToSignIn: "Volver a entrar",
    checkTitle: "Revisa tu correo",
    checkLead: "Te enviamos un correo desde info@salvazion.org para confirmar tu cuenta. Abre el enlace del correo y luego entra con tu contraseña.",
    resend: "Reenviar correo de confirmación",
    resent: "Si tu cuenta todavía no está confirmada, te enviamos un nuevo correo.",
    unconfirmed: "Todavía no confirmas tu correo. Revisa tu bandeja de entrada o pide un nuevo correo.",
    confirmTitle: "Confirma tu correo",
    confirmLead: "Toca el botón para confirmar tu correo y entrar a Zallud.",
    confirmButton: "Confirmar mi correo",
    recoveryTitle: "Recuperar contraseña",
    recoveryLead: "Toca el botón para continuar y crear una nueva contraseña.",
    recoveryButton: "Continuar",
    linkExpired: "Este enlace ya se usó o venció. Pide uno nuevo.",
    linkMissing: "Este enlace no está completo. Abre el enlace desde tu correo.",
    resetTitle: "Crea una nueva contraseña",
    resetLead: "Escribe tu nueva contraseña, de al menos 8 letras o números.",
    newPassword: "Nueva contraseña",
    repeatPassword: "Repite la nueva contraseña",
    savePassword: "Guardar contraseña",
    saved: "Tu contraseña quedó guardada.",
    sessionMissing: "El enlace ya se usó o venció. Pide uno nuevo desde «¿Olvidaste tu contraseña?».",
    samePassword: "La nueva contraseña debe ser distinta de la anterior.",
    mailFailed: "No pudimos enviar el correo. Inténtalo de nuevo en unos minutos.",
    tooMany: "Hubo muchos intentos seguidos. Espera unos minutos y vuelve a intentarlo.",
  },
  en: {
    forgot: "Forgot your password?",
    forgotTitle: "Reset your password",
    forgotLead: "Enter your email and we will send you a link to create a new password.",
    sendLink: "Send link",
    sentNeutral: "If that email has an account, we sent a link to create a new password. Check your inbox and your spam folder.",
    backToSignIn: "Back to sign in",
    checkTitle: "Check your email",
    checkLead: "We sent you an email from info@salvazion.org to confirm your account. Open the link in the email, then sign in with your password.",
    resend: "Resend confirmation email",
    resent: "If your account is not confirmed yet, we sent a new email.",
    unconfirmed: "You have not confirmed your email yet. Check your inbox or ask for a new email.",
    confirmTitle: "Confirm your email",
    confirmLead: "Tap the button to confirm your email and enter Zallud.",
    confirmButton: "Confirm my email",
    recoveryTitle: "Reset your password",
    recoveryLead: "Tap the button to continue and create a new password.",
    recoveryButton: "Continue",
    linkExpired: "This link was already used or has expired. Ask for a new one.",
    linkMissing: "This link is incomplete. Open the link from your email.",
    resetTitle: "Create a new password",
    resetLead: "Enter your new password, at least 8 letters or numbers.",
    newPassword: "New password",
    repeatPassword: "Repeat the new password",
    savePassword: "Save password",
    saved: "Your password is saved.",
    sessionMissing: "This link was already used or has expired. Ask for a new one from “Forgot your password?”.",
    samePassword: "The new password must be different from the previous one.",
    mailFailed: "We could not send the email. Please try again in a few minutes.",
    tooMany: "There were too many attempts in a row. Wait a few minutes and try again.",
  },
  fr: {
    forgot: "Mot de passe oublié ?",
    forgotTitle: "Récupérer le mot de passe",
    forgotLead: "Saisissez votre e-mail et nous vous enverrons un lien pour créer un nouveau mot de passe.",
    sendLink: "Envoyer le lien",
    sentNeutral: "Si cet e-mail a un compte, nous avons envoyé un lien pour créer un nouveau mot de passe. Vérifiez votre boîte de réception et vos courriers indésirables.",
    backToSignIn: "Revenir à la connexion",
    checkTitle: "Vérifiez votre e-mail",
    checkLead: "Nous vous avons envoyé un e-mail depuis info@salvazion.org pour confirmer votre compte. Ouvrez le lien dans l'e-mail, puis connectez-vous avec votre mot de passe.",
    resend: "Renvoyer l'e-mail de confirmation",
    resent: "Si votre compte n'est pas encore confirmé, nous avons envoyé un nouvel e-mail.",
    unconfirmed: "Vous n'avez pas encore confirmé votre e-mail. Vérifiez votre boîte de réception ou demandez un nouvel e-mail.",
    confirmTitle: "Confirmez votre e-mail",
    confirmLead: "Touchez le bouton pour confirmer votre e-mail et entrer dans Zallud.",
    confirmButton: "Confirmer mon e-mail",
    recoveryTitle: "Récupérer le mot de passe",
    recoveryLead: "Touchez le bouton pour continuer et créer un nouveau mot de passe.",
    recoveryButton: "Continuer",
    linkExpired: "Ce lien a déjà été utilisé ou a expiré. Demandez-en un nouveau.",
    linkMissing: "Ce lien est incomplet. Ouvrez le lien depuis votre e-mail.",
    resetTitle: "Créez un nouveau mot de passe",
    resetLead: "Saisissez votre nouveau mot de passe, d'au moins 8 lettres ou chiffres.",
    newPassword: "Nouveau mot de passe",
    repeatPassword: "Répétez le nouveau mot de passe",
    savePassword: "Enregistrer le mot de passe",
    saved: "Votre mot de passe est enregistré.",
    sessionMissing: "Ce lien a déjà été utilisé ou a expiré. Demandez-en un nouveau depuis « Mot de passe oublié ? ».",
    samePassword: "Le nouveau mot de passe doit être différent du précédent.",
    mailFailed: "Nous n'avons pas pu envoyer l'e-mail. Réessayez dans quelques minutes.",
    tooMany: "Trop de tentatives successives. Attendez quelques minutes et réessayez.",
  },
  it: {
    forgot: "Hai dimenticato la password?",
    forgotTitle: "Recupera la password",
    forgotLead: "Scrivi la tua email e ti invieremo un link per creare una nuova password.",
    sendLink: "Invia il link",
    sentNeutral: "Se questa email ha un account, ti abbiamo inviato un link per creare una nuova password. Controlla la posta in arrivo e lo spam.",
    backToSignIn: "Torna all'accesso",
    checkTitle: "Controlla la tua email",
    checkLead: "Ti abbiamo inviato un'email da info@salvazion.org per confermare il tuo account. Apri il link nell'email, poi accedi con la tua password.",
    resend: "Invia di nuovo l'email di conferma",
    resent: "Se il tuo account non è ancora confermato, ti abbiamo inviato una nuova email.",
    unconfirmed: "Non hai ancora confermato la tua email. Controlla la posta in arrivo o chiedi una nuova email.",
    confirmTitle: "Conferma la tua email",
    confirmLead: "Tocca il pulsante per confermare la tua email ed entrare in Zallud.",
    confirmButton: "Conferma la mia email",
    recoveryTitle: "Recupera la password",
    recoveryLead: "Tocca il pulsante per continuare e creare una nuova password.",
    recoveryButton: "Continua",
    linkExpired: "Questo link è già stato usato o è scaduto. Chiedine uno nuovo.",
    linkMissing: "Questo link non è completo. Apri il link dalla tua email.",
    resetTitle: "Crea una nuova password",
    resetLead: "Scrivi la tua nuova password, di almeno 8 lettere o numeri.",
    newPassword: "Nuova password",
    repeatPassword: "Ripeti la nuova password",
    savePassword: "Salva la password",
    saved: "La tua password è stata salvata.",
    sessionMissing: "Questo link è già stato usato o è scaduto. Chiedine uno nuovo da «Hai dimenticato la password?».",
    samePassword: "La nuova password deve essere diversa dalla precedente.",
    mailFailed: "Non siamo riusciti a inviare l'email. Riprova tra qualche minuto.",
    tooMany: "Ci sono stati troppi tentativi di seguito. Aspetta qualche minuto e riprova.",
  },
  pt: {
    forgot: "Esqueceu sua senha?",
    forgotTitle: "Recuperar senha",
    forgotLead: "Digite seu e-mail e enviaremos um link para criar uma nova senha.",
    sendLink: "Enviar link",
    sentNeutral: "Se esse e-mail tiver uma conta, enviamos um link para criar uma nova senha. Confira sua caixa de entrada e também o spam.",
    backToSignIn: "Voltar para entrar",
    checkTitle: "Confira seu e-mail",
    checkLead: "Enviamos um e-mail de info@salvazion.org para confirmar sua conta. Abra o link do e-mail e depois entre com sua senha.",
    resend: "Reenviar e-mail de confirmação",
    resent: "Se sua conta ainda não foi confirmada, enviamos um novo e-mail.",
    unconfirmed: "Você ainda não confirmou seu e-mail. Confira sua caixa de entrada ou peça um novo e-mail.",
    confirmTitle: "Confirme seu e-mail",
    confirmLead: "Toque no botão para confirmar seu e-mail e entrar no Zallud.",
    confirmButton: "Confirmar meu e-mail",
    recoveryTitle: "Recuperar senha",
    recoveryLead: "Toque no botão para continuar e criar uma nova senha.",
    recoveryButton: "Continuar",
    linkExpired: "Este link já foi usado ou expirou. Peça um novo.",
    linkMissing: "Este link está incompleto. Abra o link a partir do seu e-mail.",
    resetTitle: "Crie uma nova senha",
    resetLead: "Digite sua nova senha, com pelo menos 8 letras ou números.",
    newPassword: "Nova senha",
    repeatPassword: "Repita a nova senha",
    savePassword: "Salvar senha",
    saved: "Sua senha foi salva.",
    sessionMissing: "Este link já foi usado ou expirou. Peça um novo em «Esqueceu sua senha?».",
    samePassword: "A nova senha deve ser diferente da anterior.",
    mailFailed: "Não conseguimos enviar o e-mail. Tente de novo em alguns minutos.",
    tooMany: "Houve muitas tentativas seguidas. Espere alguns minutos e tente de novo.",
  },
};

export function authEmailText(locale: Locale): AuthEmailCopy {
  return authEmailCopy[locale] ?? authEmailCopy.es;
}
