// Comemoração ao subir de rank (momento especial: avatar novo, faíscas e vibração).
import { ler, salvar } from "./dados.js";
import { avatarSVG, RANKS } from "./avatar.js";
import { progressoXP } from "./xp.js";
import { faiscasNoBotao } from "./faiscas.js";
import { prepararSom, bipes, vibrar } from "./timer.js";

let aberta = null;

/** Chamado depois de cada tela desenhada. Mostra a comemoração se o rank subiu. */
export function verificarSubidaDeRank() {
  if (aberta) return;
  if (document.querySelector(".foco")) return; // não atrapalha treino/corrida em tela cheia
  const dados = ler();
  const { nivel } = progressoXP(dados);
  const visto = dados.rankVisto ?? 0;
  if (nivel < visto) {
    // XP diminuiu (ex.: desfez um treino ou importou um backup menor): só acompanha.
    dados.rankVisto = nivel;
    salvar();
    return;
  }
  if (nivel === visto) return;

  const rank = RANKS[nivel];
  aberta = document.createElement("div");
  aberta.className = "subida";
  aberta.style.setProperty("--cor-rank", rank.cor);
  aberta.setAttribute("role", "dialog");
  aberta.setAttribute("aria-label", `Novo rank: ${rank.nome}`);
  aberta.innerHTML = `
    <div class="subida-conteudo">
      <p class="rotulo">Novo rank!</p>
      <div class="subida-avatar">${avatarSVG(nivel)}</div>
      <h1 class="subida-nome">${rank.nome}</h1>
      <p class="subida-item">Desbloqueado: <strong>${rank.item}</strong> e aura ${["verde", "azul", "roxa", "dourada"][nivel]}</p>
      <button class="botao botao-serie" data-subida-ok>Bora!</button>
    </div>`;
  document.body.appendChild(aberta);

  setTimeout(() => {
    const alvo = aberta?.querySelector(".subida-avatar");
    if (alvo) faiscasNoBotao(alvo, 48);
  }, 250);
  vibrar([80, 60, 80, 60, 300]);
  bipes([{ freq: 660, dur: 0.15 }, { freq: 880, dur: 0.15 }, { freq: 1320, dur: 0.5 }]);

  aberta.querySelector("[data-subida-ok]").addEventListener("click", () => {
    prepararSom();
    const d = ler();
    d.rankVisto = nivel;
    salvar();
    const el = aberta;
    aberta = null;
    el.classList.add("saindo");
    setTimeout(() => el.remove(), 300);
  });
  aberta.querySelector("[data-subida-ok]").focus();
}
