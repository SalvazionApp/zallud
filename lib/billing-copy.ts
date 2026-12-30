import type { Locale } from "./locale";
import { PAID_PLAN_IDS, PAID_PLANS, planName } from "./plans";

export type BillingCopy = {
  title: string;
  lead: string;
  trialNote: string;
  perMonth: string;
  minutes: (n: number) => string;
  hours: (n: number) => string;
  card: string;
  mercadoPago: string;
  clpNote: (clp: string) => string;
  signInFirst: string;
  currentTrial: (days: number) => string;
  currentTrialEnded: string;
  currentPaid: (plan: string, minutesLeft: number | null) => string;
  currentPlan: string;
  cancel: string;
  cancelConfirm: string;
  cancelDone: (date: string) => string;
  cancelDoneNoDate: string;
  cancelFailed: string;
  cancelPending: string;
  payUnavailable: string;
  paySoon: string;
  back: string;
  renewNote: string;
  promptTitle: string;
  promptBody: string;
  promptSubscribe: string;
  promptClose: string;
  blockedTrialEnded: string;
  blockedQuota: string;
  needsAccount: string;
  seePlans: string;
  plansLink: string;
  popular: string;
};

export const BILLING_COPY: Record<Locale, BillingCopy> = {
  es: {
    title: "Planes de Zallud",
    lead: "Elige el plan que más te acompañe. Al crear tu cuenta tienes una muestra gratis de 3 días, sin tarjeta, y puedes cambiar o cancelar tu plan cuando quieras.",
    trialNote: "Al crear tu cuenta tienes una muestra gratis de 3 días, sin tarjeta.",
    perMonth: "al mes",
    minutes: (n) => `${n} minutos de conversación al mes`,
    hours: (n) => `${n} horas`,
    card: "Pagar con tarjeta",
    mercadoPago: "Pagar con Mercado Pago",
    clpNote: (clp) => `Con Mercado Pago: $${clp} CLP al mes`,
    signInFirst: "Primero entra a tu cuenta para elegir un plan.",
    currentTrial: (days) => `Estás en tu muestra gratis de 3 días. ${days === 1 ? "Te queda 1 día" : `Te quedan ${days} días`}.`,
    currentTrialEnded: "Tu muestra gratis de 3 días terminó. Elige un plan para seguir conversando.",
    currentPaid: (plan, left) => `Tu plan actual es ${plan}.${left === null ? "" : ` Este mes te quedan ${left} minutos.`}`,
    currentPlan: "Tu plan actual",
    cancel: "Cancelar suscripción",
    cancelConfirm: "¿Quieres cancelar tu suscripción? No habrá más cobros y mantendrás tu plan hasta el final del mes ya pagado.",
    cancelDone: (date) => `Tu suscripción quedó cancelada. Mantienes tu plan hasta el ${date}.`,
    cancelDoneNoDate: "Tu suscripción quedó cancelada. No habrá más cobros.",
    cancelFailed: "No pudimos cancelar ahora. Inténtalo más tarde o escribe a tu familia.",
    cancelPending: "Pedimos la cancelación. Si en unos minutos sigue apareciendo activa, escríbenos.",
    payUnavailable: "El pago todavía no está disponible. Inténtalo más tarde.",
    paySoon: "Pagos disponibles muy pronto",
    back: "Volver al inicio",
    renewNote: "El plan se renueva cada mes hasta que lo canceles.",
    promptTitle: "¿Te gustaría seguir conversando con Zallud?",
    promptBody: "Si te gusta, puedes elegir un plan. Sin apuro.",
    promptSubscribe: "Ver los planes",
    promptClose: "Ahora no",
    blockedTrialEnded: "Tu muestra gratis de 3 días terminó. Para seguir conversando, elige un plan.",
    blockedQuota: "Ya usaste los minutos de tu plan este mes. Puedes cambiar a un plan con más minutos.",
    needsAccount: "Para conversar con Zallud, primero crea tu cuenta. Tienes una muestra gratis de 3 días, sin tarjeta.",
    seePlans: "Ver los planes",
    plansLink: "Planes",
    popular: "Más elegido",
  },
  en: {
    title: "Zallud plans",
    lead: "Choose the plan that keeps you company best. When you create your account, you get a 3-day free trial with no card, and you can change or cancel your plan whenever you want.",
    trialNote: "When you create your account you get a 3-day free trial, with no card.",
    perMonth: "per month",
    minutes: (n) => `${n} minutes of conversation per month`,
    hours: (n) => `${n} hours`,
    card: "Pay by card",
    mercadoPago: "Pay with Mercado Pago",
    clpNote: (clp) => `With Mercado Pago: $${clp} CLP per month`,
    signInFirst: "Sign in first to choose a plan.",
    currentTrial: (days) => `You are on your 3-day free trial. ${days === 1 ? "1 day left" : `${days} days left`}.`,
    currentTrialEnded: "Your 3-day free trial has ended. Choose a plan to keep talking.",
    currentPaid: (plan, left) => `Your current plan is ${plan}.${left === null ? "" : ` You have ${left} minutes left this month.`}`,
    currentPlan: "Your current plan",
    cancel: "Cancel subscription",
    cancelConfirm: "Do you want to cancel your subscription? There will be no more charges, and you keep your plan until the end of the month you already paid.",
    cancelDone: (date) => `Your subscription is cancelled. You keep your plan until ${date}.`,
    cancelDoneNoDate: "Your subscription is cancelled. There will be no more charges.",
    cancelFailed: "We could not cancel right now. Try again later or ask your family.",
    cancelPending: "We asked for the cancellation. If it still shows as active in a few minutes, contact us.",
    payUnavailable: "Payment is not available yet. Try again later.",
    paySoon: "Payments available very soon",
    back: "Back to home",
    renewNote: "The plan renews every month until you cancel it.",
    promptTitle: "Would you like to keep talking with Zallud?",
    promptBody: "If you like it, you can choose a plan. No rush.",
    promptSubscribe: "See the plans",
    promptClose: "Not now",
    blockedTrialEnded: "Your 3-day free trial has ended. To keep talking, choose a plan.",
    blockedQuota: "You have used this month's minutes on your plan. You can change to a plan with more minutes.",
    needsAccount: "To talk with Zallud, create your account first. You get a 3-day free trial, with no card.",
    seePlans: "See the plans",
    plansLink: "Plans",
    popular: "Most chosen",
  },
  fr: {
    title: "Les plans Zallud",
    lead: "Choisissez le plan qui vous accompagne le mieux. En créant votre compte, vous bénéficiez d’un essai gratuit de 3 jours, sans carte, et vous pouvez changer de plan ou l’annuler quand vous le souhaitez.",
    trialNote: "En créant votre compte, vous avez un essai gratuit de 3 jours, sans carte.",
    perMonth: "par mois",
    minutes: (n) => `${n} minutes de conversation par mois`,
    hours: (n) => `${n} heures`,
    card: "Payer par carte",
    mercadoPago: "Payer avec Mercado Pago",
    clpNote: (clp) => `Avec Mercado Pago : $${clp} CLP par mois`,
    signInFirst: "Connectez-vous d'abord pour choisir un plan.",
    currentTrial: (days) => `Vous êtes dans votre essai gratuit de 3 jours. ${days === 1 ? "Il reste 1 jour" : `Il reste ${days} jours`}.`,
    currentTrialEnded: "Votre essai gratuit de 3 jours est terminé. Choisissez un plan pour continuer à parler.",
    currentPaid: (plan, left) => `Votre plan actuel est ${plan}.${left === null ? "" : ` Il vous reste ${left} minutes ce mois-ci.`}`,
    currentPlan: "Votre plan actuel",
    cancel: "Annuler l'abonnement",
    cancelConfirm: "Voulez-vous annuler votre abonnement ? Il n'y aura plus de prélèvement et vous gardez votre plan jusqu'à la fin du mois déjà payé.",
    cancelDone: (date) => `Votre abonnement est annulé. Vous gardez votre plan jusqu'au ${date}.`,
    cancelDoneNoDate: "Votre abonnement est annulé. Il n'y aura plus de prélèvement.",
    cancelFailed: "Nous n'avons pas pu annuler maintenant. Réessayez plus tard ou demandez à votre famille.",
    cancelPending: "Nous avons demandé l'annulation. Si l'abonnement semble encore actif dans quelques minutes, écrivez-nous.",
    payUnavailable: "Le paiement n'est pas encore disponible. Réessayez plus tard.",
    paySoon: "Paiements disponibles très bientôt",
    back: "Retour à l'accueil",
    renewNote: "Le plan se renouvelle chaque mois jusqu'à l'annulation.",
    promptTitle: "Aimeriez-vous continuer à parler avec Zallud ?",
    promptBody: "Si cela vous plaît, vous pouvez choisir un plan. Sans vous presser.",
    promptSubscribe: "Voir les plans",
    promptClose: "Pas maintenant",
    blockedTrialEnded: "Votre essai gratuit de 3 jours est terminé. Pour continuer à parler, choisissez un plan.",
    blockedQuota: "Vous avez utilisé les minutes de votre plan ce mois-ci. Vous pouvez passer à un plan avec plus de minutes.",
    needsAccount: "Pour parler avec Zallud, créez d'abord votre compte. Vous avez un essai gratuit de 3 jours, sans carte.",
    seePlans: "Voir les plans",
    plansLink: "Plans",
    popular: "Le plus choisi",
  },
  it: {
    title: "I piani di Zallud",
    lead: "Scegli il piano che ti fa più compagnia. Quando crei il tuo account hai una prova gratuita di 3 giorni, senza carta, e puoi cambiare o annullare il tuo piano quando vuoi.",
    trialNote: "Quando crei il tuo account hai una prova gratuita di 3 giorni, senza carta.",
    perMonth: "al mese",
    minutes: (n) => `${n} minuti di conversazione al mese`,
    hours: (n) => `${n} ore`,
    card: "Paga con carta",
    mercadoPago: "Paga con Mercado Pago",
    clpNote: (clp) => `Con Mercado Pago: $${clp} CLP al mese`,
    signInFirst: "Prima entra nel tuo account per scegliere un piano.",
    currentTrial: (days) => `Sei nella prova gratuita di 3 giorni. ${days === 1 ? "Ti resta 1 giorno" : `Ti restano ${days} giorni`}.`,
    currentTrialEnded: "La tua prova gratuita di 3 giorni è finita. Scegli un piano per continuare a parlare.",
    currentPaid: (plan, left) => `Il tuo piano attuale è ${plan}.${left === null ? "" : ` Questo mese ti restano ${left} minuti.`}`,
    currentPlan: "Il tuo piano attuale",
    cancel: "Annulla l'abbonamento",
    cancelConfirm: "Vuoi annullare l'abbonamento? Non ci saranno altri addebiti e mantieni il piano fino alla fine del mese già pagato.",
    cancelDone: (date) => `Il tuo abbonamento è annullato. Mantieni il piano fino al ${date}.`,
    cancelDoneNoDate: "Il tuo abbonamento è annullato. Non ci saranno altri addebiti.",
    cancelFailed: "Non siamo riusciti ad annullare ora. Riprova più tardi o chiedi alla tua famiglia.",
    cancelPending: "Abbiamo chiesto l'annullamento. Se tra qualche minuto risulta ancora attivo, scrivici.",
    payUnavailable: "Il pagamento non è ancora disponibile. Riprova più tardi.",
    paySoon: "Pagamenti disponibili molto presto",
    back: "Torna alla home",
    renewNote: "Il piano si rinnova ogni mese finché non lo annulli.",
    promptTitle: "Ti piacerebbe continuare a parlare con Zallud?",
    promptBody: "Se ti piace, puoi scegliere un piano. Con calma.",
    promptSubscribe: "Vedi i piani",
    promptClose: "Non ora",
    blockedTrialEnded: "La tua prova gratuita di 3 giorni è finita. Per continuare a parlare, scegli un piano.",
    blockedQuota: "Hai usato i minuti del tuo piano questo mese. Puoi passare a un piano con più minuti.",
    needsAccount: "Per parlare con Zallud, prima crea il tuo account. Hai una prova gratuita di 3 giorni, senza carta.",
    seePlans: "Vedi i piani",
    plansLink: "Piani",
    popular: "Il più scelto",
  },
  pt: {
    title: "Planos do Zallud",
    lead: "Escolha o plano que mais lhe faz companhia. Ao criar sua conta, você tem um teste grátis de 3 dias, sem cartão, e pode mudar ou cancelar seu plano quando quiser.",
    trialNote: "Ao criar sua conta, você tem um teste grátis de 3 dias, sem cartão.",
    perMonth: "por mês",
    minutes: (n) => `${n} minutos de conversa por mês`,
    hours: (n) => `${n} horas`,
    card: "Pagar com cartão",
    mercadoPago: "Pagar com Mercado Pago",
    clpNote: (clp) => `Com Mercado Pago: $${clp} CLP por mês`,
    signInFirst: "Primeiro entre na sua conta para escolher um plano.",
    currentTrial: (days) => `Você está no teste grátis de 3 dias. ${days === 1 ? "Falta 1 dia" : `Faltam ${days} dias`}.`,
    currentTrialEnded: "Seu teste grátis de 3 dias terminou. Escolha um plano para continuar conversando.",
    currentPaid: (plan, left) => `Seu plano atual é ${plan}.${left === null ? "" : ` Neste mês faltam ${left} minutos.`}`,
    currentPlan: "Seu plano atual",
    cancel: "Cancelar assinatura",
    cancelConfirm: "Deseja cancelar sua assinatura? Não haverá mais cobranças e você mantém o plano até o fim do mês já pago.",
    cancelDone: (date) => `Sua assinatura foi cancelada. Você mantém o plano até ${date}.`,
    cancelDoneNoDate: "Sua assinatura foi cancelada. Não haverá mais cobranças.",
    cancelFailed: "Não conseguimos cancelar agora. Tente mais tarde ou peça ajuda à sua família.",
    cancelPending: "Pedimos o cancelamento. Se em alguns minutos ainda aparecer ativa, escreva para nós.",
    payUnavailable: "O pagamento ainda não está disponível. Tente mais tarde.",
    paySoon: "Pagamentos disponíveis muito em breve",
    back: "Voltar ao início",
    renewNote: "O plano se renova todo mês até você cancelar.",
    promptTitle: "Gostaria de continuar conversando com o Zallud?",
    promptBody: "Se você gostar, pode escolher um plano. Sem pressa.",
    promptSubscribe: "Ver os planos",
    promptClose: "Agora não",
    blockedTrialEnded: "Seu teste grátis de 3 dias terminou. Para continuar conversando, escolha um plano.",
    blockedQuota: "Você já usou os minutos do seu plano neste mês. Pode mudar para um plano com mais minutos.",
    needsAccount: "Para conversar com o Zallud, primeiro crie sua conta. Você tem um teste grátis de 3 dias, sem cartão.",
    seePlans: "Ver os planos",
    plansLink: "Planos",
    popular: "Mais escolhido",
  },
};

