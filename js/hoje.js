// Aba "Hoje": treino do dia, água, sono e desafios da semana.
import { ler, salvar, isoData, deIso, somarDias, diaDaSemana, segundaDaSemana } from "./dados.js";
import {
  SEQUENCIA, SESSOES, TREINOS, CORRIDA_ETAPAS, CORRIDA_AQUECIMENTO_MIN,
  AGUA_META_ML, SONO_META, DESAFIO_CORRIDA, DESAFIOS_SURPRESA,
} from "./plano.js";
import { estadoCorrida, htmlCheckPanturrilha, acaoPanturrilha } from "./panturrilha.js";
import { vibrar } from "./timer.js";
import { progressoXP } from "./xp.js";
import { htmlBarraXP } from "./progresso.js";
import { RANKS } from "./avatar.js";
import {
  calcularSequencia, semanaDaSequencia, htmlSemana, textoDias, fraseSequencia, ICONE_CHAMA,
} from "./sequencia.js";

/** Rank + barra de XP pequena no topo (toque leva para a aba Progresso). */
function htmlRankHoje(dados) {
  const p = progressoXP(dados);
  const rank = RANKS[p.nivel];
  return `
    <a class="rank-hoje vidro" href="#progresso" style="--cor-rank:${rank.cor}">
      <span class="rank-hoje-nome">${rank.nome}</span>
      ${htmlBarraXP(p, { compacta: true })}
    </a>`;
}

/** Chama da sequência + bolinhas da semana (toque leva para a aba Progresso). */
function htmlSequenciaHoje(dados, agora) {
  const s = calcularSequencia(dados, agora);
  const frase = fraseSequencia(s);
  // A chama acende com animação só na primeira vez do dia.
  const hoje = isoData(agora);
  const acendeu = s.feitoHoje && dados.sequenciaVista !== hoje;
  if (acendeu) {
    dados.sequenciaVista = hoje;
    salvar();
  }
  const titulo = s.atual ? `${textoDias(s.atual)} seguido${s.atual === 1 ? "" : "s"}` : "Acenda a chama";
  return `
    <a class="seq-hoje vidro${s.feitoHoje ? " acesa" : ""}${acendeu ? " acendeu" : ""}" href="#progresso"
       aria-label="Sequência: ${titulo}. ${frase.texto}.">
      <span class="seq-chama">${ICONE_CHAMA}</span>
      <span class="seq-textos">
        <strong>${titulo}</strong>
        <small class="${frase.classe}">${frase.texto}</small>
      </span>
      ${htmlSemana(semanaDaSequencia(dados, agora))}
    </a>`;
}

/* ============================================================
   Regras (sem HTML) — fáceis de testar
   ============================================================ */

/** Saudação conforme a hora (0 a 23). */
export function saudacao(hora) {
  if (hora >= 5 && hora < 12) return "Bom dia";
  if (hora >= 12 && hora < 18) return "Boa tarde";
  return "Boa noite, hora de forjar";
}

/**
 * Qual sessão cabe no dia.
 * - Domingo: sempre descanso.
 * - Segunda a sábado: a próxima sessão da semana que ainda não foi feita
 *   (se faltou ontem, ela é empurrada para hoje).
 * - Se não sobrar nenhuma: treino opcional (normalmente no sábado).
 * Na semana em que o app começou a ser usado, os dias anteriores não contam.
 */
export function sessaoDoDia(dados, data) {
  const iso = isoData(data);
  if (dados.feitos[iso]) return { id: dados.feitos[iso], feito: true, atraso: 0 };

  const dia = diaDaSemana(data);
  if (dia === 6) return { id: "DESC", feito: false, atraso: 0 };

  const segunda = segundaDaSemana(data);
  const inicio = deIso(dados.inicio);
  // Na primeira semana, pula as sessões de dias que já tinham passado.
  const pularAte = inicio > segunda ? Math.min(diaDaSemana(inicio), 6) : 0;

  const feitosNaSemana = new Set();
  for (let i = 0; i < dia; i++) {
    const id = dados.feitos[isoData(somarDias(segunda, i))];
    if (id) feitosNaSemana.add(id);
  }

  const indice = SEQUENCIA.findIndex((id, i) => i >= pularAte && !feitosNaSemana.has(id));
  if (indice === -1) return { id: "OPC", feito: false, atraso: 0 };
  return { id: SEQUENCIA[indice], feito: false, atraso: Math.max(0, dia - indice) };
}

/**
 * Semana do programa (1, 2, 3…). Se o app começou num sábado ou domingo,
 * a semana 1 só começa na segunda seguinte.
 */
