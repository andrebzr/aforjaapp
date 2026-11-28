// Aba "Progresso": o avatar atleta e a evolução por rank.
import { avatarSVG, RANKS } from "./avatar.js";

/** Rank atual (0 a 3). O XP que faz subir de rank chega no próximo passo da Etapa 2. */
export function rankAtual() {
  return 0;
}

export function htmlProgresso() {
  const nivel = rankAtual();
  const rank = RANKS[nivel];

  const evolucao = RANKS.map((r, k) => `
    <li class="rank-mini${k === nivel ? " atual" : ""}${k > nivel ? " futuro" : ""}" style="--cor-rank:${r.cor}">
      ${avatarSVG(k, { animado: false, rotulo: false })}
      <strong>${r.nome}</strong>
      <small>${r.item}</small>
    </li>`).join("");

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
        <p>Treine, corra e cuide da rotina para ganhar força, equipamento e uma aura cada vez mais forte.</p>
      </section>
      <section class="vidro cartao">
        <h2>Evolução</h2>
        <ol class="ranks">${evolucao}</ol>
        <p class="nota">Aura: verde → azul → roxo → dourado.</p>
      </section>
    </div>`;
}
