// Ponto de partida do app: abertura, troca de abas e modo offline.
import { telas } from "./telas.js";

const menosMovimento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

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

/** Cria pontinhos de faísca com direção, tamanho e cor aleatórios. */
function criarFaiscas(caixa, quantidade) {
  const cores = ["#C6FF3D", "#C6FF3D", "#E9FFB0", "#FFC93D"];
  for (let i = 0; i < quantidade; i++) {
    const faisca = document.createElement("span");
    faisca.className = "faisca";
    const angulo = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.1; // para cima, em leque
    const distancia = 50 + Math.random() * 70;
    faisca.style.setProperty("--dx", `${Math.cos(angulo) * distancia}px`);
    faisca.style.setProperty("--dy", `${Math.sin(angulo) * distancia}px`);
    faisca.style.setProperty("--t", `${2 + Math.random() * 3}px`);
    faisca.style.setProperty("--dur", `${0.6 + Math.random() * 0.5}s`);
    faisca.style.setProperty("--atraso", `${0.4 + Math.random() * 0.35}s`);
    faisca.style.setProperty("--cor", cores[i % cores.length]);
    caixa.appendChild(faisca);
  }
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
  document.title = nome === "hoje" ? "Forja" : `${tela.titulo} · Forja`;
  if (trocou) window.scrollTo(0, 0);

  botoes.forEach((botao) => {
    if (botao.dataset.aba === nome) botao.setAttribute("aria-current", "page");
    else botao.removeAttribute("aria-current");
  });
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

// Ao voltar para o app (ex.: abriu no dia seguinte), atualiza a tela.
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible") mostrarAba(false);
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

iniciarAbertura();
mostrarAba();
registrarOffline();
