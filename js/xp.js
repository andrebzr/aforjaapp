// XP e ranks. O XP é sempre CALCULADO a partir do que já está registrado
// (treinos, corridas, descanso, água e sono) — nunca se perde nem duplica.
import { AGUA_META_ML, SONO_META } from "./plano.js";

export const XP = {
  musculacao: 50, // por treino concluído
  porSerie: 5, // + por série feita
  musculacaoSoMarcada: 50, // "Já fiz" sem registrar séries
  corridaCompleta: 80,
  corridaPorBloco: 10, // corrida encerrada antes: 20 + 10 por bloco (até 70)
  corridaSoMarcada: 40,
  opcional: 40,
  descanso: 30, // alongamento / dia de descanso cumprido
  agua: 15, // meta de água do dia
  sono: 15, // sono dentro da meta
};

/** XP mínimo de cada rank: Iniciante, Atleta, Elite, Lenda. */
export const LIMIARES = [0, 1000, 4000, 10000];

export function xpDoTreino(treino) {
  const series = treino.exercicios.reduce((t, e) => t + e.series.length, 0);
  return XP.musculacao + XP.porSerie * series;
}

export function xpDaCorrida(corrida) {
  // Corrida livre: 20 + 2 por minuto (até 100).
  if (corrida.livre) return Math.min(100, 20 + 2 * Math.floor((corrida.duracao ?? 0) / 60));
  if (corrida.completa) return XP.corridaCompleta;
  return Math.min(70, 20 + XP.corridaPorBloco * (corrida.blocos ?? 0));
}

/** Soma todo o XP, separado por origem. */
export function calcularXP(dados) {
  const partes = { treinos: 0, corridas: 0, descanso: 0, agua: 0, sono: 0 };
  const historico = dados.historico ?? [];
  const corridas = dados.corridas ?? [];

  for (const t of historico) partes.treinos += xpDoTreino(t);
  for (const c of corridas) partes.corridas += xpDaCorrida(c);

  // Dias marcados com "Já fiz" sem registro detalhado.
  const diasDescanso = new Set(dados.alongamentos ?? []);
  for (const [dia, id] of Object.entries(dados.feitos ?? {})) {
    if (["A", "B", "C"].includes(id) && !historico.some((t) => t.data === dia && t.treino === id)) {
      partes.treinos += XP.musculacaoSoMarcada;
    } else if (["C1", "C2", "OPC"].includes(id) && !corridas.some((c) => c.data === dia)) {
      partes.corridas += id === "OPC" ? XP.opcional : XP.corridaSoMarcada;
    } else if (id === "DESC") {
      diasDescanso.add(dia);
    }
  }
  partes.descanso += diasDescanso.size * XP.descanso;

  const meta = dados.config?.aguaMetaMl ?? AGUA_META_ML;
  for (const toques of Object.values(dados.agua ?? {})) {
    if (toques.reduce((a, b) => a + b, 0) >= meta) partes.agua += XP.agua;
  }
  for (const horas of Object.values(dados.sono ?? {})) {
    if (horas >= SONO_META.min && horas <= SONO_META.max) partes.sono += XP.sono;
  }

  const total = Object.values(partes).reduce((a, b) => a + b, 0);
  return { total, partes };
}

/** Rank e progresso até o próximo. */
export function nivelDoXP(total) {
  let nivel = 0;
  for (let k = LIMIARES.length - 1; k >= 0; k--) {
    if (total >= LIMIARES[k]) {
      nivel = k;
      break;
    }
  }
  const base = LIMIARES[nivel];
  const proximo = LIMIARES[nivel + 1] ?? null;
  return {
    nivel,
    total,
    base,
    proximo,
    fracao: proximo === null ? 1 : (total - base) / (proximo - base),
    falta: proximo === null ? 0 : proximo - total,
  };
}

export function progressoXP(dados) {
  return nivelDoXP(calcularXP(dados).total);
}
