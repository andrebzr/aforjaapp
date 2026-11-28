// Plano de treino do Forja (copiado do CLAUDE.md).

/** Sessões obrigatórias de segunda (0) a sexta (4), em ordem. */
export const SEQUENCIA = ["A", "C1", "B", "C2", "C"];

export const SESSOES = {
  A:    { titulo: "Musculação A", detalhe: "Inferior", tipo: "musculacao", treino: "A" },
  C1:   { titulo: "Corrida intervalada", tipo: "corrida" },
  B:    { titulo: "Musculação B", detalhe: "Superior", tipo: "musculacao", treino: "B" },
  C2:   { titulo: "Corrida intervalada", tipo: "corrida" },
  C:    { titulo: "Musculação C", detalhe: "Corpo inteiro", tipo: "musculacao", treino: "C" },
  OPC:  { titulo: "Corrida ou caminhada leve", detalhe: "Opcional", tipo: "opcional" },
  DESC: { titulo: "Descanso", detalhe: "Alongamento e mobilidade", tipo: "descanso" },
};

export const TREINOS = {
  A: {
    nome: "Inferior",
    exercicios: [
      { nome: "Agachamento", equipamento: "Smith", series: 3, reps: "10", descanso: 90, substituto: "Agachamento goblet com halter" },
      { nome: "Stiff", equipamento: "Halteres", series: 3, reps: "10", descanso: 90, substituto: "Terra romeno com barra W" },
      { nome: "Subida no step", equipamento: "Step + halteres", series: 3, reps: "10 cada perna", descanso: 60, substituto: "Afundo com halteres" },
      { nome: "Cadeira extensora", equipamento: "Extensora", series: 3, reps: "12", descanso: 60, substituto: "Agachamento búlgaro no banco" },
      { nome: "Panturrilha sentado", equipamento: "Banco + halter nos joelhos", series: 3, reps: "15", descanso: 45, substituto: "Panturrilha em pé no step" },
      { nome: "Prancha", equipamento: "Chão", series: 3, reps: "30 s", descanso: 45, substituto: "Prancha lateral" },
    ],
  },
  B: {
    nome: "Superior",
    exercicios: [
      { nome: "Supino reto", equipamento: "Banco + halteres", series: 3, reps: "10", descanso: 90, substituto: "Flexão de braço" },
      { nome: "Remada baixa", equipamento: "Polia", series: 3, reps: "12", descanso: 90, substituto: "Remada unilateral com halter" },
      { nome: "Desenvolvimento sentado", equipamento: "Banco + halteres", series: 3, reps: "10", descanso: 60, substituto: "Elevação lateral" },
      { nome: "Puxada frontal / remada unilateral", equipamento: "Polia ou halter", series: 3, reps: "12", descanso: 60, substituto: "Pullover com halter" },
      { nome: "Rosca direta", equipamento: "Barra W", series: 3, reps: "12", descanso: 60, substituto: "Rosca alternada com halteres" },
      { nome: "Tríceps na polia", equipamento: "Polia", series: 3, reps: "12", descanso: 60, substituto: "Tríceps francês com halter" },
    ],
  },
  C: {
    nome: "Corpo inteiro",
    exercicios: [
      { nome: "Agachamento goblet", equipamento: "Halter", series: 3, reps: "12", descanso: 90, substituto: "Agachamento no Smith" },
      { nome: "Supino inclinado", equipamento: "Banco + halteres", series: 3, reps: "10", descanso: 90, substituto: "Supino reto com halteres" },
      { nome: "Remada unilateral", equipamento: "Banco + halter", series: 3, reps: "10 cada lado", descanso: 60, substituto: "Remada baixa na polia" },
      { nome: "Terra romeno", equipamento: "Barra W", series: 3, reps: "10", descanso: 90, substituto: "Stiff com halteres" },
      { nome: "Panturrilha em pé (descida em 3 s)", equipamento: "Step", series: 3, reps: "12", descanso: 45, substituto: "Panturrilha sentado" },
      { nome: "Abdominal", equipamento: "Polia ou chão", series: 3, reps: "15", descanso: 45, substituto: "Crunch no chão" },
    ],
  },
};

/** Equipamento de cada substituto (para o Modo academia cheia e o aviso "cada halter"). */
export const EQUIPAMENTO_SUBSTITUTO = {
  "Agachamento goblet com halter": "1 halter",
  "Terra romeno com barra W": "Barra W",
  "Afundo com halteres": "Halteres",
  "Agachamento búlgaro no banco": "Banco + halteres",
  "Panturrilha em pé no step": "Step",
  "Prancha lateral": "Chão",
  "Flexão de braço": "Chão",
  "Remada unilateral com halter": "Banco + halter",
  "Elevação lateral": "Halteres",
  "Pullover com halter": "Banco + halter",
  "Rosca alternada com halteres": "Halteres",
  "Tríceps francês com halter": "Halter",
  "Agachamento no Smith": "Smith",
  "Supino reto com halteres": "Banco + halteres",
  "Remada baixa na polia": "Polia",
  "Stiff com halteres": "Halteres",
  "Panturrilha sentado": "Banco + halter nos joelhos",
  "Crunch no chão": "Chão",
};

/** Aparelhos da academia que podem estar ocupados (nome + como reconhecer no texto do equipamento). */
export const APARELHOS = [
  ["Smith", /smith/i],
  ["Polia", /polia/i],
  ["Extensora", /extensora/i],
  ["Banco", /banco/i],
  ["Step", /step/i],
  ["Barra W", /barra w/i],
  ["Halteres", /halter/i],
];

/** Etapas da corrida (minutos). Sempre 5 min caminhando antes e depois. */
export const CORRIDA_ETAPAS = [
  { semanas: "1–2", correr: 1, caminhar: 2, repeticoes: 6 },
  { semanas: "3–4", correr: 2, caminhar: 2, repeticoes: 6 },
  { semanas: "5–6", correr: 3, caminhar: 1.5, repeticoes: 5 },
  { semanas: "7–8", correr: 5, caminhar: 1, repeticoes: 4 },
];
export const CORRIDA_AQUECIMENTO_MIN = 5;

export const AGUA_META_ML = 3000;
export const SONO_META = { min: 7, max: 9, horaDeDormir: "23h" };

/** Desafios da semana: um de corrida fixo + um surpresa sorteado toda segunda. */
export const DESAFIO_CORRIDA = { id: "corridas", texto: "Fazer as 2 corridas da semana", meta: 2 };
export const DESAFIOS_SURPRESA = [
  { id: "agua", texto: "Bater a meta de água em 5 dias", meta: 5 },
  { id: "sono", texto: "Dormir 7 h ou mais em 4 noites", meta: 4 },
  { id: "musculacao", texto: "Completar os 3 treinos de musculação", meta: 3 },
  { id: "dias", texto: "Treinar em 5 dias da semana", meta: 5 },
  { id: "opcional", texto: "Fazer o treino opcional de sábado", meta: 1 },
  { id: "alongar", texto: "Alongar no domingo", meta: 1 },
];