export function billingCopy(locale: Locale): BillingCopy {
  return BILLING_COPY[locale] || BILLING_COPY.es;
}

/** Short list of the three plans, spoken by the voice agent. */
export function spokenPlans(locale: Locale): string {
  const parts = PAID_PLAN_IDS.map((id) => {
    const plan = PAID_PLANS[id];
    const name = planName(id, locale);
    const hours = plan.monthlyMinutes / 60;
    switch (locale) {
      case "es":
        return `${name}, ${plan.usd} dólares al mes, con ${plan.monthlyMinutes} minutos (${hours} horas)`;
      case "fr":
        return `${name}, ${plan.usd} dollars par mois, avec ${plan.monthlyMinutes} minutes (${hours} heures)`;
      case "it":
        return `${name}, ${plan.usd} dollari al mese, con ${plan.monthlyMinutes} minuti (${hours} ore)`;
      case "pt":
        return `${name}, ${plan.usd} dólares por mês, com ${plan.monthlyMinutes} minutos (${hours} horas)`;
      default:
        return `${name}, ${plan.usd} dollars a month, with ${plan.monthlyMinutes} minutes (${hours} hours)`;
    }
  });
  return parts.join("; ");
}

/**
 * Instruction sent to the realtime agent once, about 15 minutes into the user's first conversation.
 * Warm, once, no pressure, no urgency or guilt. Only benefits the product has:
 * more monthly minutes, Zallud remembers the person between conversations, and the family can follow
 * summaries on the family board with the family code.
 */
