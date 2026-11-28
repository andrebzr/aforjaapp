// Conquistas: calculadas a partir do que está registrado.
// Uma vez desbloqueada, a conquista fica guardada com a data (dados.conquistas).
import { ler, salvar, isoData, deIso, somarDias } from "./dados.js";
import { CORRIDA_ETAPAS, AGUA_META_ML, SONO_META } from "./plano.js";

/* ============================================================
   Ajudantes
   ============================================================ */

/** Maior sequência de dias seguidos num conjunto de datas "2026-11-28". */
export function melhorSequencia(datas) {
  const dias = [...new Set(datas)].sort();
  let melhor = 0;
  let atual = 0;
  let anterior = null;
  for (const d of dias) {
    atual = anterior && isoData(somarDias(deIso(anterior), 1)) === d ? atual + 1 : 1;
    melhor = Math.max(melhor, atual);
    anterior = d;
  }
  return melhor;
}

/** Dias com alguma atividade (treino, corrida, alongamento ou dia marcado como feito). */
export function diasAtivos(dados) {
  return [
    ...Object.keys(dados.feitos ?? {}),
    ...(dados.historico ?? []).map((t) => t.data),
    ...(dados.corridas ?? []).map((c) => c.data),
    ...(dados.alongamentos ?? []),
  ];
}

/** Minutos correndo sem parar numa corrida. */
function minutosSemParar(c) {
  if (c.livre) return (c.duracao ?? 0) / 60;
  const etapa = CORRIDA_ETAPAS[(c.etapa ?? 1) - 1];
  return (c.blocos ?? 0) >= 1 && etapa ? etapa.correr : 0;
}

/** Recordes: cada vez que a maior carga de um exercício foi superada. */
export function contarRecordes(dados) {
  const maior = {};
  let recordes = 0;
  const ordem = [...(dados.historico ?? [])].sort((a, b) => (a.data < b.data ? -1 : a.data > b.data ? 1 : (a.inicio ?? 0) - (b.inicio ?? 0)));
  for (const t of ordem) {
    for (const e of t.exercicios) {
      const carga = Math.max(0, ...e.series.map((s) => s.carga ?? 0));
      if (!carga) continue;
      if (maior[e.nome] !== undefined && carga > maior[e.nome]) recordes++;
      maior[e.nome] = Math.max(maior[e.nome] ?? 0, carga);
    }
  }
  return recordes;
}

/** Melhor proporção "carga atual / primeira carga" entre os exercícios. */
function melhorProporcao(dados) {
  const primeira = {};
  let melhor = 1;
  const ordem = [...(dados.historico ?? [])].sort((a, b) => (a.data < b.data ? -1 : 1));
  for (const t of ordem) {
    for (const e of t.exercicios) {
      const carga = Math.max(0, ...e.series.map((s) => s.carga ?? 0));
      if (!carga) continue;
      if (primeira[e.nome] === undefined) primeira[e.nome] = carga;
      else melhor = Math.max(melhor, carga / primeira[e.nome]);
    }
  }
  return melhor;
}

function totalTreinos(dados) {
  const historico = dados.historico ?? [];
  const corridas = dados.corridas ?? [];
  let n = historico.length + corridas.length;
  for (const [dia, id] of Object.entries(dados.feitos ?? {})) {
    if (["A", "B", "C"].includes(id) && !historico.some((t) => t.data === dia && t.treino === id)) n++;
    if (["C1", "C2", "OPC"].includes(id) && !corridas.some((c) => c.data === dia)) n++;
  }
  return n;
}

/* ============================================================
   Lista de conquistas
   ============================================================ */

const um = (v) => v.toLocaleString("pt-BR", { maximumFractionDigits: 1 });

export const CATEGORIAS = [
  { id: "corrida", nome: "Corrida", cor: "#3DD6FF" },
  { id: "forca", nome: "Força", cor: "#C6FF3D" },
  { id: "constancia", nome: "Constância", cor: "#FFC93D" },
  { id: "rotina", nome: "Rotina", cor: "#A66BFF" },
];

/**
 * Cada conquista: progresso(dados) devolve { atual, meta, texto }.
 * Desbloqueia quando atual >= meta.
 */
