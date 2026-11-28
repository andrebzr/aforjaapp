// Alongamento guiado do dia de descanso: rotina curta de mobilidade e panturrilha.
import { ler, salvar, isoData } from "./dados.js";
import { sessaoDoDia } from "./hoje.js";
import { prepararSom, bipes, vibrar } from "./timer.js";
import { manterTelaLigada } from "./tela.js";
import { faiscasNoBotao } from "./faiscas.js";
import { XP } from "./xp.js";

/** A rotina. Exercícios com "lados" são feitos primeiro na direita, depois na esquerda. */
export const ROTINA = [
  { nome: "Marcha no lugar", seg: 60, dica: "Marche leve, girando os braços para a frente e para trás. Só para esquentar." },
  { nome: "Círculos com o tornozelo", seg: 30, lados: true, dica: "Em pé, apoiado na parede, desenhe círculos com a ponta do pé, metade do tempo para cada sentido." },
  { nome: "Panturrilha na parede (joelho esticado)", seg: 30, lados: true, dica: "Mãos na parede, perna de trás esticada e calcanhar no chão. Leve o quadril à frente até sentir puxar." },
  { nome: "Panturrilha na parede (joelho dobrado)", seg: 30, lados: true, dica: "Mesma posição, mas dobre o joelho de trás com o calcanhar no chão. Alonga a parte de baixo da panturrilha." },
  { nome: "Subida de panturrilha bem lenta", seg: 45, dica: "Suba na ponta dos pés em 2 s e desça em 3 s. Sem pressa, sem peso extra." },
  { nome: "Afundo para o quadril", seg: 30, lados: true, dica: "Um joelho no chão (use uma toalha), o outro pé à frente. Empurre o quadril à frente com o tronco reto." },
  { nome: "Posterior da coxa no step", seg: 30, lados: true, dica: "Calcanhar no step, perna esticada. Incline o tronco à frente com as costas retas até sentir puxar atrás da coxa." },
  { nome: "Gato e vaca", seg: 45, dica: "De quatro apoios: arredonde as costas soltando o ar e depois afunde a coluna puxando o ar. Devagar." },
  { nome: "Livro aberto", seg: 30, lados: true, dica: "Deitado de lado, joelhos dobrados, braços esticados juntos. Abra o braço de cima para o outro lado, seguindo com o olhar." },
  { nome: "Postura da criança", seg: 45, dica: "Sentado sobre os calcanhares, leve o tronco à frente com os braços esticados. Respire fundo e solte." },
];

/** Lista "achatada" de passos (cada lado vira um passo). */
export function passosDaRotina() {
  return ROTINA.flatMap((ex) =>
    ex.lados
      ? [
          { ...ex, lado: "Lado direito" },
          { ...ex, lado: "Lado esquerdo" },
        ]
      : [{ ...ex, lado: "" }]
  );
}

const PASSOS = passosDaRotina();
const TOTAL_SEG = PASSOS.reduce((t, p) => t + p.seg, 0);

