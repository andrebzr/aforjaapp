// Faíscas de forja: pontinhos que saltam em leque e caem.

const cores = ["#C6FF3D", "#C6FF3D", "#E9FFB0", "#FFC93D"];
/** Faíscas douradas (recorde pessoal). */
export const CORES_RECORDE = ["#FFC93D", "#FFE08A", "#FFC93D", "#C6FF3D"];

export function menosMovimento() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Coloca `quantidade` faíscas dentro de `caixa` (um ponto de origem de tamanho zero). */
export function criarFaiscas(caixa, quantidade, opcoes = {}) {
  const {
    atraso = 0.4, atrasoVariacao = 0.35, distancia = 50, distanciaVariacao = 70, leque = 1.1,
    tamanho = 2, tamanhoVariacao = 3, paleta = cores,
  } = opcoes;
  for (let i = 0; i < quantidade; i++) {
    const faisca = document.createElement("span");
    faisca.className = "faisca";
    const angulo = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * leque; // para cima, em leque
    const alcance = distancia + Math.random() * distanciaVariacao;
    faisca.style.setProperty("--dx", `${Math.cos(angulo) * alcance}px`);
    faisca.style.setProperty("--dy", `${Math.sin(angulo) * alcance}px`);
    faisca.style.setProperty("--t", `${tamanho + Math.random() * tamanhoVariacao}px`);
    faisca.style.setProperty("--dur", `${0.6 + Math.random() * 0.5}s`);
    faisca.style.setProperty("--atraso", `${atraso + Math.random() * atrasoVariacao}s`);
    faisca.style.setProperty("--cor", paleta[i % paleta.length]);
    caixa.appendChild(faisca);
  }
}

/** Faíscas saindo do centro de um botão (ao concluir uma série). */
export function faiscasNoBotao(botao, quantidade = 28, paleta = cores) {
  if (menosMovimento()) return;
  const r = botao.getBoundingClientRect();
  const caixa = document.createElement("div");
  caixa.className = "faiscas faiscas-soltas";
  caixa.setAttribute("aria-hidden", "true");
  caixa.style.left = `${r.left + r.width / 2}px`;
  caixa.style.top = `${r.top + r.height / 2}px`;
  document.body.appendChild(caixa);
  criarFaiscas(caixa, quantidade, {
    atraso: 0, atrasoVariacao: 0.1, distancia: 70, distanciaVariacao: 110, leque: 1.5, tamanho: 3.5, tamanhoVariacao: 4, paleta,
  });
  setTimeout(() => caixa.remove(), 1500);
}
