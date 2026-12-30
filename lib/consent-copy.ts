import type { Locale } from "./locale";

export type ConsentCopy = {
  title: string;
  points: string[];
  emergency: string;
  checkTerms: string;
  checkData: string;
  checkImprove: string;
  accept: string;
  decline: string;
  missing: string;
  privacy: string;
  terms: string;
  listen: string;
  onlySpanish: string;
  back: string;
  revoke: string;
  revoked: string;
  improveOn: string;
  improveOff: string;
  withdrawImprove: string;
  improveWithdrawn: string;
  noConsent: string;
  given: string;
  revokeFailed: string;
  revokeSignIn: string;
};

export const CONSENT_COPY: Record<Locale, ConsentCopy> = {
  "es": {
    "title": "Antes de conversar",
    "points": [
      "Zallud es una inteligencia artificial. No es una persona ni un médico.",
      "Tu voz se envía a un proveedor en Estados Unidos para poder responderte.",
      "Guardamos por escrito lo que conversamos en tu cuenta, para prestarte el servicio y recordarte.",
      "Si compartes tu código familiar, esa persona podrá leer tus conversaciones.",
      "Puedes pedir que borremos tus datos en cualquier momento."
    ],
    "emergency": "Si tienes una emergencia, llama al 911 en Estados Unidos o al número de emergencias de tu país.",
    "checkTerms": "Acepto los Términos de Servicio y confirmo que tengo 18 años o más.",
    "checkData": "Acepto que Zallud use y guarde lo que converse, incluidos datos de salud, ánimo o religión, y que se procese en Estados Unidos u otros países donde operan sus proveedores, como explica la Política de Privacidad.",
    "checkImprove": "(Opcional) Quiero ayudar a mejorar Zallud: acepto que mis conversaciones, anonimizadas cuando sea posible, se usen para mejorar Zallud en general. Puedo retirar este permiso cuando quiera y el servicio no depende de él.",
    "accept": "Aceptar y conversar",
    "decline": "Ahora no",
    "missing": "Para continuar, marca las dos primeras casillas.",
    "privacy": "Privacidad",
    "terms": "Términos",
    "listen": "Escuchar este aviso",
    "onlySpanish": "",
    "back": "Volver a Zallud",
    "revoke": "Retirar mi permiso en este aparato",
    "revoked": "Listo. Zallud te pedirá permiso otra vez antes de conversar. Para borrar lo guardado, escribe a info@salvazion.org.",
    "improveOn": "Diste el permiso opcional para mejorar Zallud.",
    "improveOff": "No diste el permiso opcional para mejorar Zallud.",
    "withdrawImprove": "Retirar el permiso para mejorar Zallud",
    "improveWithdrawn": "Listo. Retiraste el permiso opcional para mejorar Zallud. Puedes seguir usando Zallud igual.",
    "noConsent": "No hay un permiso guardado en este aparato.",
    "given": "Diste tu permiso en este aparato el",
    "revokeFailed": "No pudimos guardar el cambio. Inténtalo de nuevo o escribe a info@salvazion.org.",
    "revokeSignIn": "Para retirar este permiso, primero entra a tu cuenta."
  },
  "en": {
    "title": "Before we talk",
    "points": [
      "Zallud is an artificial intelligence. It is not a person or a doctor.",
      "Your voice is sent to a provider in the United States so it can answer you.",
      "We save a written record of our conversation in your account, to provide the service and remember you.",
      "If you share your family code, that person will be able to read your conversations.",
      "You can ask us to delete your data at any time."
    ],
    "emergency": "If you have an emergency, call 911 in the United States or the emergency number in your country.",
    "checkTerms": "I accept the Terms of Service and confirm that I am 18 or older.",
    "checkData": "I agree that Zallud may use and store what I say, including health, mood or religious information, and process it in the United States or other countries where its providers operate, as explained in the Privacy Policy.",
    "checkImprove": "(Optional) I want to help improve Zallud: I agree that my conversations, anonymized where possible, may be used to improve Zallud in general. I can withdraw this permission at any time, and the service does not depend on it.",
    "accept": "Accept and talk",
    "decline": "Not now",
    "missing": "To continue, check the first two boxes.",
    "privacy": "Privacy",
    "terms": "Terms",
    "listen": "Listen to this notice",
    "onlySpanish": "",
    "back": "Back to Zallud",
    "revoke": "Withdraw my consent on this device",
    "revoked": "Done. Zallud will ask for your consent again. To delete stored data, write to info@salvazion.org.",
    "improveOn": "You gave the optional permission to improve Zallud.",
    "improveOff": "You did not give the optional permission to improve Zallud.",
    "withdrawImprove": "Withdraw permission to improve Zallud",
    "improveWithdrawn": "Done. You withdrew the optional permission to improve Zallud. You can keep using Zallud as before.",
    "noConsent": "No consent is stored on this device.",
    "given": "You gave consent on this device on",
    "revokeFailed": "We couldn't save the change. Try again or write to info@salvazion.org.",
    "revokeSignIn": "To withdraw this permission, sign in to your account first."
  },
  "fr": {
    "title": "Avant de discuter",
    "points": [
      "Zallud est une intelligence artificielle. Ce n'est ni une personne ni un médecin.",
      "Votre voix est envoyée à un prestataire aux États-Unis pour pouvoir vous répondre.",
      "Nous enregistrons par écrit ce que nous disons dans votre compte, pour fournir le service et nous souvenir de vous.",
      "Si vous partagez votre code famille, cette personne pourra lire vos conversations.",
      "Vous pouvez demander la suppression de vos données à tout moment."
    ],
    "emergency": "Si vous avez une urgence, appelez le 911 aux États-Unis ou le numéro d’urgence de votre pays.",
    "checkTerms": "J'accepte les Conditions d'utilisation et je confirme avoir 18 ans ou plus.",
    "checkData": "J'accepte que Zallud utilise et conserve ce que je dis, y compris des informations de santé, d'humeur ou de religion, et les traite aux États-Unis ou dans d'autres pays où opèrent ses prestataires, comme l'explique la Politique de confidentialité.",
    "checkImprove": "(Facultatif) Je souhaite aider à améliorer Zallud : j'accepte que mes conversations, anonymisées lorsque c'est possible, soient utilisées pour améliorer Zallud en général. Je peux retirer cet accord à tout moment, et le service n'en dépend pas.",
    "accept": "Accepter et discuter",
    "decline": "Pas maintenant",
    "missing": "Pour continuer, cochez les deux premières cases.",
    "privacy": "Confidentialité",
    "terms": "Conditions",
    "listen": "Écouter cet avis",
    "onlySpanish": "",
    "back": "Retour à Zallud",
    "revoke": "Retirer mon accord sur cet appareil",
    "revoked": "C'est fait. Zallud vous redemandera votre accord. Pour supprimer les données conservées, écrivez à info@salvazion.org.",
    "improveOn": "Vous avez donné l'accord facultatif pour améliorer Zallud.",
    "improveOff": "Vous n'avez pas donné l'accord facultatif pour améliorer Zallud.",
    "withdrawImprove": "Retirer l'accord pour améliorer Zallud",
    "improveWithdrawn": "C'est fait. Vous avez retiré l'accord facultatif pour améliorer Zallud. Vous pouvez continuer à utiliser Zallud.",
    "noConsent": "Aucun accord n'est enregistré sur cet appareil.",
    "given": "Vous avez donné votre accord sur cet appareil le",
    "revokeFailed": "Nous n'avons pas pu enregistrer la modification. Réessayez ou écrivez à info@salvazion.org.",
    "revokeSignIn": "Pour retirer cet accord, connectez-vous d'abord à votre compte."
  },
  "it": {
    "title": "Prima di parlare",
    "points": [
      "Zallud è un'intelligenza artificiale. Non è una persona né un medico.",
      "La tua voce viene inviata a un fornitore negli Stati Uniti per poterti rispondere.",
      "Salviamo per iscritto ciò che diciamo nel tuo account, per fornirti il servizio e ricordarti.",
      "Se condividi il tuo codice famiglia, quella persona potrà leggere le tue conversazioni.",
      "Puoi chiedere di cancellare i tuoi dati in qualsiasi momento."
    ],
    "emergency": "Se hai un’emergenza, chiama il 911 negli Stati Uniti o il numero di emergenza del tuo paese.",
    "checkTerms": "Accetto i Termini di servizio e confermo di avere almeno 18 anni.",
    "checkData": "Accetto che Zallud usi e conservi ciò che dico, comprese informazioni su salute, umore o religione, e le tratti negli Stati Uniti o in altri paesi in cui operano i suoi fornitori, come spiega l'Informativa sulla privacy.",
    "checkImprove": "(Facoltativo) Voglio aiutare a migliorare Zallud: accetto che le mie conversazioni, anonimizzate quando possibile, siano usate per migliorare Zallud in generale. Posso revocare questo permesso in qualsiasi momento e il servizio non dipende da esso.",
    "accept": "Accetta e parla",
    "decline": "Non ora",
    "missing": "Per continuare, seleziona le prime due caselle.",
    "privacy": "Privacy",
    "terms": "Termini",
    "listen": "Ascolta questo avviso",
    "onlySpanish": "",
    "back": "Torna a Zallud",
    "revoke": "Revoca il mio consenso su questo dispositivo",
    "revoked": "Fatto. Zallud ti chiederà di nuovo il consenso. Per cancellare i dati salvati, scrivi a info@salvazion.org.",
    "improveOn": "Hai dato il permesso facoltativo per migliorare Zallud.",
    "improveOff": "Non hai dato il permesso facoltativo per migliorare Zallud.",
    "withdrawImprove": "Revoca il permesso per migliorare Zallud",
    "improveWithdrawn": "Fatto. Hai revocato il permesso facoltativo per migliorare Zallud. Puoi continuare a usare Zallud.",
    "noConsent": "Nessun consenso salvato su questo dispositivo.",
    "given": "Hai dato il consenso su questo dispositivo il",
    "revokeFailed": "Non siamo riusciti a salvare la modifica. Riprova o scrivi a info@salvazion.org.",
    "revokeSignIn": "Per revocare questo permesso, prima entra nel tuo account."
  },
  "pt": {
    "title": "Antes de conversar",
    "points": [
      "O Zallud é uma inteligência artificial. Não é uma pessoa nem um médico.",
      "Sua voz é enviada a um fornecedor nos Estados Unidos para poder responder.",
      "Guardamos por escrito o que conversamos na sua conta, para prestar o serviço e lembrar de você.",
      "Se você compartilhar seu código familiar, essa pessoa poderá ler suas conversas.",
      "Você pode pedir que apaguemos seus dados a qualquer momento."
    ],
    "emergency": "Se você tiver uma emergência, ligue para 911 nos Estados Unidos ou para o número de emergência do seu país.",
    "checkTerms": "Aceito os Termos de Serviço e confirmo que tenho 18 anos ou mais.",
    "checkData": "Aceito que o Zallud use e guarde o que eu conversar, incluindo dados de saúde, humor ou religião, e que sejam tratados nos Estados Unidos ou em outros países onde operam seus provedores, como explica a Política de Privacidade.",
    "checkImprove": "(Opcional) Quero ajudar a melhorar o Zallud: aceito que minhas conversas, anonimizadas quando possível, sejam usadas para melhorar o Zallud em geral. Posso retirar essa permissão quando quiser, e o serviço não depende dela.",
    "accept": "Aceitar e conversar",
    "decline": "Agora não",
    "missing": "Para continuar, marque as duas primeiras caixas.",
    "privacy": "Privacidade",
    "terms": "Termos",
    "listen": "Ouvir este aviso",
    "onlySpanish": "",
    "back": "Voltar ao Zallud",
    "revoke": "Retirar meu consentimento neste aparelho",
    "revoked": "Pronto. O Zallud pedirá seu consentimento de novo. Para apagar o que foi guardado, escreva para info@salvazion.org.",
    "improveOn": "Você deu a permissão opcional para melhorar o Zallud.",
    "improveOff": "Você não deu a permissão opcional para melhorar o Zallud.",
    "withdrawImprove": "Retirar a permissão para melhorar o Zallud",
    "improveWithdrawn": "Pronto. Você retirou a permissão opcional para melhorar o Zallud. Pode continuar usando o Zallud normalmente.",
    "noConsent": "Não há consentimento guardado neste aparelho.",
    "given": "Você deu seu consentimento neste aparelho em",
    "revokeFailed": "Não conseguimos salvar a alteração. Tente de novo ou escreva para info@salvazion.org.",
    "revokeSignIn": "Para retirar essa permissão, primeiro entre na sua conta."
  }
};