function relogio(seg) {
  const s = Math.max(0, Math.ceil(seg));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

const icones = {
  folha: '<svg viewBox="0 0 24 24"><path d="M5 19c0-8 5-13 14-14-1 9-6 14-14 14zM5 19l7-7"/></svg>',
  pausa: '<svg viewBox="0 0 24 24"><path d="M9 5v14M15 5v14"/></svg>',
  play: '<svg viewBox="0 0 24 24"><path d="M7 4.5v15l12-7.5z"/></svg>',
  fechar: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  anterior: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',
  proximo: '<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>',
};

/* ============================================================
   Motor (tempo calculado pelo relógio)
   ============================================================ */

let motor = null;
let confirmandoSair = false;

/** Segundos que faltam no passo atual. */
function restante(a, agora = Date.now()) {
  if (a.pausadoRestante != null) return a.pausadoRestante;
  return Math.max(0, (a.fimPasso - agora) / 1000);
}

function irPara(a, indice) {
  a.indice = indice;
  a.fimPasso = Date.now() + PASSOS[indice].seg * 1000;
  if (a.pausadoRestante != null) a.pausadoRestante = PASSOS[indice].seg;
}

function tique() {
  const dados = ler();
  const a = dados.alongamentoAtivo;
  if (!a || a.fim) return pararMotor();

  if (a.pausadoRestante == null && restante(a) <= 0) {
    if (a.indice >= PASSOS.length - 1) {
      a.fim = true;
      pararMotor();
      manterTelaLigada("alongamento", false);
      bipes([{ freq: 660, dur: 0.25 }, { freq: 880, dur: 0.25 }, { freq: 1100, dur: 0.5 }]);
      vibrar([200, 100, 200]);
      salvar();
      window.dispatchEvent(new Event("forja:redesenhar"));
      return;
    }
    const mesmoExercicio = PASSOS[a.indice + 1].nome === PASSOS[a.indice].nome;
    irPara(a, a.indice + 1);
    bipes(mesmoExercicio ? [{ freq: 880, dur: 0.15 }, { freq: 880, dur: 0.15 }] : [{ freq: 740, dur: 0.4 }]);
    vibrar(mesmoExercicio ? [120, 80, 120] : [300]);
    salvar();
  }
  atualizarTela(a);
}

function ligarMotor() {
  clearInterval(motor);
  motor = setInterval(tique, 250);
  tique();
}

function pararMotor() {
  clearInterval(motor);
  motor = null;
}

function atualizarTela(a) {
  const raiz = document.querySelector(".alongar-ativo");
  if (!raiz) return;
  const passo = PASSOS[a.indice];
  const proximo = PASSOS[a.indice + 1];
  const resta = restante(a);
  const feitoAntes = PASSOS.slice(0, a.indice).reduce((t, p) => t + p.seg, 0);

  const definir = (chave, valor) => {
    const el = raiz.querySelector(`[data-a="${chave}"]`);
    if (el && el.textContent !== valor) el.textContent = valor;
  };
  definir("nome", passo.nome);
  definir("lado", passo.lado);
  definir("dica", passo.dica);
  definir("tempo", relogio(resta));
  definir("passo", `${a.indice + 1} de ${PASSOS.length}`);
  definir("proximo", proximo ? `Depois: ${proximo.nome}${proximo.lado ? ` (${proximo.lado.toLowerCase()})` : ""}` : "Último!");
  raiz.querySelector('[data-a="anel"]')?.style.setProperty("--fracao", String(1 - resta / passo.seg));
  const barra = raiz.querySelector('[data-a="barra"]');
  if (barra) barra.style.width = `${((feitoAntes + passo.seg - resta) / TOTAL_SEG) * 100}%`;
  raiz.classList.toggle("pausado", a.pausadoRestante != null);
}

/* ============================================================
   Telas
   ============================================================ */

function htmlInicio() {
  const lista = ROTINA.map(
    (ex) => `<li><span>${ex.nome}</span><small>${ex.lados ? `${ex.seg} s cada lado` : `${ex.seg} s`}</small></li>`
  ).join("");
  return `
    <header>
      <a class="voltar" href="#hoje">‹ Hoje</a>
      <h1 class="titulo-tela">Alongamento</h1>
      <p class="subtitulo">Mobilidade e panturrilha · ~${Math.round(TOTAL_SEG / 60)} min</p>
    </header>
    <div class="lista-cartoes">
      <section class="vidro cartao cartao-destaque">
        <div class="cartao-topo">
          <span class="cartao-icone roxo">${icones.folha}</span>
          <div class="cartao-titulos"><p class="rotulo">Dia de descanso</p><h2>Rotina guiada</h2></div>
        </div>
        <ol class="lista-exercicios">${lista}</ol>
        <p class="nota">Alongue até sentir <strong>puxar</strong>, nunca até doer. Respire devagar o tempo todo.</p>
        <button class="botao botao-serie" data-acao="along-comecar">${icones.play}Começar</button>
      </section>
      <p class="dica">Precisa de: uma parede, um step e uma toalha para apoiar o joelho.</p>
    </div>`;
}

function htmlAtivo(a) {
  const pausado = a.pausadoRestante != null;
  // Preenche os números logo depois de a tela ser colocada na página (antes de aparecer).
  queueMicrotask(() => {
    const atual = ler().alongamentoAtivo;
    if (atual && !atual.fim) atualizarTela(atual);
  });
  return `
    <div class="foco alongar-ativo">
      <div class="foco-topo">
        <button class="foco-sair" data-acao="along-sair" aria-label="Sair do alongamento">${icones.fechar}<span>${confirmandoSair ? "Sair mesmo?" : "Sair"}</span></button>
        <span class="foco-progresso" data-a="passo"></span>
      </div>
      <div class="alongar-meio">
        <h1 class="alongar-nome" data-a="nome"></h1>
        <p class="alongar-lado" data-a="lado"></p>
        <div class="anel" data-a="anel" style="--fracao:0">
          <span class="anel-tempo" data-a="tempo">0:00</span>
          ${pausado ? `<span class="anel-pausa">pausado</span>` : ""}
        </div>
        <p class="alongar-dica" data-a="dica"></p>
      </div>
      <div class="foco-baixo">
        <div class="progresso roxo"><span data-a="barra" style="width:0%"></span></div>
        <p class="nota alongar-proximo" data-a="proximo"></p>
        <div class="foco-navegar">
          <button class="botao botao-sec" data-acao="along-anterior" aria-label="Alongamento anterior">${icones.anterior}</button>
          ${pausado
            ? `<button class="botao" data-acao="along-retomar">${icones.play}Retomar</button>`
            : `<button class="botao botao-sec" data-acao="along-pausar">${icones.pausa}Pausar</button>`}
          <button class="botao botao-sec" data-acao="along-proximo" aria-label="Próximo alongamento">${icones.proximo}</button>
        </div>
      </div>
    </div>`;
}

function htmlFim() {
  return `
    <div class="resumo">
      <header class="resumo-topo">
        <span class="resumo-medalha medalha-roxa">${icones.folha}</span>
        <h1 class="titulo-tela">Alongamento feito!</h1>
        <p class="subtitulo">${PASSOS.length} posições · ~${Math.round(TOTAL_SEG / 60)} min de mobilidade</p>
        <p class="xp-ganho">+${XP.descanso} XP</p>
      </header>
      <div class="lista-cartoes">
        <section class="vidro cartao">
          <p>Descanso também é treino: é agora que o músculo se recupera. Durma bem e beba água.</p>
        </section>
        <div class="acoes"><button class="botao" data-acao="along-concluir">Concluir</button></div>
      </div>
    </div>`;
}

export function htmlAlongar() {
  const a = ler().alongamentoAtivo;
  if (!a) return htmlInicio();
  return a.fim ? htmlFim() : htmlAtivo(a);
}

/* ============================================================
   Ações
   ============================================================ */

export function acaoAlongar(acao, botao) {
  const dados = ler();
  const a = dados.alongamentoAtivo;
  if (acao !== "along-sair") confirmandoSair = false;

  switch (acao) {
    case "along-comecar":
      prepararSom();
      dados.alongamentoAtivo = { indice: 0, fimPasso: 0, pausadoRestante: null, fim: false };
      irPara(dados.alongamentoAtivo, 0);
      bipes([{ freq: 740, dur: 0.4 }]);
      manterTelaLigada("alongamento", true);
      ligarMotor();
      window.scrollTo(0, 0);
      break;
    case "along-pausar":
      a.pausadoRestante = restante(a);
      break;
    case "along-retomar":
      prepararSom();
      a.fimPasso = Date.now() + a.pausadoRestante * 1000;
      a.pausadoRestante = null;
      break;
    case "along-proximo":
      if (a.indice < PASSOS.length - 1) irPara(a, a.indice + 1);
      else a.fimPasso = Date.now(); // pular o último = terminar
      break;
    case "along-anterior":
      irPara(a, Math.max(0, a.indice - 1));
      break;
    case "along-sair":
      if (!confirmandoSair) {
        confirmandoSair = true;
        return;
      }
      confirmandoSair = false;
      dados.alongamentoAtivo = null;
      pararMotor();
      manterTelaLigada("alongamento", false);
      break;
    case "along-concluir": {
      faiscasNoBotao(botao, 24);
      const hoje = new Date();
      const iso = isoData(hoje);
      dados.alongamentos ||= [];
      if (!dados.alongamentos.includes(iso)) dados.alongamentos.push(iso);
      const sessao = sessaoDoDia(dados, hoje);
      if (sessao.id === "DESC" && !sessao.feito) dados.feitos[iso] = "DESC";
      dados.alongamentoAtivo = null;
      salvar();
      location.hash = "#hoje";
      return;
    }
    default:
      return;
  }
  salvar();
}

/** Ao abrir o app: continua o alongamento que estava em andamento. */
export function retomarAlongamento() {
  const a = ler().alongamentoAtivo;
  if (!a || a.fim) return;
  manterTelaLigada("alongamento", true);
  ligarMotor();
}