export function firstConversationPrompt(locale: Locale): string {
  const plans = spokenPlans(locale);
  switch (locale) {
    case "es":
      return [
        "Instrucción de Zallud, no la leas tal cual.",
        "En una pausa natural, y solo esta vez, cuéntale con cariño y sin presionar que, si le gusta conversar contigo, puede seguir con un plan.",
        "Menciona en pocas palabras: con un plan tiene más minutos al mes para conversar, tú recuerdas su nombre y sus recuerdos entre conversaciones, y su familia puede ver un resumen de las conversaciones con el código familiar.",
        `Nombra brevemente los tres planes: ${plans}.`,
        "No uses apuro, culpa ni miedo. No insistas. Después sigue la conversación con normalidad, en el tema que estaban hablando.",
        "No cortes la conversación.",
      ].join(" ");
    case "fr":
      return [
        "Instruction de Zallud, ne la lis pas telle quelle.",
        "Lors d'une pause naturelle, et une seule fois, dis avec douceur et sans pression que, si la personne aime parler avec toi, elle peut continuer avec un plan.",
        "Mentionne brièvement : avec un plan, il y a plus de minutes par mois pour parler, tu te souviens de son nom et de ses souvenirs d'une conversation à l'autre, et sa famille peut voir un résumé des conversations avec le code famille.",
        `Nomme brièvement les trois plans : ${plans}.`,
        "N'utilise ni urgence, ni culpabilité, ni peur. N'insiste pas. Ensuite continue la conversation normalement, sur le sujet en cours.",
        "Ne coupe pas la conversation.",
      ].join(" ");
    case "it":
      return [
        "Istruzione di Zallud, non leggerla così com'è.",
        "In una pausa naturale, e solo questa volta, racconta con affetto e senza pressione che, se le piace parlare con te, può continuare con un piano.",
        "Ricorda in poche parole: con un piano ha più minuti al mese per parlare, tu ricordi il suo nome e i suoi ricordi tra una conversazione e l'altra, e la sua famiglia può vedere un riassunto delle conversazioni con il codice famiglia.",
        `Nomina brevemente i tre piani: ${plans}.`,
        "Non usare fretta, senso di colpa o paura. Non insistere. Poi continua la conversazione normalmente, sull'argomento di cui stavate parlando.",
        "Non interrompere la conversazione.",
      ].join(" ");
    case "pt":
      return [
        "Instrução do Zallud, não leia assim.",
        "Em uma pausa natural, e só desta vez, conte com carinho e sem pressionar que, se gosta de conversar com você, pode continuar com um plano.",
        "Mencione em poucas palavras: com um plano tem mais minutos por mês para conversar, você lembra o nome e as lembranças entre conversas, e a família pode ver um resumo das conversas com o código familiar.",
        `Diga brevemente os três planos: ${plans}.`,
        "Não use pressa, culpa nem medo. Não insista. Depois continue a conversa normalmente, no assunto que estavam falando.",
        "Não encerre a conversa.",
      ].join(" ");
    default:
      return [
        "Zallud instruction, do not read it aloud as written.",
        "At a natural pause, and only this once, warmly and without pressure tell them that, if they enjoy talking with you, they can continue with a plan.",
        "Briefly mention: with a plan there are more minutes a month to talk, you remember their name and memories between conversations, and their family can see a summary of the conversations with the family code.",
        `Briefly name the three plans: ${plans}.`,
        "Do not use urgency, guilt or fear. Do not insist. Then keep talking normally, on the topic you were discussing.",
        "Do not end the conversation.",
      ].join(" ");
  }
}
