// Timer "tanque": a tela se enche de verde e vai esvaziando conforme o tempo passa.
// No fim: 3 bipes + vibração. O tempo é calculado pelo relógio (não se perde
// se o celular travar um pouco ou o app for para segundo plano).

import { ler } from "./dados.js";

let audio = null;
let atual = null; // { el, fim, total, quadro, alarme, opcoes }

/** Vibra o celular (se a vibração estiver ligada nas configurações). */
export function vibrar(padrao) {
  if (ler().config?.vibrar === false || !navigator.vibrate) return;
  // O navegador só deixa vibrar depois que a pessoa tocou na tela pelo menos uma vez.
  if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
  navigator.vibrate(padrao);
}

/** Precisa ser chamado num toque do usuário para o navegador liberar o som. */
export function prepararSom() {
  try {
    audio ||= new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state === "suspended") audio.resume();
  } catch {
    audio = null;
  }
}

/**
 * Toca uma sequência de bipes.
 * Cada bipe: { freq (Hz), dur (s), pausa (s depois dele) }.
 */
export function bipes(lista) {
  if (!audio || ler().config?.som === false) return;
  let t = audio.currentTime + 0.02;
  for (const { freq, dur, pausa = 0.08 } of lista) {
    const osc = audio.createOscillator();
    const volume = audio.createGain();
    osc.type = "sine";
    osc.frequency.value = freq;
    volume.gain.setValueAtTime(0.0001, t);
    volume.gain.exponentialRampToValueAtTime(0.5, t + 0.02);
    volume.gain.setValueAtTime(0.5, t + Math.max(0.02, dur - 0.05));
    volume.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(volume).connect(audio.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
    t += dur + pausa;
  }
}

function bipar() {
  bipes([
    { freq: 880, dur: 0.2 },
    { freq: 880, dur: 0.2 },
    { freq: 1320, dur: 0.2 },
  ]);
}

function formatar(segundos) {
  const m = Math.floor(segundos / 60);
  const s = segundos % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

export function tanqueAberto() {
  return atual !== null;
}

/**
 * Abre o tanque.
 * opcoes: { fim (data em ms), total (s), titulo, proximo, destaque (ex.: novo recorde), aoAjustar(fim, total), aoFechar(motivo) }
 */
export function abrirTanque(opcoes) {
  fecharTanque("trocado");

  const textos = `
    ${opcoes.destaque ? `<p class="tanque-destaque">${opcoes.destaque}</p>` : ""}
    <p class="tanque-titulo">${opcoes.titulo}</p>
    <p class="tanque-tempo">0:00</p>
    ${opcoes.proximo ? `<p class="tanque-proximo">${opcoes.proximo}</p>` : ""}`;

  const el = document.createElement("div");
  el.className = "tanque";
  el.setAttribute("role", "dialog");
  el.setAttribute("aria-label", opcoes.titulo);
  el.innerHTML = `
    <div class="tanque-textos">${textos}</div>
    <div class="tanque-verde"><div class="tanque-textos escuro" aria-hidden="true">${textos}</div></div>
    <div class="tanque-botoes">
      <button class="botao tanque-botao" data-tanque="mais">+15 s</button>
      <button class="botao tanque-botao" data-tanque="pular">Pular</button>
    </div>`;
  document.body.appendChild(el);

  atual = { el, fim: opcoes.fim, total: opcoes.total, opcoes, quadro: 0, alarme: 0, ultimoTexto: "" };

  el.addEventListener("click", (evento) => {
    const botao = evento.target.closest("[data-tanque]");
    if (!botao || !atual) return;
    if (botao.dataset.tanque === "pular") {
      fecharTanque("pulado");
    } else {
      atual.fim += 15000;
      atual.total += 15;
      atual.opcoes.aoAjustar?.(atual.fim, atual.total);
      agendarAlarme();
    }
  });

  agendarAlarme();
  desenhar();
}

function agendarAlarme() {
  clearTimeout(atual.alarme);
  atual.alarme = setTimeout(terminar, Math.max(0, atual.fim - Date.now()));
}

function desenhar() {
  if (!atual) return;
  const restanteMs = Math.max(0, atual.fim - Date.now());
  const fracao = Math.min(1, restanteMs / (atual.total * 1000));
  atual.el.querySelector(".tanque-verde").style.height = `${fracao * 100}%`;

  const texto = formatar(Math.ceil(restanteMs / 1000));
  if (texto !== atual.ultimoTexto) {
    atual.ultimoTexto = texto;
    atual.el.querySelectorAll(".tanque-tempo").forEach((p) => (p.textContent = texto));
  }

  if (restanteMs <= 0) return terminar();
  atual.quadro = requestAnimationFrame(desenhar);
}

function terminar() {
  if (!atual) return;
  bipar();
  vibrar([300, 120, 300]);
  fecharTanque("fim");
}

export function fecharTanque(motivo = "fechado") {
  if (!atual) return;
  const { el, quadro, alarme, opcoes } = atual;
  atual = null;
  cancelAnimationFrame(quadro);
  clearTimeout(alarme);
  el.classList.add("saindo");
  setTimeout(() => el.remove(), 250);
  if (motivo !== "trocado") opcoes.aoFechar?.(motivo);
}