export function semanaDoPrograma(dados, data) {
  const inicio = deIso(dados.inicio);
  let base = segundaDaSemana(inicio);
  if (diaDaSemana(inicio) >= 5) base = somarDias(base, 7);
  const dias = Math.round((segundaDaSemana(data) - base) / 86400000);
  return Math.max(1, Math.floor(dias / 7) + 1);
}

/** Meta de água do dia em ml (ajustável no Perfil). */
export function metaAgua(dados) {
  return dados.config?.aguaMetaMl ?? AGUA_META_ML;
}

export function totalAguaDoDia(dados, iso) {
  return totalAgua(dados, iso);
}

/** Números da semana usados nos desafios. */
function resumoDaSemana(dados, data) {
  const segunda = segundaDaSemana(data);
  const resumo = { sessoes: [], diasAgua: 0, noitesSono: 0 };
  for (let i = 0; i < 7; i++) {
    const iso = isoData(somarDias(segunda, i));
    if (dados.feitos[iso]) resumo.sessoes.push(dados.feitos[iso]);
    if (totalAgua(dados, iso) >= metaAgua(dados)) resumo.diasAgua++;
    if ((dados.sono[iso] ?? 0) >= SONO_META.min) resumo.noitesSono++;
  }
  return resumo;
}

const CONTADORES = {
  corridas: (r) => r.sessoes.filter((id) => id === "C1" || id === "C2").length,
  agua: (r) => r.diasAgua,
  sono: (r) => r.noitesSono,
  musculacao: (r) => r.sessoes.filter((id) => ["A", "B", "C"].includes(id)).length,
  dias: (r) => r.sessoes.filter((id) => id !== "DESC").length,
  opcional: (r) => r.sessoes.filter((id) => id === "OPC").length,
  alongar: (r) => r.sessoes.filter((id) => id === "DESC").length,
};

/** Sorteia o desafio surpresa da semana (sempre o mesmo durante a semana toda). */
export function desafioSurpresa(data) {
  const chave = isoData(segundaDaSemana(data));
  let soma = 0;
  for (const letra of chave) soma = (soma * 31 + letra.charCodeAt(0)) % 100003;
  return DESAFIOS_SURPRESA[soma % DESAFIOS_SURPRESA.length];
}

function totalAgua(dados, iso) {
  return (dados.agua[iso] || []).reduce((a, b) => a + b, 0);
}

/* ============================================================
   Desenho dos cartões
   ============================================================ */

const icones = {
  haltere: '<svg viewBox="0 0 24 24"><path d="M6.5 7v10M17.5 7v10M3.5 9.5v5M20.5 9.5v5M6.5 12h11"/></svg>',
  corrida: '<svg viewBox="0 0 24 24"><circle cx="14.5" cy="4.5" r="2"/><path d="M8 21l3-6 3 2 1 4M11 15l1.5-5.5L9 10.5 6.5 13M12.5 9.5l3 3 3.5-1"/></svg>',
  coracao: '<svg viewBox="0 0 24 24"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>',
  gota: '<svg viewBox="0 0 24 24"><path d="M12 3s6 6.4 6 11a6 6 0 0 1-12 0c0-4.6 6-11 6-11z"/></svg>',
  lua: '<svg viewBox="0 0 24 24"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/></svg>',
  trofeu: '<svg viewBox="0 0 24 24"><path d="M8 4h8v5a4 4 0 0 1-8 0V4zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 21h8M9 17h6"/></svg>',
  check: '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
};

const numero = (valor, casas = 2) =>
  valor.toLocaleString("pt-BR", { maximumFractionDigits: casas });

function saudacaoHTML(hora) {
  const [inicio, resto] = saudacao(hora).split(", ");
  return resto ? `${inicio},<br><span class="destaque">${resto}</span>` : inicio;
}

function dataPorExtenso(data) {
  return new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "numeric", month: "long" }).format(data);
}

function barraProgresso(fracao, cor = "") {
  const pct = Math.round(Math.min(1, Math.max(0, fracao)) * 100);
  return `<div class="progresso ${cor}" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><span style="width:${pct}%"></span></div>`;
}

function textoCorrida(dados, agora) {
  const n = estadoCorrida(dados, agora).etapa;
  const etapa = CORRIDA_ETAPAS[n - 1];
  const total = CORRIDA_AQUECIMENTO_MIN * 2 + etapa.repeticoes * (etapa.correr + etapa.caminhar);
  return `Etapa ${n}: ${etapa.repeticoes}x (${numero(etapa.correr)} min correndo + ${numero(etapa.caminhar)} min caminhando) · ~${numero(total, 0)} min com aquecimento`;
}

function textoMusculacao(letra) {
  const nomes = TREINOS[letra].exercicios.map((e) => e.nome);
  return `${nomes.slice(0, 3).join(", ")} e mais ${nomes.length - 3}`;
}