export const CONQUISTAS = [
  {
    id: "corrida-5min", categoria: "corrida", nome: "5 minutos sem parar",
    descricao: "Correr 5 min seguidos (bloco da etapa 4 ou corrida livre).",
    progresso: (d) => {
      const max = Math.max(0, ...(d.corridas ?? []).map(minutosSemParar));
      return { atual: Math.min(5, max), meta: 5, texto: `${um(Math.min(5, max))} de 5 min` };
    },
  },
  {
    id: "corrida-20min", categoria: "corrida", nome: "20 minutos contínuos",
    descricao: "Correr 20 min sem parar na corrida livre.",
    progresso: (d) => {
      const max = Math.max(0, ...(d.corridas ?? []).filter((c) => c.livre).map(minutosSemParar));
      return { atual: Math.min(20, max), meta: 20, texto: `${um(Math.min(20, max))} de 20 min` };
    },
  },
  {
    id: "corrida-5km", categoria: "corrida", nome: "Primeiros 5 km",
    descricao: "Somar 5 km nas corridas medidas pelo GPS.",
    progresso: (d) => {
      const km = (d.corridas ?? []).reduce((t, c) => t + (c.distancia ?? 0), 0) / 1000;
      return { atual: Math.min(5, km), meta: 5, texto: `${um(Math.min(5, km))} de 5 km` };
    },
  },
  {
    id: "forca-dobro", categoria: "forca", nome: "Carga em dobro",
    descricao: "Dobrar a carga inicial em algum exercício.",
    progresso: (d) => {
      const p = melhorProporcao(d);
      return { atual: Math.min(2, p), meta: 2, texto: `${um(Math.min(2, p))}x de 2x` };
    },
  },
  {
    id: "forca-10-recordes", categoria: "forca", nome: "10 recordes",
    descricao: "Superar sua maior carga 10 vezes.",
    progresso: (d) => {
      const n = contarRecordes(d);
      return { atual: Math.min(10, n), meta: 10, texto: `${Math.min(10, n)} de 10` };
    },
  },
  ...[7, 30, 100].map((dias) => ({
    id: `sequencia-${dias}`, categoria: "constancia", nome: `${dias} dias seguidos`,
    descricao: `Fazer alguma atividade ${dias} dias seguidos (alongar no descanso conta).`,
    progresso: (d) => {
      const s = melhorSequencia(diasAtivos(d));
      return { atual: Math.min(dias, s), meta: dias, texto: `${Math.min(dias, s)} de ${dias} dias` };
    },
  })),
  {
    id: "treinos-50", categoria: "constancia", nome: "50 treinos",
    descricao: "Completar 50 treinos (musculação + corrida).",
    progresso: (d) => {
      const n = totalTreinos(d);
      return { atual: Math.min(50, n), meta: 50, texto: `${Math.min(50, n)} de 50` };
    },
  },
  {
    id: "agua-7", categoria: "rotina", nome: "7 dias de água",
    descricao: "Bater a meta de água 7 dias seguidos.",
    progresso: (d) => {
      const meta = d.config?.aguaMetaMl ?? AGUA_META_ML;
      const dias = Object.entries(d.agua ?? {}).filter(([, t]) => t.reduce((a, b) => a + b, 0) >= meta).map(([dia]) => dia);
      const s = melhorSequencia(dias);
      return { atual: Math.min(7, s), meta: 7, texto: `${Math.min(7, s)} de 7 dias` };
    },
  },
  {
    id: "sono-7", categoria: "rotina", nome: "7 noites bem dormidas",
    descricao: "Dormir 7 h ou mais 7 noites seguidas.",
    progresso: (d) => {
      const dias = Object.entries(d.sono ?? {}).filter(([, h]) => h >= SONO_META.min).map(([dia]) => dia);
      const s = melhorSequencia(dias);
      return { atual: Math.min(7, s), meta: 7, texto: `${Math.min(7, s)} de 7 noites` };
    },
  },
];

/** Situação de todas as conquistas. */
export function situacaoConquistas(dados) {
  const guardadas = dados.conquistas ?? {};
  return CONQUISTAS.map((c) => {
    const p = c.progresso(dados);
    const data = guardadas[c.id] ?? null;
    return { ...c, ...p, desbloqueada: Boolean(data) || p.atual >= p.meta, data };
  });
}

/**
 * Guarda (com a data de hoje) as conquistas recém-desbloqueadas.
 * Devolve a lista das novas, para mostrar o aviso.
 */
export function registrarNovasConquistas() {
  const dados = ler();
  dados.conquistas ||= {};
  const novas = [];
  for (const c of CONQUISTAS) {
    if (dados.conquistas[c.id]) continue;
    const p = c.progresso(dados);
    if (p.atual >= p.meta) {
      dados.conquistas[c.id] = isoData();
      novas.push(c);
    }
  }
  if (novas.length) salvar();
  return novas;
}
