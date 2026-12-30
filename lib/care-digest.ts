export const TOPICS = [
  "family",
  "health",
  "mood",
  "home",
  "memory",
  "faith",
  "activity",
  "food",
] as const;

export const FLAGS = [
  "pain",
  "fall",
  "loneliness",
  "emergency",
  "confusion",
  "appetite",
  "sleep",
  "medicine",
] as const;

export type CareTopic = (typeof TOPICS)[number];
export type CareFlag = (typeof FLAGS)[number];
export type DigestLine = { role: "user" | "assistant"; text: string };

export type CallDigest = {
  summary: string;
  topics: CareTopic[];
  flags: CareFlag[];
  facts: string[];
};

const TOPIC_WORDS: Record<CareTopic, string[]> = {
  family: [
    "hijo",
    "hija",
    "nieto",
    "nieta",
    "familia",
    "esposo",
    "esposa",
    "marido",
    "mujer",
    "hermano",
    "hermana",
    "mama",
    "mamá",
    "papa",
    "papá",
    "son",
    "daughter",
    "family",
    "grandson",
    "granddaughter",
    "fils",
    "fille",
    "famille",
    "figlio",
    "figlia",
    "famiglia",
    "filho",
    "filha",
    "familia",
    "neto",
    "neta",
  ],
  health: [
    "dolor",
    "duele",
    "medico",
    "médico",
    "doctor",
    "hospital",
    "pastilla",
    "remedio",
    "presion",
    "presión",
    "mareo",
    "cansad",
    "enferm",
    "salud",
    "pain",
    "hurt",
    "sick",
    "health",
    "douleur",
    "malade",
    "santé",
    "dolore",
    "salute",
    "dor",
    "doente",
    "saúde",
    "saude",
  ],
  mood: [
    "triste",
    "solo",
    "sola",
    "miedo",
    "feliz",
    "contento",
    "contenta",
    "llor",
    "alegre",
    "enoj",
    "preocup",
    "lonely",
    "sad",
    "happy",
    "afraid",
    "seul",
    "seule",
    "triste",
    "paura",
    "felice",
    "sozinho",
    "sozinha",
    "medo",
  ],
  home: [
    "casa",
    "pieza",
    "cocina",
    "dormir",
    "cama",
    "baño",
    "bano",
    "vecino",
    "home",
    "house",
    "kitchen",
    "maison",
    "cuisine",
    "casa",
    "cucina",
    "casa",
    "cozinha",
  ],
  memory: [
    "recuerdo",
    "acord",
    "antes",
    "cuando era",
    "juventud",
    "años atras",
    "años atrás",
    "remember",
    "memory",
    "souvenir",
    "ricordo",
    "lembr",
    "recorda",
  ],
  faith: [
    "dios",
    "iglesia",
    "misa",
    "rezar",
    "oracion",
    "oración",
    "jesus",
    "jesús",
    "god",
    "church",
    "pray",
    "dieu",
    "église",
    "eglise",
    "dio",
    "chiesa",
    "deus",
    "igreja",
    "rezar",
  ],
  activity: [
    "camin",
    "paseo",
    "tele",
    "musica",
    "música",
    "radio",
    "jardin",
    "jardín",
    "leer",
    "walk",
    "music",
    "garden",
    "promenade",
    "musique",
    "passeggi",
    "musica",
    "passeio",
    "música",
  ],
  food: [
    "comida",
    "almuerzo",
    "desayuno",
    "once",
    "cena",
    "hambre",
    "comi",
    "comí",
    "café",
    "cafe",
    "food",
    "lunch",
    "dinner",
    "hungry",
    "repas",
    "faim",
    "pranzo",
    "fame",
    "comida",
    "almoço",
    "almoco",
    "fome",
  ],
};

const FLAG_WORDS: Record<CareFlag, string[]> = {
  pain: ["dolor", "me duele", "duele", "pain", "hurt", "douleur", "dolore", "dor"],
  fall: ["me cai", "me caí", "caida", "caída", "tropec", "fell", "fall", "chute", "caduta", "queda", "caí"],
  loneliness: [
    "estoy solo",
    "estoy sola",
    "me siento solo",
    "me siento sola",
    "nadie viene",
    "soledad",
    "lonely",
    "alone",
    "je suis seul",
    "je suis seule",
    "sono solo",
    "sono sola",
    "estou sozinho",
    "estou sozinha",
  ],
  emergency: [
    "emergencia",
    "ambulancia",
    "911",
    "no puedo respirar",
    "ayuda urgente",
    "emergency",
    "ambulance",
    "urgence",
    "emergenza",
    "emergência",
    "emergencia",
  ],
  confusion: [
    "no me acuerdo",
    "se me olvido",
    "se me olvidó",
    "estoy perdido",
    "estoy perdida",
    "no se donde",
    "no sé dónde",
    "confused",
    "forgot",
    "oublié",
    "dimentic",
    "esqueci",
    "perdido",
  ],
  appetite: [
    "no comi",
    "no comí",
    "sin hambre",
    "no he comido",
    "no quiero comer",
    "not hungry",
    "didn't eat",
    "pas faim",
    "non ho mangiato",
    "não comi",
    "nao comi",
    "sem fome",
  ],
  sleep: [
    "no dormi",
    "no dormí",
    "no pude dormir",
    "insomnio",
    "no puedo dormir",
    "couldn't sleep",
    "insomnia",
    "pas dormi",
    "non ho dormito",
    "não dormi",
    "nao dormi",
  ],
  medicine: [
    "pastilla",
    "remedio",
    "medicamento",
    "medicina",
    "pill",
    "medicine",
    "médicament",
    "medicament",
    "farmaco",
    "remédio",
    "remedio",
  ],
};

const FACT_HINT =
  /\b(me llamo|vivo en|tengo \d|mi (hijo|hija|nieto|nieta|esposo|esposa)|cumplo|años|my name|i live|j'habite|mi chiamo|moro em|meu nome)\b/i;

function fold(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "");
}

function hits(blob: string, words: string[]): boolean {
  return words.some((word) => blob.includes(fold(word)));
}

export function digestCall(lines: DigestLine[]): CallDigest {
  const spoken = lines.map((line) => line.text.trim()).filter(Boolean);
  const blob = fold(spoken.join(" "));
  const user = lines
    .filter((line) => line.role === "user")
    .map((line) => line.text.trim())
    .filter(Boolean);
  const topics = TOPICS.filter((topic) => hits(blob, TOPIC_WORDS[topic]));
  const flags = FLAGS.filter((flag) => hits(blob, FLAG_WORDS[flag]));
  const facts = user.filter((line) => FACT_HINT.test(line)).slice(0, 4);
  const summarySource = user.length ? user : spoken;
  const summary = summarySource.slice(0, 3).join(" ").replace(/\s+/g, " ").slice(0, 280);
  return { summary, topics, flags, facts };
}

export function isTopic(value: string): value is CareTopic {
  return (TOPICS as readonly string[]).includes(value);
}

export function isFlag(value: string): value is CareFlag {
  return (FLAGS as readonly string[]).includes(value);
}