function cartaoTreino(dados, agora) {
  const sessao = sessaoDoDia(dados, agora);
  const info = SESSOES[sessao.id];
  const semana = semanaDoPrograma(dados, agora);

  const icone = { musculacao: "haltere", corrida: "corrida", opcional: "corrida", descanso: "coracao" }[info.tipo];
  const corIcone = info.tipo === "descanso" ? "roxo" : info.tipo === "musculacao" ? "" : "azul";

  let texto;
  if (info.tipo === "musculacao") texto = textoMusculacao(info.treino);
  else if (info.tipo === "corrida") texto = textoCorrida(dados, agora);
  else if (info.tipo === "opcional") texto = "Se o corpo pedir: 20–30 min de corrida leve ou caminhada. Se não, descanse.";
  else texto = "Dia de recuperar. A rotina guiada de alongamento e panturrilha leva menos de 10 minutos.";

  const selos = [];
  if (sessao.feito) selos.push(`<span class="selo selo-ok">${icones.check}Feito</span>`);
  else if (sessao.atraso > 0) selos.push(`<span class="selo selo-aviso">Empurrado</span>`);

  let acoes;
  if (sessao.feito) {
    const amanha = SESSOES[sessaoDoDia(dados, somarDias(agora, 1)).id];
    acoes = `
      <p class="nota">Mandou bem! Amanhã: <strong>${amanha.titulo}</strong>.</p>
      <button class="botao-link" data-acao="desfazer-feito">Desfazer</button>`;
  } else if (info.tipo === "musculacao" || info.tipo === "corrida") {
    const destino = info.tipo === "musculacao" ? "#treino" : "#corrida";
    const emAndamento = info.tipo === "musculacao" ? dados.sessaoAtiva : dados.corridaAtiva;
    const rotulo = emAndamento ? "Continuar" : "Começar";
    acoes = `
      <div class="acoes">
        <a class="botao" href="${destino}">${rotulo}</a>
        <button class="botao botao-sec" data-acao="marcar-feito">Já fiz</button>
      </div>`;
  } else if (info.tipo === "descanso") {
    const rotulo = dados.alongamentoAtivo ? "Continuar" : "Começar alongamento";
    acoes = `
      <div class="acoes">
        <a class="botao" href="#alongar">${rotulo}</a>
        <button class="botao botao-sec" data-acao="marcar-feito">Já alonguei</button>
      </div>`;
  } else {
    acoes = `<div class="acoes"><button class="botao botao-sec" data-acao="marcar-feito">Fiz o opcional</button></div>`;
  }

  return `
    <section class="vidro cartao cartao-destaque">
      <div class="cartao-topo">
        <span class="cartao-icone ${corIcone}">${icones[icone]}</span>
        <div class="cartao-titulos">
          <p class="rotulo">Treino de hoje · Semana ${semana}</p>
          <h2>${info.titulo}${info.detalhe ? ` <span class="h2-detalhe">· ${info.detalhe}</span>` : ""}</h2>
        </div>
        ${selos.join("")}
      </div>
      <p>${texto}</p>
      ${acoes}
    </section>`;
}

function cartaoAgua(dados, iso) {
  const lista = dados.agua[iso] || [];
  const total = totalAgua(dados, iso);
  const ultima = lista[lista.length - 1];
  const meta = metaAgua(dados);
  const bateu = total >= meta;

  return `
    <section class="vidro cartao">
      <div class="cartao-topo">
        <span class="cartao-icone azul">${icones.gota}</span>
        <h2>Água</h2>
        <p class="valor"><strong>${numero(total / 1000)} L</strong> de ${numero(meta / 1000)} L</p>
      </div>
      ${barraProgresso(total / meta, "azul")}
      ${bateu ? `<p class="nota nota-ok">Meta do dia batida!</p>` : ""}
      <div class="acoes">
        <button class="botao botao-agua" data-acao="agua" data-ml="250">+250 ml</button>
        <button class="botao botao-agua" data-acao="agua" data-ml="500">+500 ml</button>
      </div>
      ${ultima ? `<button class="botao-link" data-acao="agua-desfazer">Desfazer último (+${ultima} ml)</button>` : ""}
    </section>`;
}

let editandoSono = false;
let rascunhoSono = null;

