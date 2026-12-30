import type { Locale } from "./locale";

export type GuestCopy = {
  // Guest trial UI on /app
  guestEnded: string;
  guestUsed: string;
  guestCap: string;
  createFreeAccount: string;
  guestConsentNote: string;
  // Guest data handoff card (after signing in on same device)
  handoffTitle: string;
  handoffBody: string;
  handoffMove: string;
  handoffDiscard: string;
  handoffMoved: string;
  handoffDiscarded: string;
  // Passwordless email code on /account
  codeLead: string;
  sendCode: string;
  codeSent: string;
  codeLabel: string;
  codePlaceholder: string;
  verifyCode: string;
  resendCode: string;
  changeEmail: string;
  invalidCode: string;
  usePassword: string;
  useCode: string;
  // Family setup helper on /cuidado
  familySetupTitle: string;
  familySetupLead: string;
  familySetupSteps: [string, string, string];
  familyConsentRule: string;
  copyAccountLink: string;
  accountLinkCopied: string;
};

export const GUEST_COPY: Record<Locale, GuestCopy> = {
  es: {
    guestEnded: "Tu conversación de prueba de 5 minutos terminó. Si te gustó conversar con Zallud, crea tu cuenta gratis para seguir 3 días sin tarjeta y guardar tus recuerdos.",
    guestUsed: "Ya usaste tu conversación de prueba de 5 minutos en este dispositivo. Crea tu cuenta gratis para seguir 3 días sin tarjeta.",
    guestCap: "Hoy se completó el cupo diario de pruebas sin cuenta. Puedes crear tu cuenta gratis ahora mismo y conversar 3 días sin tarjeta.",
    createFreeAccount: "Crear cuenta gratis (3 días)",
    guestConsentNote: "Esta prueba sin cuenta nunca se usa para mejorar Zallud y se borra automáticamente a los 7 días si no creas una cuenta.",
    handoffTitle: "¿Quieres guardar tu conversación de prueba?",
    handoffBody: "Encontramos tu conversación de prueba en este dispositivo. Con tu permiso, podemos pasarla a tu cuenta para que Zallud te recuerde.",
    handoffMove: "Sí, guardar en mi cuenta",
    handoffDiscard: "No, borrar la prueba",
    handoffMoved: "Listo. Guardamos tus recuerdos de prueba en tu cuenta.",
    handoffDiscarded: "Listo. Borramos los datos de la prueba.",
    codeLead: "Entra con Google o recibe un código de 6 números en tu correo, sin contraseña.",
    sendCode: "Enviar código al correo",
    codeSent: "Si el correo es válido, te enviamos un código de 6 números desde info@salvazion.org. Escríbelo aquí.",
    codeLabel: "Código de 6 números",
    codePlaceholder: "123456",
    verifyCode: "Entrar con el código",
    resendCode: "Enviar otro código",
    changeEmail: "Cambiar de correo",
    invalidCode: "Ese código no coincide o ya venció. Revísalo o pide uno nuevo.",
    usePassword: "Usar correo y contraseña",
    useCode: "Entrar con código por correo (sin contraseña)",
    familySetupTitle: "Ayudar a preparar el acceso de tu familiar",
    familySetupLead: "Puedes ayudar a dejar Zallud listo en el teléfono o computador de la persona mayor:",
    familySetupSteps: [
      "Abre zallud.com/account en su dispositivo e inicia sesión con su cuenta de Google o con un código enviado a su correo (la sesión quedará abierta).",
      "Deja que la persona mayor lea o escuche y acepte personalmente el aviso de consentimiento antes de su primera conversación.",
      "Copia el código familiar que aparece en su cuenta y escríbelo arriba para enlazar este tablero.",
    ],
    familyConsentRule: "Importante: un familiar no puede aceptar el consentimiento en nombre de la persona mayor salvo que cuente con representación legal válida.",
    copyAccountLink: "Copiar enlace de acceso",
    accountLinkCopied: "Enlace copiado: https://www.zallud.com/account",
  },
  en: {
    guestEnded: "Your 5-minute guest conversation has ended. If you enjoyed talking with Zallud, create a free account to continue for 3 days with no card and keep your memories.",
    guestUsed: "You already used your 5-minute guest conversation on this device. Create a free account to continue for 3 days with no card.",
    guestCap: "Today's daily limit for guest trials has been reached. You can create a free account right now and talk for 3 days with no card.",
    createFreeAccount: "Create free account (3 days)",
    guestConsentNote: "This guest trial is never used to improve Zallud and is automatically deleted after 7 days if you do not create an account.",
    handoffTitle: "Keep your guest conversation?",
    handoffBody: "We found your guest trial on this device. With your permission, we can move it to your account so Zallud remembers you.",
    handoffMove: "Yes, save to my account",
    handoffDiscard: "No, delete the trial",
    handoffMoved: "Done. Your guest memories were saved to your account.",
    handoffDiscarded: "Done. The guest trial data was deleted.",
    codeLead: "Sign in with Google or get a 6-digit code by email, with no password.",
    sendCode: "Send code by email",
    codeSent: "If the email is valid, we sent a 6-digit code from info@salvazion.org. Enter it here.",
    codeLabel: "6-digit code",
    codePlaceholder: "123456",
    verifyCode: "Sign in with code",
    resendCode: "Send another code",
    changeEmail: "Change email",
    invalidCode: "That code does not match or has expired. Check it or ask for a new one.",
    usePassword: "Use email and password",
    useCode: "Sign in with an email code (no password)",
    familySetupTitle: "Help set up access for your relative",
    familySetupLead: "You can help get Zallud ready on the older adult's phone or computer:",
    familySetupSteps: [
      "Open zallud.com/account on their device and sign in with their Google account or a code sent to their email (the session stays open).",
      "Let the older adult personally read or listen to and accept the consent notice before their first conversation.",
      "Copy the family code shown on their account page and enter it above to link this board.",
    ],
    familyConsentRule: "Important: a relative cannot accept consent on the older adult's behalf unless they have valid legal representation.",
    copyAccountLink: "Copy sign-in link",
    accountLinkCopied: "Link copied: https://www.zallud.com/account",
  },
  fr: {
    guestEnded: "Votre conversation d’essai de 5 minutes est terminée. Si vous avez aimé parler avec Zallud, créez un compte gratuit pour continuer 3 jours sans carte et garder vos souvenirs.",
    guestUsed: "Vous avez déjà utilisé votre conversation d’essai de 5 minutes sur cet appareil. Créez un compte gratuit pour continuer 3 jours sans carte.",
    guestCap: "Le quota quotidien d’essais sans compte est atteint pour aujourd’hui. Vous pouvez créer un compte gratuit dès maintenant et parler 3 jours sans carte.",
    createFreeAccount: "Créer un compte gratuit (3 jours)",
    guestConsentNote: "Cet essai sans compte n’est jamais utilisé pour améliorer Zallud et est supprimé automatiquement après 7 jours sans création de compte.",
    handoffTitle: "Garder votre conversation d’essai ?",
    handoffBody: "Nous avons retrouvé votre essai sur cet appareil. Avec votre accord, nous pouvons le transférer vers votre compte afin que Zallud se souvienne de vous.",
    handoffMove: "Oui, enregistrer sur mon compte",
    handoffDiscard: "Non, supprimer l’essai",
    handoffMoved: "C’est fait. Vos souvenirs d’essai ont été enregistrés sur votre compte.",
    handoffDiscarded: "C’est fait. Les données de l’essai ont été supprimées.",
    codeLead: "Connectez-vous avec Google ou recevez un code à 6 chiffres par e-mail, sans mot de passe.",
    sendCode: "Envoyer un code par e-mail",
    codeSent: "Si l’adresse est valide, nous avons envoyé un code à 6 chiffres depuis info@salvazion.org. Saisissez-le ici.",
    codeLabel: "Code à 6 chiffres",
    codePlaceholder: "123456",
    verifyCode: "Entrer avec le code",
    resendCode: "Envoyer un autre code",
    changeEmail: "Changer d’e-mail",
    invalidCode: "Ce code ne correspond pas ou a expiré. Vérifiez-le ou demandez-en un nouveau.",
    usePassword: "Utiliser e-mail et mot de passe",
    useCode: "Entrer avec un code par e-mail (sans mot de passe)",
    familySetupTitle: "Aider un proche à préparer son accès",
    familySetupLead: "Vous pouvez aider à préparer Zallud sur le téléphone ou l’ordinateur de la personne âgée :",
    familySetupSteps: [
      "Ouvrez zallud.com/account sur son appareil et connectez-la avec son compte Google ou un code envoyé à son e-mail (la session restera ouverte).",
      "Laissez la personne âgée lire ou écouter et accepter elle-même l’avis de consentement avant sa première conversation.",
      "Copiez le code familial affiché sur son compte et saisissez-le ci-dessus pour relier ce tableau.",
    ],
    familyConsentRule: "Important : un proche ne peut pas accepter le consentement au nom de la personne âgée sans représentation légale valable.",
    copyAccountLink: "Copier le lien d’accès",
    accountLinkCopied: "Lien copié : https://www.zallud.com/account",
  },
  it: {
    guestEnded: "La tua conversazione di prova di 5 minuti è terminata. Se ti è piaciuto parlare con Zallud, crea un account gratuito per continuare 3 giorni senza carta e conservare i tuoi ricordi.",
    guestUsed: "Hai già usato la tua conversazione di prova di 5 minuti su questo dispositivo. Crea un account gratuito per continuare 3 giorni senza carta.",
    guestCap: "Oggi è stato raggiunto il limite giornaliero di prove senza account. Puoi creare subito un account gratuito e parlare 3 giorni senza carta.",
    createFreeAccount: "Crea account gratuito (3 giorni)",
    guestConsentNote: "Questa prova senza account non viene mai usata per migliorare Zallud e viene eliminata automaticamente dopo 7 giorni se non crei un account.",
    handoffTitle: "Vuoi salvare la conversazione di prova?",
    handoffBody: "Abbiamo trovato la tua prova su questo dispositivo. Con il tuo permesso possiamo spostarla nel tuo account così Zallud si ricorderà di te.",
    handoffMove: "Sì, salva nel mio account",
    handoffDiscard: "No, elimina la prova",
    handoffMoved: "Fatto. I tuoi ricordi della prova sono stati salvati nel tuo account.",
    handoffDiscarded: "Fatto. I dati della prova sono stati eliminati.",
    codeLead: "Accedi con Google oppure ricevi un codice di 6 cifre via email, senza password.",
    sendCode: "Invia codice via email",
    codeSent: "Se l’email è valida, abbiamo inviato un codice di 6 cifre da info@salvazion.org. Inseriscilo qui.",
    codeLabel: "Codice di 6 cifre",
    codePlaceholder: "123456",
    verifyCode: "Entra con il codice",
    resendCode: "Invia un altro codice",
    changeEmail: "Cambia email",
    invalidCode: "Questo codice non corrisponde o è scaduto. Controllalo o chiedine uno nuovo.",
    usePassword: "Usa email e password",
    useCode: "Accedi con un codice via email (senza password)",
    familySetupTitle: "Aiuta a preparare l’accesso del tuo familiare",
    familySetupLead: "Puoi aiutare a preparare Zallud sul telefono o computer della persona anziana:",
    familySetupSteps: [
      "Apri zallud.com/account sul suo dispositivo e accedi con il suo account Google o con un codice inviato alla sua email (la sessione resterà aperta).",
      "Lascia che la persona anziana legga o ascolti e accetti personalmente l’avviso di consenso prima della sua prima conversazione.",
      "Copia il codice familiare mostrato nel suo account e inseriscilo qui sopra per collegare questa bacheca.",
    ],
    familyConsentRule: "Importante: un familiare non può accettare il consenso a nome della persona anziana senza una valida rappresentanza legale.",
    copyAccountLink: "Copia link di accesso",
    accountLinkCopied: "Link copiato: https://www.zallud.com/account",
  },
  pt: {
    guestEnded: "Sua conversa de teste de 5 minutos terminou. Se você gostou de conversar com o Zallud, crie sua conta grátis para continuar por 3 dias sem cartão e guardar suas lembranças.",
    guestUsed: "Você já usou sua conversa de teste de 5 minutos neste dispositivo. Crie sua conta grátis para continuar por 3 dias sem cartão.",
    guestCap: "Hoje o limite diário de testes sem conta foi atingido. Você pode criar sua conta grátis agora mesmo e conversar por 3 dias sem cartão.",
    createFreeAccount: "Criar conta grátis (3 dias)",
    guestConsentNote: "Este teste sem conta nunca é usado para melhorar o Zallud e é apagado automaticamente após 7 dias se você não criar uma conta.",
    handoffTitle: "Quer guardar sua conversa de teste?",
    handoffBody: "Encontramos sua conversa de teste neste dispositivo. Com sua permissão, podemos transferi-la para sua conta para que o Zallud se lembre de você.",
    handoffMove: "Sim, guardar na minha conta",
    handoffDiscard: "Não, apagar o teste",
    handoffMoved: "Pronto. Guardamos suas lembranças de teste na sua conta.",
    handoffDiscarded: "Pronto. Os dados do teste foram apagados.",
    codeLead: "Entre com o Google ou receba um código de 6 dígitos no seu e-mail, sem senha.",
    sendCode: "Enviar código por e-mail",
    codeSent: "Se o e-mail for válido, enviamos um código de 6 dígitos de info@salvazion.org. Digite-o aqui.",
    codeLabel: "Código de 6 dígitos",
    codePlaceholder: "123456",
    verifyCode: "Entrar com o código",
    resendCode: "Enviar outro código",
    changeEmail: "Trocar de e-mail",
    invalidCode: "Esse código não confere ou expirou. Confira ou peça um novo.",
    usePassword: "Usar e-mail e senha",
    useCode: "Entrar com código por e-mail (sem senha)",
    familySetupTitle: "Ajudar a preparar o acesso do seu familiar",
    familySetupLead: "Você pode ajudar a deixar o Zallud pronto no celular ou computador da pessoa idosa:",
    familySetupSteps: [
      "Abra zallud.com/account no dispositivo dela e entre com a conta Google dela ou com um código enviado ao e-mail dela (a sessão ficará aberta).",
      "Deixe a própria pessoa idosa ler ou ouvir e aceitar o aviso de consentimento antes da primeira conversa.",
      "Copie o código familiar que aparece na conta dela e digite-o acima para vincular este painel.",
    ],
    familyConsentRule: "Importante: um familiar não pode aceitar o consentimento em nome da pessoa idosa sem representação legal válida.",
    copyAccountLink: "Copiar link de acesso",
    accountLinkCopied: "Link copiado: https://www.zallud.com/account",
  },
};

export function guestText(locale: Locale): GuestCopy {
  return GUEST_COPY[locale] ?? GUEST_COPY.es;
}
