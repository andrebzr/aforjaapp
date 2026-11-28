// Aba "Progresso": o avatar atleta, XP e a evolução por rank.
import { ler } from "./dados.js";
import { avatarSVG, RANKS } from "./avatar.js";
import { calcularXP, nivelDoXP, LIMIARES, XP } from "./xp.js";

const numero = (v) => Math.round(v).toLocaleString("pt-BR");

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
      <section class="vidro cartao">
        <h2>Evolução</h2>
        <ol class="ranks">${evolucao}</ol>
        <p class="nota">Cada rank traz mais força, equipamento novo e uma aura mais forte: verde → azul → roxo → dourado.</p>
      </section>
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
