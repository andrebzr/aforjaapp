// Aba "Progresso": o avatar atleta, XP e a evolução por rank.
import { ler } from "./dados.js";
import { avatarSVG, RANKS } from "./avatar.js";
import { calcularXP, nivelDoXP, LIMIARES, XP } from "./xp.js";
import { situacaoConquistas, CATEGORIAS } from "./conquistas.js";
import {
  calcularSequencia, proximaMeta, semanaDaSequencia, htmlSemana, textoDias, fraseSequencia, ICONE_CHAMA,
} from "./sequencia.js";
import {
  calcularRecordes, marcaPrincipal, recordeRecente, textoMarca, NOMES_CORRIDA, ICONE_TROFEU,
} from "./recordes.js";

const numero = (v) => Math.round(v).toLocaleString("pt-BR");

export const ICONES_CONQUISTA = {
  corrida: '<svg viewBox="0 0 24 24"><circle cx="14.5" cy="4.5" r="2"/><path d="M8 21l3-6 3 2 1 4M11 15l1.5-5.5L9 10.5 6.5 13M12.5 9.5l3 3 3.5-1"/></svg>',
  forca: '<svg viewBox="0 0 24 24"><path d="M6.5 7v10M17.5 7v10M3.5 9.5v5M20.5 9.5v5M6.5 12h11"/></svg>',
  constancia: '<svg viewBox="0 0 24 24"><path d="M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2.4 1.2-3.8 2.4-5 .3 1.6 1 2.5 2 3 0-3 .6-5.6.6-8z"/></svg>',
  rotina: '<svg viewBox="0 0 24 24"><path d="M12 3s6 6.4 6 11a6 6 0 0 1-12 0c0-4.6 6-11 6-11z"/></svg>',
};

function cartaoConquistas(dados) {
  const lista = situacaoConquistas(dados);
  const feitas = lista.filter((c) => c.desbloqueada).length;
  const grupos = CATEGORIAS.map((cat) => {
    const itens = lista.filter((c) => c.categoria === cat.id).map((c) => {
      const quando = c.data
        ? new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short" }).format(new Date(`${c.data}T12:00`))
        : null;
      return `
        <li class="conquista${c.desbloqueada ? " feita" : ""}" style="--cor-cat:${cat.cor}">
          <span class="conquista-icone">${ICONES_CONQUISTA[cat.id]}</span>
          <div class="conquista-info">
            <strong>${c.nome}</strong>
            <small>${c.desbloqueada ? `Desbloqueada${quando ? ` em ${quando}` : ""}` : c.descricao}</small>
            ${c.desbloqueada ? "" : `<div class="conquista-barra"><span style="width:${Math.round((c.atual / c.meta) * 100)}%"></span></div><small class="conquista-conta">${c.texto}</small>`}
          </div>
        </li>`;
    }).join("");
    return `<h3 class="conquista-grupo" style="color:${cat.cor}">${cat.nome}</h3><ul class="conquistas">${itens}</ul>`;
  }).join("");
  return `
    <section class="vidro cartao">
      <div class="cartao-topo">
        <h2>Conquistas</h2>
        <span class="selo">${feitas} de ${lista.length}</span>
      </div>
      ${grupos}
    </section>`;
}

const dataCurta = (iso) =>
  new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short" }).format(new Date(`${iso}T12:00`));

function linhaRecorde(nome, medida, marca) {
  const novo = recordeRecente(marca);
  return `
    <li class="recorde-linha${novo ? " novo" : ""}">
      <div class="recorde-info">
        <strong>${nome}</strong>
        <small>${marca.recordeEm ? `Recorde em ${dataCurta(marca.recordeEm)}` : `Marca de ${dataCurta(marca.data)}`}</small>
      </div>
      ${novo ? `<span class="selo selo-recorde">Novo</span>` : ""}
      <span class="recorde-valor">${textoMarca(medida, marca)}</span>
    </li>`;
}

/** Cartão "Recordes pessoais": a melhor marca de cada exercício e da corrida. */
function cartaoRecordes(dados) {
  const { exercicios, corrida, eventos } = calcularRecordes(dados);
  const lista = Object.entries(exercicios)
    .map(([nome, marcas]) => ({ nome, marca: marcaPrincipal(marcas) }))
    .filter((x) => x.marca)
    // Recordes recentes primeiro; depois, as marcas mais novas.
    .sort((a, b) => (recordeRecente(b.marca) - recordeRecente(a.marca))
      || (b.marca.recordeEm ?? b.marca.data).localeCompare(a.marca.recordeEm ?? a.marca.data));
  const corridas = ["distancia", "semParar", "ritmo"].filter((m) => corrida[m]);

  let corpo;
  if (!lista.length && !corridas.length) {
    corpo = `<p>Complete um treino ou uma corrida para registrar suas primeiras marcas. Da próxima vez que superar uma delas, é recorde!</p>`;
  } else {
    corpo = `
      ${corridas.length ? `
        <h3 class="conquista-grupo" style="color:var(--azul)">Corrida</h3>
        <ul class="recordes">${corridas.map((m) => linhaRecorde(NOMES_CORRIDA[m], m, corrida[m])).join("")}</ul>` : ""}
      ${lista.length ? `
        <h3 class="conquista-grupo" style="color:var(--limao)">Musculação</h3>
        <ul class="recordes">${lista.map((x) => linhaRecorde(x.nome, x.marca.medida, x.marca)).join("")}</ul>` : ""}
      <p class="nota">A primeira vez num exercício vira a sua marca. Superou? É recorde.</p>`;
  }
  return `
    <section class="vidro cartao" id="recordes">
      <div class="cartao-topo">
        <span class="cartao-icone dourado">${ICONE_TROFEU}</span>
        <h2>Recordes pessoais</h2>
        <span class="selo selo-recorde">${eventos.length} batido${eventos.length === 1 ? "" : "s"}</span>
      </div>
      ${corpo}
    </section>`;
}

