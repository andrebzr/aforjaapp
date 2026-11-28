// Ponto de partida do app: abertura, troca de abas e modo offline.
import { telas } from "./telas.js";
import { criarFaiscas, menosMovimento as reduzir } from "./faiscas.js";
import { retomarTreino } from "./treino.js";
import { retomarCorrida } from "./corrida.js";
import { retomarAlongamento } from "./alongamento.js";
import { verificarSubidaDeRank, verificarConquistas } from "./subida.js";

const menosMovimento = reduzir();

/* ---------- Tela de abertura ---------- */
function iniciarAbertura() {
  const abertura = document.getElementById("abertura");
  if (!abertura) return;

  if (!menosMovimento) criarFaiscas(abertura.querySelector(".faiscas"), 22);

  let fechada = false;
  const fechar = () => {
    if (fechada) return;
    fechada = true;
    abertura.classList.add("saindo");
    setTimeout(() => abertura.remove(), 500);
  };

  abertura.addEventListener("click", fechar);
  setTimeout(fechar, menosMovimento ? 600 : 1700);
}

/* ---------- Troca de abas ---------- */
const conteudo = document.getElementById("conteudo");
const botoes = document.querySelectorAll(".barra a");

function abaAtual() {
  const nome = location.hash.replace("#", "");
  return telas[nome] ? nome : "hoje";
}

/** Desenha a aba atual. `trocou` = veio de outra aba (anima e volta ao topo). */
function mostrarAba(trocou = true) {
  const nome = abaAtual();
  const tela = telas[nome];

  conteudo.innerHTML = `<div class="${trocou ? "tela" : ""}">${tela.html()}</div>`;
  // Modo foco: esconde a barra inferior e ocupa a tela toda.
  document.body.classList.toggle("modo-foco", !!conteudo.querySelector(".foco"));
  document.title = nome === "hoje" ? "Forja" : `${tela.titulo} · Forja`;
  if (trocou) window.scrollTo(0, 0);

  botoes.forEach((botao) => {
    if (botao.dataset.aba === nome) botao.setAttribute("aria-current", "page");
    else botao.removeAttribute("aria-current");
  });

  // Subiu de rank? Comemora (depois da tela de abertura, se ela ainda estiver aparecendo).
  setTimeout(() => {
    verificarSubidaDeRank();
    verificarConquistas();
  }, document.getElementById("abertura") ? 1900 : 0);
}

window.addEventListener("hashchange", () => mostrarAba());

// Botões dentro das telas: <button data-acao="...">
conteudo.addEventListener("click", (evento) => {
  const botao = evento.target.closest("[data-acao]");
  if (!botao) return;
  const tela = telas[abaAtual()];
  if (!tela.acao) return;
  tela.acao(botao.dataset.acao, botao);
  mostrarAba(false);
});

// Campos de texto dentro das telas: <input data-campo="...">
conteudo.addEventListener("input", (evento) => {
  const campo = evento.target.closest("[data-campo]");
  if (campo) telas[abaAtual()].entrada?.(campo);
});

// Ao voltar para o app (ex.: abriu no dia seguinte), atualiza a tela —
// menos se a pessoa estiver digitando num campo.
document.addEventListener("visibilitychange", () => {
  const digitando = document.activeElement?.matches?.("input, textarea");
  if (document.visibilityState === "visible" && !digitando) mostrarAba(false);
});

/* ---------- Modo offline (service worker) ---------- */
function registrarOffline() {
  if (!("serviceWorker" in navigator)) return;
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("sw.js").catch((erro) => {
      console.warn("Não foi possível ativar o modo offline:", erro);
    });
  });
}

// Partes do app que mudam sozinhas (ex.: a corrida terminou) pedem para redesenhar.
window.addEventListener("forja:redesenhar", () => mostrarAba(false));

iniciarAbertura();
mostrarAba();
retomarTreino();
retomarCorrida();
retomarAlongamento();
registrarOffline();
