// Progressão da corrida (etapas) e o "check da panturrilha".
//
// Regra: uma semana (segunda a domingo) CONTA quando teve pelo menos 2 corridas
// e a resposta do check foi "não" em todas. Cada etapa tem 2 semanas.
// Se doeu, a semana não conta e é repetida.
import { isoData, deIso, somarDias, segundaDaSemana } from "./dados.js";
import { CORRIDA_ETAPAS } from "./plano.js";

const SEMANAS_POR_ETAPA = 2;
const CORRIDAS_POR_SEMANA = 2;

function corridasEntre(dados, de, ate) {
  return (dados.corridas || []).filter((c) => {
    const d = deIso(c.data);
    return d >= de && d < ate;
  });
}

/** Etapa atual, semana dentro da etapa e situação da semana atual. */
export function estadoCorrida(dados, hoje = new Date()) {
  const primeira = segundaDaSemana(deIso(dados.inicio));
  const atual = segundaDaSemana(hoje);

  let passadas = 0;
  for (let s = primeira; s < atual; s = somarDias(s, 7)) {
    const daSemana = corridasEntre(dados, s, somarDias(s, 7));
    if (daSemana.length >= CORRIDAS_POR_SEMANA && daSemana.every((c) => c.panturrilha === "nao")) passadas++;
  }

  const totalSemanas = CORRIDA_ETAPAS.length * SEMANAS_POR_ETAPA;
  const completo = passadas >= totalSemanas;
  const etapa = Math.min(CORRIDA_ETAPAS.length, 1 + Math.floor(passadas / SEMANAS_POR_ETAPA));
  const semanaNaEtapa = completo ? SEMANAS_POR_ETAPA : (passadas % SEMANAS_POR_ETAPA) + 1;

  const estaSemana = corridasEntre(dados, atual, somarDias(atual, 7));
  return {
    etapa,
    semanaNaEtapa,
    completo,
    corridasNaSemana: estaSemana.length,
    doeuNaSemana: estaSemana.some((c) => c.panturrilha === "sim"),
  };
}

/** Corrida de um dia anterior que ainda não teve o check respondido (a mais antiga). */
export function checkPendente(dados, hoje = new Date()) {
  const iso = isoData(hoje);
  return (dados.corridas || []).find((c) => c.panturrilha == null && c.data < iso) ?? null;
}

let alertaVisivel = false;

const SINAIS = [
  "Dor aguda ou em pontada (não só músculo cansado)",
  "Dor ao apertar um ponto do osso ou do músculo",
  "Inchaço",
  "Dor em repouso ou que piora a cada corrida",
];

/** Cartão com os sinais de alerta. */
export function htmlSinaisAlerta(titulo = "Sinais de alerta") {
  return `
    <section class="vidro cartao cartao-alerta">
      <h2>${titulo}</h2>
      <p>Procure um <strong>fisioterapeuta</strong> se tiver:</p>
      <ul class="lista-alerta">${SINAIS.map((s) => `<li>${s}</li>`).join("")}</ul>
      <p class="nota">Dor leve de músculo cansado que some em 1–2 dias é normal. Na dúvida, descanse.</p>
    </section>`;
}

/** Cartão do check (pergunta) ou, logo depois de responder "sim", os sinais de alerta. */
export function htmlCheckPanturrilha(dados, hoje = new Date()) {
  if (alertaVisivel) {
    return `
      ${htmlSinaisAlerta("Anotado: a panturrilha doeu")}
      <section class="vidro cartao">
        <p>Esta semana <strong>não conta</strong> para avançar de etapa — você repete a semana. Se ainda estiver doendo, troque a próxima corrida por descanso.</p>
        <button class="botao botao-sec" data-acao="panturrilha-ok">Entendi</button>
      </section>`;
  }
  const pendente = checkPendente(dados, hoje);
  if (!pendente) return "";
  const dia = new Intl.DateTimeFormat("pt-BR", { weekday: "long" }).format(deIso(pendente.data));
  return `
    <section class="vidro cartao cartao-check">
      <p class="rotulo">Check da panturrilha · corrida de ${dia}</p>
      <h2>A panturrilha doeu hoje?</h2>
      <div class="acoes">
        <button class="botao botao-sec" data-acao="panturrilha-sim" data-data="${pendente.data}">Sim, doeu</button>
        <button class="botao" data-acao="panturrilha-nao" data-data="${pendente.data}">Não</button>
      </div>
    </section>`;
}

/** Trata os botões do check. Devolve true se a ação era do check. */
export function acaoPanturrilha(dados, acao, botao) {
  if (acao === "panturrilha-ok") {
    alertaVisivel = false;
    return true;
  }
  if (acao !== "panturrilha-sim" && acao !== "panturrilha-nao") return false;
  const corrida = (dados.corridas || []).find((c) => c.data === botao.dataset.data && c.panturrilha == null);
  if (corrida) corrida.panturrilha = acao === "panturrilha-sim" ? "sim" : "nao";
  alertaVisivel = acao === "panturrilha-sim";
  return true;
}