/** Cartão "Sequência": dias seguidos, melhor sequência e próxima meta. */
function cartaoSequencia(dados) {
  const s = calcularSequencia(dados);
  const { meta, falta } = proximaMeta(s.atual);
  const frase = fraseSequencia(s);
  const pct = Math.round((s.atual / meta) * 100);
  return `
    <section class="vidro cartao cartao-sequencia${s.feitoHoje ? " acesa" : ""}" id="sequencia">
      <div class="seq-topo">
        <span class="seq-chama grande">${ICONE_CHAMA}</span>
        <div>
          <p class="rotulo">Sequência</p>
          <p class="seq-numero"><strong>${s.atual}</strong> ${s.atual === 1 ? "dia" : "dias"}</p>
          <p class="seq-frase ${frase.classe}">${frase.texto}</p>
        </div>
      </div>
      ${htmlSemana(semanaDaSequencia(dados))}
      <div class="seq-meta">
        <div class="progresso dourado" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100" aria-label="Rumo à meta de ${meta} dias"><span style="width:${pct}%"></span></div>
        <p class="nota">Faltam <strong>${textoDias(falta)}</strong> para a meta de ${meta} dias</p>
      </div>
      <ul class="tabela-xp">
        <li><span>Melhor sequência</span><strong>${textoDias(s.melhor)}</strong></li>
      </ul>
      <p class="nota">Conta treino, corrida ou alongamento. Sábado é livre: se descansar, a sequência não quebra (mas também não soma).</p>
    </section>`;
}

/** Barra de XP (usada também na aba Hoje). */
export function htmlBarraXP(progresso, { compacta = false } = {}) {
  const rank = RANKS[progresso.nivel];
  const proximo = RANKS[progresso.nivel + 1];
  const pct = Math.round(Math.min(1, progresso.fracao) * 100);
  const texto = proximo
    ? `${numero(progresso.total)} XP · faltam ${numero(progresso.falta)} para ${proximo.nome}`
    : `${numero(progresso.total)} XP · rank máximo!`;
  return `
    <div class="xp${compacta ? " xp-compacta" : ""}" style="--cor-rank:${rank.cor}">
      <div class="xp-barra" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100" aria-label="Progresso de XP"><span style="width:${pct}%"></span></div>
      <p class="xp-texto">${texto}</p>
    </div>`;
}

export function htmlProgresso() {
  const dados = ler();
  const { total, partes } = calcularXP(dados);
  const progresso = nivelDoXP(total);
  const nivel = progresso.nivel;
  const rank = RANKS[nivel];

  const evolucao = RANKS.map((r, k) => `
    <li class="rank-mini${k === nivel ? " atual" : ""}${k > nivel ? " futuro" : ""}" style="--cor-rank:${r.cor}">
      ${avatarSVG(k, { animado: false, rotulo: false })}
      <strong>${r.nome}</strong>
      <small>${numero(LIMIARES[k])} XP</small>
    </li>`).join("");

  const origem = [
    ["Musculação", partes.treinos],
    ["Corrida", partes.corridas],
    ["Descanso e alongamento", partes.descanso],
    ["Água", partes.agua],
    ["Sono", partes.sono],
  ].map(([nome, xp]) => `<li><span>${nome}</span><strong>${numero(xp)} XP</strong></li>`).join("");

  return `
    <header>
      <h1 class="titulo-tela">Progresso</h1>
      <p class="subtitulo">Seu atleta evolui com você</p>
    </header>
    <div class="lista-cartoes">
      <section class="vidro cartao cartao-avatar" style="--cor-rank:${rank.cor}">
        <div class="avatar-palco">${avatarSVG(nivel)}</div>
        <p class="rotulo">Rank atual</p>
        <h2 class="rank-nome">${rank.nome}</h2>
        ${htmlBarraXP(progresso)}
      </section>
      ${cartaoSequencia(dados)}
      <section class="vidro cartao">
        <h2>Evolução</h2>
        <ol class="ranks">${evolucao}</ol>
        <p class="nota">Cada rank traz mais força, equipamento novo e uma aura mais forte: verde → azul → roxo → dourado.</p>
      </section>
      ${cartaoRecordes(dados)}
      ${cartaoConquistas(dados)}
      <section class="vidro cartao">
        <h2>De onde veio seu XP</h2>
        <ul class="tabela-xp">${origem}</ul>
      </section>
      <section class="vidro cartao">
        <h2>Como ganhar XP</h2>
        <ul class="tabela-xp">
          <li><span>Treino de musculação</span><strong>${XP.musculacao} + ${XP.porSerie}/série</strong></li>
          <li><span>Corrida completa</span><strong>${XP.corridaCompleta}</strong></li>
          <li><span>Treino opcional de sábado</span><strong>${XP.opcional}</strong></li>
          <li><span>Alongamento no descanso</span><strong>${XP.descanso}</strong></li>
          <li><span>Meta de água do dia</span><strong>${XP.agua}</strong></li>
          <li><span>Sono de 7 a 9 h</span><strong>${XP.sono}</strong></li>
        </ul>
      </section>
    </div>`;
}
