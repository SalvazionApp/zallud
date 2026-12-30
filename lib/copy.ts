import type { Locale } from "./locale";

export type Copy = {
  promise: string;
  promiseLines: [string, string];
  talk: string;
  end: string;
  connecting: string;
  language: string;
  signedIn: string;
  signInFailed: string;
  paid: string;
  payFailed: string;
  noAudio: string;
  needMic: string;
  rate: string;
  voiceDown: string;
  dropped: string;
  timedOut: string;
  nameSaved: string;
  nameFailed: string;
  memorySaved: string;
  memoryFailed: string;
  accountDown: string;
  gmailOpen: string;
  accountOpen: string;
  emailBad: string;
  emailFailed: string;
  emailSent: string;
  payAgain: string;
  needAccount: string;
  payDown: string;
  payOpen: string;
  keepTalking: string;
  accountTitle: string;
  accountLead: string;
  gmailButton: string;
  emailLabel: string;
  passwordLabel: string;
  confirmLabel: string;
  createAccount: string;
  enterAccount: string;
  haveAccount: string;
  needNewAccount: string;
  passwordShort: string;
  passwordMismatch: string;
  accountExists: string;
  badCredentials: string;
  signedAlready: string;
  signOut: string;
  backHome: string;
  greet: string;
  errorTitle: string;
  errorBody: string;
  retry: string;
};

