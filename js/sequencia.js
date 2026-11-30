// Sequência diária: dias seguidos com alguma atividade.
// Conta: treino, corrida, alongamento ou dia marcado com "Já fiz"/"Já alonguei".
// Sábado é livre: sem atividade, a sequência NÃO quebra (mas também não soma).
// Sempre CALCULADA a partir do que está registrado.
import { isoData, deIso, somarDias, diaDaSemana, segundaDaSemana } from "./dados.js";

/** Metas de sequência (as mesmas das conquistas). */
export const METAS_SEQUENCIA = [7, 30, 100];

/** Todos os dias com alguma atividade ("2026-11-28"). */
export function diasAtivos(dados) {
  return new Set([
    ...Object.keys(dados.feitos ?? {}),
    ...(dados.historico ?? []).map((t) => t.data),
    ...(dados.corridas ?? []).map((c) => c.data),
    ...(dados.alongamentos ?? []),
  ]);
}

/** Sábado (dia opcional do plano). */
export function ehDiaLivre(data) {
  return diaDaSemana(data) === 5;
}

/**
 * Situação da sequência:
 * - atual: dias seguidos até hoje (se hoje ainda não teve atividade, conta até ontem)
 * - melhor: a maior sequência de todas
 * - feitoHoje: hoje já conta?
 * - emRisco: tem sequência, hoje ainda não teve atividade e hoje não é sábado
 */
export function calcularSequencia(dados, agora = new Date()) {
  const ativos = diasAtivos(dados);
  const hoje = isoData(agora);
  const feitoHoje = ativos.has(hoje);

  if (!ativos.size) {
    return { atual: 0, melhor: 0, feitoHoje, emRisco: false, hojeLivre: ehDiaLivre(agora) };
  }

  const primeiro = [...ativos].sort()[0];

  // Sequência atual: anda para trás a partir de hoje (ou de ontem).
  let atual = 0;
  for (let d = feitoHoje ? agora : somarDias(agora, -1); isoData(d) >= primeiro; d = somarDias(d, -1)) {
    if (ativos.has(isoData(d))) atual++;
    else if (!ehDiaLivre(d)) break;
  }

  // Melhor sequência: anda do primeiro dia até hoje.
  let melhor = 0;
  let corrente = 0;
  for (let d = deIso(primeiro); isoData(d) <= hoje; d = somarDias(d, 1)) {
    const iso = isoData(d);
    if (ativos.has(iso)) corrente++;
    else if (iso !== hoje && !ehDiaLivre(d)) corrente = 0; // hoje ainda não acabou
    melhor = Math.max(melhor, corrente);
  }

  return {
    atual,
    melhor: Math.max(melhor, atual),
    feitoHoje,
    hojeLivre: ehDiaLivre(agora),
    emRisco: atual > 0 && !feitoHoje && !ehDiaLivre(agora),
  };
}

/** Próxima meta (7, 30, 100…) e quanto falta. */
export function proximaMeta(atual) {
  const meta = METAS_SEQUENCIA.find((m) => m > atual) ?? Math.ceil((atual + 1) / 100) * 100;
  return { meta, falta: meta - atual };
}

/**
 * Os 7 dias desta semana (segunda a domingo), cada um com um estado:
 * feito · livre (sábado sem atividade) · perdido · hoje · futuro · antes (antes de começar a usar o app)
 */
export function semanaDaSequencia(dados, agora = new Date()) {
  const ativos = diasAtivos(dados);
  const hoje = isoData(agora);
  const segunda = segundaDaSemana(agora);
  const letras = ["S", "T", "Q", "Q", "S", "S", "D"];
  const nomes = ["segunda", "terça", "quarta", "quinta", "sexta", "sábado", "domingo"];
  return letras.map((letra, i) => {
    const d = somarDias(segunda, i);
    const iso = isoData(d);
    let estado;
    if (ativos.has(iso)) estado = "feito";
    else if (iso === hoje) estado = "hoje";
    else if (iso > hoje) estado = "futuro";
    else if (iso < (dados.inicio ?? iso)) estado = "antes";
    else if (ehDiaLivre(d)) estado = "livre";
    else estado = "perdido";
    return { letra, nome: nomes[i], estado };
  });
}

/* ============================================================
   HTML
   ============================================================ */

export const ICONE_CHAMA = '<svg viewBox="0 0 24 24"><path d="M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2.4 1.2-3.8 2.4-5 .3 1.6 1 2.5 2 3 0-3 .6-5.6.6-8z"/></svg>';

const TEXTO_ESTADO = {
  feito: "feito", livre: "livre", perdido: "sem atividade", hoje: "hoje", futuro: "ainda vai chegar", antes: "antes de começar",
};

/** As 7 bolinhas da semana. */
export function htmlSemana(semana) {
  return `
    <ol class="seq-semana" aria-label="Atividade nesta semana">
      ${semana.map((d) => `<li class="seq-dia ${d.estado}" aria-label="${d.nome}: ${TEXTO_ESTADO[d.estado]}">${d.letra}</li>`).join("")}
    </ol>`;
}

/** "1 dia" / "12 dias" */
export function textoDias(n) {
  return `${n} ${n === 1 ? "dia" : "dias"}`;
}

/** Frase curta de situação (aba Hoje e Progresso). */
export function fraseSequencia(s) {
  if (s.feitoHoje) return { texto: "Chama acesa hoje", classe: "ok" };
  if (s.hojeLivre) return { texto: "Sábado é livre: não quebra", classe: "" };
  if (s.atual > 0) return { texto: "Treine ou alongue hoje para manter", classe: "aviso" };
  return { texto: "Treine ou alongue hoje para começar", classe: "" };
}