function cartaoSono(dados, iso) {
  const horas = dados.sono[iso];
  const registrado = horas !== undefined && !editandoSono;

  let corpo;
  if (registrado) {
    let status = "Dentro da meta";
    let classe = "nota-ok";
    if (horas < SONO_META.min) { status = "Abaixo da meta — tente deitar mais cedo hoje"; classe = "nota-aviso"; }
    else if (horas > SONO_META.max) { status = "Acima de 9 h"; classe = "nota-aviso"; }
    corpo = `
      <p class="nota ${classe}">${status}</p>
      <button class="botao-link" data-acao="sono-editar">Editar</button>`;
  } else {
    if (rascunhoSono === null) rascunhoSono = horas ?? 7.5;
    corpo = `
      <p>Quantas horas você dormiu esta noite?</p>
      <div class="seletor">
        <button class="botao botao-sec botao-redondo" data-acao="sono-menos" aria-label="Menos meia hora">−</button>
        <output class="seletor-valor">${numero(rascunhoSono, 1)} h</output>
        <button class="botao botao-sec botao-redondo" data-acao="sono-mais" aria-label="Mais meia hora">+</button>
      </div>
      <div class="acoes"><button class="botao" data-acao="sono-salvar">Salvar</button></div>`;
  }

  return `
    <section class="vidro cartao">
      <div class="cartao-topo">
        <span class="cartao-icone roxo">${icones.lua}</span>
        <h2>Sono</h2>
        <p class="valor">${registrado ? `<strong>${numero(horas, 1)} h</strong> · ` : ""}meta ${SONO_META.min}–${SONO_META.max} h</p>
      </div>
      ${corpo}
      <p class="nota">Hora de dormir: ${SONO_META.horaDeDormir}.</p>
    </section>`;
}

function linhaDesafio(rotulo, desafio, feito) {
  const atual = Math.min(feito, desafio.meta);
  const completo = atual >= desafio.meta;
  return `
    <div class="desafio">
      <div class="desafio-topo">
        <span class="desafio-rotulo">${rotulo}</span>
        <span class="desafio-conta${completo ? " completo" : ""}">${completo ? "Concluído" : `${atual}/${desafio.meta}`}</span>
      </div>
      <p>${desafio.texto}</p>
      ${barraProgresso(atual / desafio.meta, "dourado")}
    </div>`;
}

function cartaoDesafios(dados, agora) {
  const resumo = resumoDaSemana(dados, agora);
  const surpresa = desafioSurpresa(agora);
  return `
    <section class="vidro cartao">
      <div class="cartao-topo">
        <span class="cartao-icone dourado">${icones.trofeu}</span>
        <h2>Desafios da semana</h2>
      </div>
      ${linhaDesafio("Corrida", DESAFIO_CORRIDA, CONTADORES.corridas(resumo))}
      ${linhaDesafio("Surpresa", surpresa, CONTADORES[surpresa.id](resumo))}
      <p class="nota">Novos desafios toda segunda.</p>
    </section>`;
}

/* ============================================================
   Tela e ações
   ============================================================ */

export function htmlHoje() {
  const dados = ler();
  const agora = new Date();
  const iso = isoData(agora);
  return `
    <header>
      <div class="marca"><img src="icones/logo.svg" alt="">FORJA</div>
      <h1 class="saudacao">${saudacaoHTML(agora.getHours())}</h1>
      <p class="data">${dataPorExtenso(agora)}</p>
      ${htmlRankHoje(dados)}
      ${htmlSequenciaHoje(dados, agora)}
    </header>
    <div class="lista-cartoes">
      ${htmlCheckPanturrilha(dados, agora)}
      ${cartaoTreino(dados, agora)}
      ${cartaoAgua(dados, iso)}
      ${cartaoSono(dados, iso)}
      ${cartaoDesafios(dados, agora)}
    </div>`;
}

/** Responde aos toques nos botões da aba Hoje. */
export function acaoHoje(acao, botao) {
  const dados = ler();
  const agora = new Date();
  const iso = isoData(agora);

  if (acaoPanturrilha(dados, acao, botao)) {
    salvar();
    return;
  }

  switch (acao) {
    case "marcar-feito":
      dados.feitos[iso] = sessaoDoDia(dados, agora).id;
      break;
    case "desfazer-feito":
      delete dados.feitos[iso];
      break;
    case "agua":
      (dados.agua[iso] ||= []).push(Number(botao.dataset.ml));
      vibrar(15);
      break;
    case "agua-desfazer":
      dados.agua[iso]?.pop();
      if (dados.agua[iso]?.length === 0) delete dados.agua[iso];
      break;
    case "sono-menos":
      rascunhoSono = Math.max(0, rascunhoSono - 0.5);
      return;
    case "sono-mais":
      rascunhoSono = Math.min(14, rascunhoSono + 0.5);
      return;
    case "sono-salvar":
      dados.sono[iso] = rascunhoSono;
      editandoSono = false;
      rascunhoSono = null;
      break;
    case "sono-editar":
      editandoSono = true;
      rascunhoSono = dados.sono[iso];
      return;
    default:
      return;
  }
  salvar();
}