export const copy: Record<Locale, Copy> = {
  es: {
    promise: "Compañía y cuidado por voz para personas mayores.",
    promiseLines: ["Compañía y cuidado por voz", "para personas mayores."],
    talk: "¡Conversemos!",
    end: "Terminar",
    connecting: "Conectando",
    language: "Idioma",
    signedIn: "Ya entraste. Toca el círculo y conversemos.",
    signInFailed: "No pudimos entrar. Toca el círculo y lo intentamos otra vez.",
    paid: "Si el pago salió bien, toca el círculo y seguimos conversando.",
    payFailed: "El pago no se hizo. Toca el círculo cuando quieras intentarlo.",
    noAudio: "Este aparato no puede abrir el audio.",
    needMic: "Zallud necesita el micrófono. Permítelo y toca el círculo otra vez.",
    rate: "Hay muchas llamadas seguidas. Espera un momento y toca el círculo otra vez.",
    voiceDown: "La voz todavía no está lista. Toca el círculo más tarde, o pídele a la familia que la conecte.",
    dropped: "La llamada se cortó. Toca el círculo para seguir.",
    timedOut: "La llamada llegó a su tiempo. Toca el círculo si quieres seguir.",
    nameSaved: "El nombre quedó guardado. Úsalo de vez en cuando.",
    nameFailed: "No pude guardar el nombre.",
    memorySaved: "Quedó recordado. Confírmalo en una frase.",
    memoryFailed: "No se pudo guardar.",
    accountDown: "La cuenta todavía no está lista. Dile que la familia debe conectarla.",
    gmailOpen: "Dile con calma, en una frase, estas palabras: Te llevo a la página para entrar; toca el botón «Continuar con Google».",
    accountOpen: "Se abre la cuenta. Dile que puede entrar con Gmail, o con correo y contraseña.",
    emailBad: "El correo no se entendió. Pídelo otra vez, despacio.",
    emailFailed: "No se pudo enviar el enlace.",
    emailSent: "El enlace va en camino. Dile que revise el correo en este aparato.",
    payAgain: "Pregúntale otra vez si paga con tarjeta o con Mercado Pago.",
    needAccount: "Primero tiene que entrar. Pregúntale si entra con Gmail, o con correo y contraseña.",
    payDown: "El pago todavía no está listo. Dile que la familia debe conectarlo.",
    payOpen: "Se abre el pago. Dile en una frase que ya puede pagarlo.",
    keepTalking: "Sigue la conversación.",
    accountTitle: "Tu cuenta",
    accountLead: "Entra con Gmail, o con tu correo y una contraseña.",
    gmailButton: "Entrar con Gmail",
    emailLabel: "Correo",
    passwordLabel: "Contraseña",
    confirmLabel: "Repite la contraseña",
    createAccount: "Crear cuenta",
    enterAccount: "Entrar",
    haveAccount: "Ya tengo cuenta",
    needNewAccount: "Quiero crear una cuenta",
    passwordShort: "La contraseña necesita al menos 8 letras o números.",
    passwordMismatch: "Las dos contraseñas no son iguales.",
    accountExists: "Ese correo ya tiene cuenta. Entra con tu contraseña.",
    badCredentials: "El correo o la contraseña no coinciden.",
    signedAlready: "Ya entraste.",
    signOut: "Salir",
    backHome: "Volver a conversar",
    greet: "Acabo de tocar el círculo. Salúdame en una frase corta y pregúntame cómo estoy.",
    errorTitle: "Algo salió mal",
    errorBody: "Esta página no pudo terminar de cargar.",
    retry: "Reintentar",
  },
  en: {
    promise: "Company and care by voice for older adults.",
    promiseLines: ["Company and care by voice", "for older adults."],
    talk: "Let's talk!",
    end: "End",
    connecting: "Connecting",
    language: "Language",
    signedIn: "You are signed in. Tap the circle and we can talk.",
    signInFailed: "We could not sign you in. Tap the circle and we will try again.",
    paid: "If the payment went through, tap the circle and we can keep talking.",
    payFailed: "The payment did not go through. Tap the circle when you want to try again.",
    noAudio: "This device cannot open the audio.",
    needMic: "Zallud needs the microphone. Allow it and tap the circle again.",
    rate: "There are many calls in a row. Wait a moment and tap the circle again.",
    voiceDown: "The voice is not ready yet. Tap the circle later, or ask family to connect it.",
    dropped: "The call stopped. Tap the circle to continue.",
    timedOut: "The call reached its time. Tap the circle if you want to continue.",
    nameSaved: "The name is saved. Use it now and then.",
    nameFailed: "I could not save the name.",
    memorySaved: "That is remembered. Confirm it in one sentence.",
    memoryFailed: "It could not be saved.",
    accountDown: "The account is not ready yet. Tell them family needs to connect it.",
    gmailOpen: "Tell them calmly, in one sentence, these words: I'll take you to the sign-in page; tap the “Continue with Google” button.",
    accountOpen: "The account page is opening. Tell them they can use Gmail, or email and a password.",
    emailBad: "The email was not clear. Ask for it again, slowly.",
    emailFailed: "The link could not be sent.",
    emailSent: "The link is on its way. Tell them to check the email on this device.",
    payAgain: "Ask again whether they pay by card or with Mercado Pago.",
    needAccount: "They need to sign in first. Ask if they want Gmail, or email and a password.",
    payDown: "Payment is not ready yet. Tell them family needs to connect it.",
    payOpen: "Payment is opening. Tell them in one sentence that they can pay now.",
    keepTalking: "Continue the conversation.",
    accountTitle: "Your account",
    accountLead: "Sign in with Gmail, or with your email and a password.",
    gmailButton: "Sign in with Gmail",
    emailLabel: "Email",
    passwordLabel: "Password",
    confirmLabel: "Repeat the password",
    createAccount: "Create account",
    enterAccount: "Sign in",
    haveAccount: "I already have an account",
    needNewAccount: "I want to create an account",
    passwordShort: "The password needs at least 8 letters or numbers.",
    passwordMismatch: "The two passwords are not the same.",
    accountExists: "That email already has an account. Sign in with your password.",
    badCredentials: "The email or the password does not match.",
    signedAlready: "You are signed in.",
    signOut: "Sign out",
    backHome: "Back to talking",
    greet: "I just tapped the circle. Greet me in one short sentence and ask how I am.",
    errorTitle: "Something went wrong",
    errorBody: "This page could not finish loading.",
    retry: "Try again",
  },
  fr: {
    promise: "Compagnie et soin par la voix pour les personnes âgées.",
    promiseLines: ["Compagnie et soin par la voix", "pour les personnes âgées."],
    talk: "Parlons !",
    end: "Terminer",
    connecting: "Connexion",
    language: "Langue",
    signedIn: "Vous êtes connecté. Touchez le cercle et parlons.",
    signInFailed: "La connexion a échoué. Touchez le cercle et réessayons.",
    paid: "Si le paiement a réussi, touchez le cercle et continuons.",
    payFailed: "Le paiement n'a pas eu lieu. Touchez le cercle pour réessayer.",
    noAudio: "Cet appareil ne peut pas ouvrir le son.",
    needMic: "Zallud a besoin du micro. Autorisez-le et touchez le cercle encore.",
    rate: "Il y a trop d'appels. Attendez un moment et touchez le cercle encore.",
    voiceDown: "La voix n'est pas encore prête. Touchez le cercle plus tard, ou demandez à la famille de la connecter.",
    dropped: "L'appel s'est coupé. Touchez le cercle pour continuer.",
    timedOut: "L'appel est arrivé à sa fin. Touchez le cercle si vous voulez continuer.",
    nameSaved: "Le nom est enregistré. Utilisez-le de temps en temps.",
    nameFailed: "Je n'ai pas pu enregistrer le nom.",
    memorySaved: "C'est retenu. Confirmez-le en une phrase.",
    memoryFailed: "Cela n'a pas pu être enregistré.",
    accountDown: "Le compte n'est pas encore prêt. Dites-lui que la famille doit le connecter.",
    gmailOpen: "Dis-lui calmement, en une phrase, ces mots : Je vous emmène sur la page de connexion ; touchez le bouton « Continuer avec Google ».",
    accountOpen: "La page du compte s'ouvre. Dites qu'on peut entrer avec Gmail, ou avec e-mail et mot de passe.",
    emailBad: "L'e-mail n'a pas été compris. Redemandez-le, lentement.",
    emailFailed: "Le lien n'a pas pu être envoyé.",
    emailSent: "Le lien est en route. Dites de regarder l'e-mail sur cet appareil.",
    payAgain: "Redemandez si le paiement se fait par carte ou avec Mercado Pago.",
    needAccount: "Il faut d'abord se connecter. Demandez si c'est avec Gmail, ou avec e-mail et mot de passe.",
    payDown: "Le paiement n'est pas encore prêt. Dites-lui que la famille doit le connecter.",
    payOpen: "Le paiement s'ouvre. Dites en une phrase que le paiement peut se faire.",
    keepTalking: "Continuez la conversation.",
    accountTitle: "Votre compte",
    accountLead: "Connectez-vous avec Gmail, ou avec votre e-mail et un mot de passe.",
    gmailButton: "Se connecter avec Gmail",
    emailLabel: "E-mail",
    passwordLabel: "Mot de passe",
    confirmLabel: "Répétez le mot de passe",
    createAccount: "Créer un compte",
    enterAccount: "Entrer",
    haveAccount: "J'ai déjà un compte",
    needNewAccount: "Je veux créer un compte",
    passwordShort: "Le mot de passe doit avoir au moins 8 lettres ou chiffres.",
    passwordMismatch: "Les deux mots de passe ne sont pas les mêmes.",
    accountExists: "Cet e-mail a déjà un compte. Entrez avec votre mot de passe.",
    badCredentials: "L'e-mail ou le mot de passe ne correspond pas.",
    signedAlready: "Vous êtes connecté.",
    signOut: "Se déconnecter",
    backHome: "Revenir à la conversation",
    greet: "Je viens de toucher le cercle. Saluez-moi en une phrase courte et demandez comment je vais.",
    errorTitle: "Un problème est survenu",
    errorBody: "Cette page n'a pas pu finir de charger.",
    retry: "Réessayer",
  },
  it: {
    promise: "Compagnia e cura a voce per le persone anziane.",
    promiseLines: ["Compagnia e cura a voce", "per le persone anziane."],
    talk: "Parliamo!",
    end: "Termina",
    connecting: "Connessione",
    language: "Lingua",
    signedIn: "Sei entrato. Tocca il cerchio e parliamo.",
    signInFailed: "Non siamo riusciti a entrare. Tocca il cerchio e riproviamo.",
    paid: "Se il pagamento è andato bene, tocca il cerchio e continuiamo.",
    payFailed: "Il pagamento non è riuscito. Tocca il cerchio quando vuoi riprovare.",
    noAudio: "Questo apparecchio non può aprire l'audio.",
    needMic: "Zallud ha bisogno del microfono. Consentilo e tocca di nuovo il cerchio.",
    rate: "Ci sono troppe chiamate. Aspetta un momento e tocca di nuovo il cerchio.",
    voiceDown: "La voce non è ancora pronta. Tocca il cerchio più tardi, o chiedi alla famiglia di collegarla.",
    dropped: "La chiamata si è interrotta. Tocca il cerchio per continuare.",
    timedOut: "La chiamata ha raggiunto il tempo massimo. Tocca il cerchio se vuoi continuare.",
    nameSaved: "Il nome è salvato. Usalo ogni tanto.",
    nameFailed: "Non ho potuto salvare il nome.",
    memorySaved: "È ricordato. Confermalo in una frase.",
    memoryFailed: "Non si è potuto salvare.",
    accountDown: "L'account non è ancora pronto. Di' che la famiglia deve collegarlo.",
    gmailOpen: "Di' con calma, in una frase, queste parole: Ti porto alla pagina per entrare; tocca il pulsante «Continua con Google».",
    accountOpen: "Si apre l'account. Di' che può entrare con Gmail, o con email e password.",
    emailBad: "L'email non si è capita. Chiedila di nuovo, piano.",
    emailFailed: "Il link non si è potuto inviare.",
    emailSent: "Il link è in arrivo. Di' di controllare l'email su questo apparecchio.",
    payAgain: "Chiedi di nuovo se paga con carta o con Mercado Pago.",
    needAccount: "Prima deve entrare. Chiedi se entra con Gmail, o con email e password.",
    payDown: "Il pagamento non è ancora pronto. Di' che la famiglia deve collegarlo.",
    payOpen: "Si apre il pagamento. Di' in una frase che ora può pagare.",
    keepTalking: "Continua la conversazione.",
    accountTitle: "Il tuo account",
    accountLead: "Entra con Gmail, o con la tua email e una password.",
    gmailButton: "Entra con Gmail",
    emailLabel: "Email",
    passwordLabel: "Password",
    confirmLabel: "Ripeti la password",
    createAccount: "Crea account",
    enterAccount: "Entra",
    haveAccount: "Ho già un account",
    needNewAccount: "Voglio creare un account",
    passwordShort: "La password deve avere almeno 8 lettere o numeri.",
    passwordMismatch: "Le due password non sono uguali.",
    accountExists: "Quella email ha già un account. Entra con la password.",
    badCredentials: "L'email o la password non coincidono.",
    signedAlready: "Sei entrato.",
    signOut: "Esci",
    backHome: "Torna a parlare",
    greet: "Ho appena toccato il cerchio. Salutami in una frase breve e chiedimi come sto.",
    errorTitle: "Qualcosa è andato storto",
    errorBody: "Questa pagina non ha potuto finire di caricarsi.",
    retry: "Riprova",
  },
  pt: {
    promise: "Companhia e cuidado por voz para pessoas idosas.",
    promiseLines: ["Companhia e cuidado por voz", "para pessoas idosas."],
    talk: "Vamos conversar!",
    end: "Encerrar",
    connecting: "Conectando",
    language: "Idioma",
    signedIn: "Você entrou. Toque no círculo e vamos conversar.",
    signInFailed: "Não conseguimos entrar. Toque no círculo e tentamos de novo.",
    paid: "Se o pagamento deu certo, toque o círculo e seguimos conversando.",
    payFailed: "O pagamento não foi feito. Toque no círculo quando quiser tentar de novo.",
    noAudio: "Este aparelho não consegue abrir o áudio.",
    needMic: "O Zallud precisa do microfone. Permita e toque o círculo de novo.",
    rate: "Há muitas chamadas seguidas. Espere um momento e toque o círculo de novo.",
    voiceDown: "A voz ainda não está pronta. Toque no círculo mais tarde, ou peça à família para conectá-la.",
    dropped: "A chamada caiu. Toque no círculo para continuar.",
    timedOut: "A chamada chegou ao fim do tempo. Toque no círculo se quiser continuar.",
    nameSaved: "O nome ficou salvo. Use-o de vez em quando.",
    nameFailed: "Não consegui salvar o nome.",
    memorySaved: "Ficou lembrado. Confirme em uma frase.",
    memoryFailed: "Não foi possível salvar.",
    accountDown: "A conta ainda não está pronta. Diga que a família precisa conectá-la.",
    gmailOpen: "Diga com calma, em uma frase, estas palavras: Vou levar você à página para entrar; toque no botão “Continuar com o Google”.",
    accountOpen: "A conta vai abrir. Diga que pode entrar com o Gmail, ou com e-mail e senha.",
    emailBad: "O e-mail não foi entendido. Peça de novo, devagar.",
    emailFailed: "Não foi possível enviar o link.",
    emailSent: "O link está a caminho. Diga para olhar o e-mail neste aparelho.",
    payAgain: "Pergunte de novo se paga com cartão ou com Mercado Pago.",
    needAccount: "Primeiro precisa entrar. Pergunte se entra com o Gmail, ou com e-mail e senha.",
    payDown: "O pagamento ainda não está pronto. Diga que a família precisa conectá-lo.",
    payOpen: "O pagamento vai abrir. Diga em uma frase que já pode pagar.",
    keepTalking: "Siga a conversa.",
    accountTitle: "Sua conta",
    accountLead: "Entre com o Gmail, ou com o seu e-mail e uma senha.",
    gmailButton: "Entrar com o Gmail",
    emailLabel: "E-mail",
    passwordLabel: "Senha",
    confirmLabel: "Repita a senha",
    createAccount: "Criar conta",
    enterAccount: "Entrar",
    haveAccount: "Já tenho conta",
    needNewAccount: "Quero criar uma conta",
    passwordShort: "A senha precisa de pelo menos 8 letras ou números.",
    passwordMismatch: "As duas senhas não são iguais.",
    accountExists: "Esse e-mail já tem conta. Entre com a sua senha.",
    badCredentials: "O e-mail ou a senha não conferem.",
    signedAlready: "Você entrou.",
    signOut: "Sair",
    backHome: "Voltar a conversar",
    greet: "Acabei de tocar o círculo. Cumprimente-me em uma frase curta e pergunte como estou.",
    errorTitle: "Algo deu errado",
    errorBody: "Esta página não conseguiu terminar de carregar.",
    retry: "Tentar de novo",
  },
};

export function textFor(locale: Locale): Copy {
  return copy[locale] ?? copy.es;
}
