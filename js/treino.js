// Aba "Treino": escolher o treino, aquecimento, registrar séries e descanso automático.
import { ler, salvar, isoData, deIso } from "./dados.js";
import { TREINOS, SESSOES } from "./plano.js";
import { sessaoDoDia, semanaDoPrograma } from "./hoje.js";
import { abrirTanque, fecharTanque, prepararSom } from "./timer.js";
import { faiscasNoBotao } from "./faiscas.js";
import { abrirDicas, temDicas, fecharDicas } from "./execucao.js";

const AQUECIMENTO_SEGUNDOS = 5 * 60;

const icones = {
  check: '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  fogo: '<svg viewBox="0 0 24 24"><path d="M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2.4 1.2-3.8 2.4-5 .3 1.6 1 2.5 2 3 0-3 .6-5.6.6-8z"/></svg>',
  foco: '<svg viewBox="0 0 24 24"><path d="M4 9V5a1 1 0 0 1 1-1h4M15 4h4a1 1 0 0 1 1 1v4M20 15v4a1 1 0 0 1-1 1h-4M9 20H5a1 1 0 0 1-1-1v-4"/><circle cx="12" cy="12" r="2.5"/></svg>',
  fechar: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  ajuda: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M9.6 9.3a2.5 2.5 0 0 1 4.8.9c0 1.7-2.4 2.2-2.4 3.6M12 17h.01"/></svg>',
  anterior: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',
  proximo: '<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>',
};

/* ============================================================
   Ajudantes
   ============================================================ */

/** "10 cada perna" → 10 ; "30 s" → 30 */
function alvo(textoReps) {
  const n = parseInt(textoReps, 10);
  return Number.isFinite(n) ? n : 10;
}
function ehTempo(textoReps) {
  return /^\d+\s*s$/.test(textoReps.trim());
}
function complemento(textoReps) {
  return textoReps.match(/cada (perna|lado)/)?.[0] ?? "";
}
function usaHalter(equipamento) {
  return /halter/i.test(equipamento) && !/barra/i.test(equipamento);
}
function numeroOuNada(valor) {
  const n = parseFloat(String(valor ?? "").replace(",", "."));
  return Number.isFinite(n) && n > 0 ? n : null;
}
const numero = (v) => v.toLocaleString("pt-BR", { maximumFractionDigits: 2 });

function textoSerie(serie, tempo) {
  const reps = tempo ? `${serie.reps} s` : `${serie.reps}`;
  return serie.carga ? `${numero(serie.carga)} kg × ${reps}` : tempo ? reps : `${reps} reps`;
}

/** Última vez que esse exercício foi feito (no histórico). */
function ultimaVez(dados, nome) {
  for (let i = dados.historico.length - 1; i >= 0; i--) {
    const ex = dados.historico[i].exercicios.find((e) => e.nome === nome && e.series.length);
    if (ex) return { data: dados.historico[i].data, series: ex.series };
  }
  return null;
}

/** Próximo exercício que ainda tem série faltando (depois de `de`, dando a volta). */
function proximoIncompleto(sessao, de) {
  const n = sessao.exercicios.length;
  for (let k = 1; k <= n; k++) {
    const j = (de + k) % n;
    const e = sessao.exercicios[j];
    if (e.series.length < e.numSeries) return j;
  }
  return -1;
}

function seriesFaltando(sessao) {
  return sessao.exercicios.reduce((total, e) => total + Math.max(0, e.numSeries - e.series.length), 0);
}

/* ============================================================
   Tela sem treino em andamento: escolher
   ============================================================ */

function cartaoEscolha(letra, destaque, semana) {
  const sessao = SESSOES[letra];
  const plano = TREINOS[letra];
  const lista = destaque
    ? `<ol class="lista-exercicios">${plano.exercicios
        .map((e) => `<li><span>${e.nome}</span><small>${semana <= 2 ? 2 : e.series}x${e.reps}</small></li>`)
        .join("")}</ol>
       <p class="nota">Aquecimento: 5 min de caminhada ou step + 1 série leve do primeiro exercício.</p>`
    : "";
  return `
    <section class="vidro cartao${destaque ? " cartao-destaque" : ""}">
      <div class="cartao-topo">
        <div class="cartao-titulos">
          ${destaque ? `<p class="rotulo">Treino de hoje</p>` : ""}
          <h2>${sessao.titulo} <span class="h2-detalhe">· ${sessao.detalhe}</span></h2>
        </div>
      </div>
      ${lista}
      <div class="acoes">
        <button class="botao${destaque ? "" : " botao-sec"}" data-acao="iniciar" data-treino="${letra}">Começar treino</button>
      </div>
    </section>`;
}

function htmlEscolha(dados) {
  const agora = new Date();
  const hoje = sessaoDoDia(dados, agora);
  const info = SESSOES[hoje.id];
  const semana = semanaDoPrograma(dados, agora);
  const sugestao = info.tipo === "musculacao" && !hoje.feito ? info.treino : null;

  let aviso = "";
  if (!sugestao) {
    const motivo = hoje.feito
      ? "O treino de hoje já está feito."
      : `Hoje é dia de <strong>${info.titulo.toLowerCase()}</strong>.`;
    aviso = `
      <section class="vidro cartao">
        <p>${motivo} Se quiser fazer musculação mesmo assim, escolha abaixo.</p>
      </section>`;
  }

  const outros = ["A", "B", "C"].filter((l) => l !== sugestao).map((l) => cartaoEscolha(l, false, semana)).join("");

  return `
    <header>
      <h1 class="titulo-tela">Treino</h1>
      <p class="subtitulo">Musculação · Semana ${semana}${semana <= 2 ? " · 2 séries por exercício" : ""}</p>
    </header>
    <div class="lista-cartoes">
      ${sugestao ? cartaoEscolha(sugestao, true, semana) : aviso}
      ${sugestao ? `<p class="secao">Outros treinos</p>` : ""}
      ${outros}
    </div>`;
}

/* ============================================================
   Tela com treino em andamento
   ============================================================ */

let confirmando = null; // "concluir" | "cancelar" | null

function cartaoAquecimento(sessao) {
  const primeiro = TREINOS[sessao.treino].exercicios[0].nome;
  return `
    <section class="vidro cartao cartao-destaque">
      <div class="cartao-topo">
        <span class="cartao-icone dourado">${icones.fogo}</span>
        <div class="cartao-titulos"><p class="rotulo">Antes de começar</p><h2>Aquecimento</h2></div>
      </div>
      <ol class="passos">
        <li><strong>5 min</strong> de caminhada ou step.</li>
        <li><strong>1 série leve</strong> de ${primeiro.toLowerCase()} (mais ou menos metade da carga).</li>
      </ol>
      <div class="acoes">
        <button class="botao botao-sec" data-acao="aquecer">Timer de 5 min</button>
        <button class="botao" data-acao="aquecido">Aqueci</button>
      </div>
      <button class="botao-link" data-acao="aquecido">Pular aquecimento</button>
    </section>`;
}

function cartaoExercicio(dados, sessao, i) {
  const p = TREINOS[sessao.treino].exercicios[i];
  const e = sessao.exercicios[i];
  const completo = e.series.length >= e.numSeries;
  const tempo = ehTempo(p.reps);
  const meta = `${e.numSeries}x${p.reps} · descanso ${p.descanso} s`;

  if (i !== sessao.atual) {
    return `
      <button class="vidro exercicio fechado${completo ? " completo" : ""}" data-acao="abrir" data-i="${i}">
        <span class="ex-numero">${completo ? icones.check : i + 1}</span>
        <span class="ex-info"><strong>${p.nome}</strong><small>${meta}</small></span>
        <span class="ex-conta">${e.series.length}/${e.numSeries}</span>
      </button>`;
  }

  return `
    <section class="vidro cartao exercicio aberto">
      <div class="ex-cabeca">
        <span class="ex-numero">${i + 1}</span>
        <div class="cartao-titulos">
          <h2>${p.nome}</h2>
          <p class="nota">${p.equipamento} · ${meta}</p>
        </div>
      </div>
      ${botaoDicas(p, i)}
      ${htmlHistorico(dados, p)}
      ${htmlSeriesFeitas(e, tempo)}
      ${completo ? `<p class="nota nota-ok">Exercício completo!</p>` : `<p class="ex-serie">Série ${e.series.length + 1} de ${e.numSeries}</p>${htmlEditor(p, e, i)}`}
      ${e.series.length ? `<button class="botao-link" data-acao="desfazer-serie" data-i="${i}">Desfazer última série</button>` : ""}
    </section>`;
}

function botaoDicas(p, i) {
  if (!temDicas(p.nome)) return "";
  return `<button class="botao-dicas" data-acao="dicas" data-i="${i}">${icones.ajuda}Como executar</button>`;
}

/** Carga da última vez + sugestão de subir a carga. */
function htmlHistorico(dados, p) {
  const tempo = ehTempo(p.reps);
  const ultima = ultimaVez(dados, p.nome);
  if (!ultima) {
    return tempo
      ? `<p class="nota">Primeira vez: segure com o corpo alinhado e pare antes de perder a postura.</p>`
      : `<p class="nota">Primeira vez: escolha uma carga em que sobrariam ~2 repetições.</p>`;
  }
  const quando = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short" }).format(deIso(ultima.data));
  let html = `<p class="nota">Última vez (${quando}): <strong>${ultima.series.map((s) => textoSerie(s, tempo)).join(" · ")}</strong></p>`;
  const bateuTudo = ultima.series.length >= 2 && ultima.series.every((s) => s.reps >= alvo(p.reps));
  if (bateuTudo && !tempo) {
    html += `<p class="nota nota-ok">Você completou todas as repetições da última vez: tente subir um pouco a carga.</p>`;
  }
  return html;
}

function htmlSeriesFeitas(e, tempo) {
  if (!e.series.length) return "";
  return `<ol class="series-feitas">${e.series
    .map((s, k) => `<li><span>${k + 1}ª</span>${textoSerie(s, tempo)}</li>`)
    .join("")}</ol>`;
}

/** Campos de carga e repetições + botão "Concluir série". */
function htmlEditor(p, e, i) {
  const r = e.rascunho;
  const tempo = ehTempo(p.reps);
  return `
      <div class="editor">
        <div class="campo">
          <label for="carga-${i}">Carga (kg)${usaHalter(p.equipamento) ? " <small>cada halter</small>" : ""}</label>
          <div class="stepper">
            <button class="passo" data-acao="carga-menos" data-i="${i}" aria-label="Menos 1 kg">−</button>
            <input id="carga-${i}" type="text" inputmode="decimal" autocomplete="off" placeholder="–" data-campo="carga" data-i="${i}" value="${r.carga ?? ""}">
            <button class="passo" data-acao="carga-mais" data-i="${i}" aria-label="Mais 1 kg">+</button>
          </div>
        </div>
        <div class="campo">
          <label for="reps-${i}">${tempo ? "Segundos" : "Repetições"}${complemento(p.reps) ? ` <small>${complemento(p.reps)}</small>` : ""}</label>
          <div class="stepper">
            <button class="passo" data-acao="reps-menos" data-i="${i}" aria-label="Menos">−</button>
            <input id="reps-${i}" type="text" inputmode="numeric" autocomplete="off" data-campo="reps" data-i="${i}" value="${r.reps}">
            <button class="passo" data-acao="reps-mais" data-i="${i}" aria-label="Mais">+</button>
          </div>
        </div>
      </div>
      <button class="botao botao-serie" data-acao="concluir-serie" data-i="${i}">${icones.check}Concluir série</button>`;
}

function htmlAtivo(dados, sessao) {
  const info = SESSOES[sessao.treino];
  const faltam = seriesFaltando(sessao);
  const outroDia = sessao.data !== isoData();
  const dataTexto = new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "numeric", month: "long" }).format(deIso(sessao.data));

  let rodape;
  if (confirmando === "concluir") {
    rodape = `
      <p class="nota nota-aviso">Ainda faltam ${faltam} série${faltam > 1 ? "s" : ""}. Concluir assim mesmo?</p>
      <div class="acoes">
        <button class="botao botao-sec" data-acao="voltar">Voltar</button>
        <button class="botao" data-acao="concluir-treino">Concluir</button>
      </div>`;
  } else if (confirmando === "cancelar") {
    rodape = `
      <p class="nota nota-aviso">Cancelar descarta as séries deste treino. Tem certeza?</p>
      <div class="acoes">
        <button class="botao botao-sec" data-acao="voltar">Voltar</button>
        <button class="botao botao-perigo" data-acao="cancelar-treino">Cancelar treino</button>
      </div>`;
  } else {
    rodape = `
      <div class="acoes"><button class="botao${faltam ? " botao-sec" : ""}" data-acao="concluir-treino">Concluir treino</button></div>
      <button class="botao-link" data-acao="cancelar-treino">Cancelar treino</button>`;
  }

  return `
    <header>
      <p class="rotulo">Treino em andamento</p>
      <h1 class="titulo-tela">${info.titulo}</h1>
      <p class="subtitulo">${info.detalhe} · ${faltam ? `faltam ${faltam} séries` : "todas as séries feitas!"}</p>
      <button class="botao botao-sec botao-foco" data-acao="foco-entrar">${icones.foco}Modo foco</button>
    </header>
    <div class="lista-cartoes">
      ${outroDia ? `<section class="vidro cartao"><p class="nota nota-aviso">Este treino foi começado ${dataTexto} e não foi concluído.</p></section>` : ""}
      ${sessao.aquecimento ? cartaoAquecimento(sessao) : ""}
      <p class="dica">Termine cada série sentindo que ainda faria mais 2 repetições.</p>
      ${sessao.exercicios.map((_, i) => cartaoExercicio(dados, sessao, i)).join("")}
      <section class="rodape-treino">${rodape}</section>
    </div>`;
}

/* ============================================================
   Modo foco: tela cheia só com o exercício atual
   ============================================================ */

function htmlFoco(dados, sessao) {
  const plano = TREINOS[sessao.treino];
  const total = sessao.exercicios.length;
  const i = sessao.atual;
  const p = plano.exercicios[i];
  const e = sessao.exercicios[i];
  const tempo = ehTempo(p.reps);
  const completo = e.series.length >= e.numSeries;
  const faltam = seriesFaltando(sessao);
  const feitos = sessao.exercicios.filter((x) => x.series.length >= x.numSeries).length;

  const topo = `
    <div class="foco-topo">
      <button class="foco-sair" data-acao="foco-sair" aria-label="Sair do modo foco">${icones.fechar}<span>Sair</span></button>
      <span class="foco-progresso">${feitos}/${total} exercícios</span>
    </div>`;

  if (faltam === 0) {
    return `
      <div class="foco foco-fim">
        ${topo}
        <div class="foco-meio">
          <span class="foco-medalha">${icones.check}</span>
          <h1 class="foco-nome">Treino completo!</h1>
          <p class="foco-info">Todas as séries feitas. Bora fechar?</p>
        </div>
        <div class="foco-baixo">
          <button class="botao botao-serie" data-acao="concluir-treino">Concluir treino</button>
        </div>
      </div>`;
  }

  const meio = completo
    ? `<p class="foco-serie completo">Exercício completo!</p>`
    : `<p class="foco-serie">Série <strong>${e.series.length + 1}</strong> de ${e.numSeries}</p>`;

  return `
    <div class="foco">
      ${topo}
      <div class="foco-meio">
        <p class="rotulo">Exercício ${i + 1} de ${total}</p>
        <h1 class="foco-nome">${p.nome}</h1>
        <p class="foco-info">${p.equipamento} · ${e.numSeries}x${p.reps} · descanso ${p.descanso} s</p>
        ${botaoDicas(p, i)}
        ${meio}
        ${htmlHistorico(dados, p)}
        ${htmlSeriesFeitas(e, tempo)}
      </div>
      <div class="foco-baixo">
        ${completo ? `<button class="botao botao-serie" data-acao="foco-proximo">Próximo exercício</button>` : htmlEditor(p, e, i)}
        <div class="foco-navegar">
          <button class="botao botao-sec" data-acao="foco-anterior" aria-label="Exercício anterior">${icones.anterior}Anterior</button>
          <button class="botao botao-sec" data-acao="foco-proximo" aria-label="Próximo exercício">Próximo${icones.proximo}</button>
        </div>
        ${e.series.length ? `<button class="botao-link" data-acao="desfazer-serie" data-i="${i}">Desfazer última série</button>` : ""}
      </div>
    </div>`;
}

export function htmlTreino() {
  const dados = ler();
  const sessao = dados.sessaoAtiva;
  if (!sessao) return htmlEscolha(dados);
  return sessao.foco ? htmlFoco(dados, sessao) : htmlAtivo(dados, sessao);
}

/* ============================================================
   Ações
   ============================================================ */

function iniciar(dados, letra) {
  const semana = semanaDoPrograma(dados, new Date());
  dados.sessaoAtiva = {
    treino: letra,
    data: isoData(),
    inicio: Date.now(),
    aquecimento: true,
    atual: 0,
    fimDescanso: null,
    exercicios: TREINOS[letra].exercicios.map((p) => {
      const ultima = ultimaVez(dados, p.nome);
      return {
        nome: p.nome,
        numSeries: semana <= 2 ? 2 : p.series,
        series: [],
        rascunho: { carga: ultima?.series[0]?.carga ?? "", reps: alvo(p.reps) },
      };
    }),
  };
  telaLigada(true);
}

function abrirDescanso(sessao) {
  abrirTanque({
    fim: sessao.fimDescanso,
    total: sessao.descansoTotal,
    titulo: "Descanso",
    proximo: `Próximo: ${sessao.descansoProximo}`,
    aoAjustar: (fim, total) => {
      sessao.fimDescanso = fim;
      sessao.descansoTotal = total;
      salvar();
    },
    aoFechar: () => {
      sessao.fimDescanso = null;
      salvar();
    },
  });
}

function concluirSerie(sessao, i, botao) {
  prepararSom();
  faiscasNoBotao(botao);
  if (navigator.vibrate) navigator.vibrate(30);

  const p = TREINOS[sessao.treino].exercicios[i];
  const e = sessao.exercicios[i];
  e.series.push({ carga: numeroOuNada(e.rascunho.carga), reps: parseInt(e.rascunho.reps, 10) || alvo(p.reps) });
  sessao.aquecimento = false;

  let proximo = null;
  if (e.series.length < e.numSeries) {
    proximo = `${p.nome} · série ${e.series.length + 1} de ${e.numSeries}`;
  } else {
    const j = proximoIncompleto(sessao, i);
    if (j !== -1) {
      sessao.atual = j;
      const pj = TREINOS[sessao.treino].exercicios[j];
      proximo = `${pj.nome} · série ${sessao.exercicios[j].series.length + 1}`;
    }
  }

  if (proximo) {
    sessao.fimDescanso = Date.now() + p.descanso * 1000;
    sessao.descansoTotal = p.descanso;
    sessao.descansoProximo = proximo;
    abrirDescanso(sessao);
  }
}

function terminarTreino(dados, guardar) {
  const sessao = dados.sessaoAtiva;
  if (guardar) {
    dados.historico.push({
      data: sessao.data,
      treino: sessao.treino,
      inicio: sessao.inicio,
      fim: Date.now(),
      exercicios: sessao.exercicios.map((e) => ({ nome: e.nome, series: e.series })),
    });
    dados.feitos[sessao.data] = sessao.treino;
  }
  dados.sessaoAtiva = null;
  fecharTanque("fechado");
  fecharDicas();
  telaLigada(false);
}

export function acaoTreino(acao, botao) {
  const dados = ler();
  const sessao = dados.sessaoAtiva;
  const i = Number(botao.dataset.i);
  const e = sessao?.exercicios[i];
  const passoReps = sessao && ehTempo(TREINOS[sessao.treino].exercicios[i]?.reps ?? "") ? 5 : 1;

  if (acao !== "concluir-treino" && acao !== "cancelar-treino") confirmando = null;

  switch (acao) {
    case "iniciar":
      iniciar(dados, botao.dataset.treino);
      break;
    case "aquecer":
      prepararSom();
      abrirTanque({ fim: Date.now() + AQUECIMENTO_SEGUNDOS * 1000, total: AQUECIMENTO_SEGUNDOS, titulo: "Aquecimento", proximo: "Caminhada ou step, ritmo leve" });
      return;
    case "aquecido":
      sessao.aquecimento = false;
      break;
    case "abrir":
      sessao.atual = i;
      break;
    case "dicas":
      abrirDicas(TREINOS[sessao.treino].exercicios[i].nome);
      return;
    case "foco-entrar":
      sessao.foco = true;
      window.scrollTo(0, 0);
      break;
    case "foco-sair":
      sessao.foco = false;
      break;
    case "foco-anterior":
    case "foco-proximo": {
      const n = sessao.exercicios.length;
      sessao.atual = (sessao.atual + (acao === "foco-proximo" ? 1 : n - 1)) % n;
      break;
    }
    case "carga-menos":
      e.rascunho.carga = Math.max(0, (numeroOuNada(e.rascunho.carga) ?? 0) - 1) || "";
      break;
    case "carga-mais":
      e.rascunho.carga = (numeroOuNada(e.rascunho.carga) ?? 0) + 1;
      break;
    case "reps-menos":
      e.rascunho.reps = Math.max(1, (parseInt(e.rascunho.reps, 10) || 0) - passoReps);
      break;
    case "reps-mais":
      e.rascunho.reps = (parseInt(e.rascunho.reps, 10) || 0) + passoReps;
      break;
    case "concluir-serie":
      concluirSerie(sessao, i, botao);
      break;
    case "desfazer-serie":
      e.series.pop();
      sessao.atual = i;
      break;
    case "voltar":
      break;
    case "concluir-treino":
      if (seriesFaltando(sessao) > 0 && confirmando !== "concluir") {
        confirmando = "concluir";
        return;
      }
      confirmando = null;
      terminarTreino(dados, sessao.exercicios.some((x) => x.series.length));
      salvar();
      location.hash = "#hoje";
      return;
    case "cancelar-treino":
      if (confirmando !== "cancelar") {
        confirmando = "cancelar";
        return;
      }
      confirmando = null;
      terminarTreino(dados, false);
      break;
    default:
      return;
  }
  salvar();
}

/** O que a pessoa digita nos campos de carga/repetições (sem redesenhar a tela). */
export function entradaTreino(campo) {
  const sessao = ler().sessaoAtiva;
  const e = sessao?.exercicios[Number(campo.dataset.i)];
  if (!e) return;
  e.rascunho[campo.dataset.campo] = campo.value.replace(/[^\d.,]/g, "");
  salvar();
}

/* ============================================================
   Tela sempre ligada durante o treino + retomar depois de fechar
   ============================================================ */

let trava = null;
async function telaLigada(ligar) {
  try {
    if (ligar && "wakeLock" in navigator && !trava) {
      trava = await navigator.wakeLock.request("screen");
      trava.addEventListener("release", () => (trava = null));
    } else if (!ligar && trava) {
      await trava.release();
      trava = null;
    }
  } catch {
    trava = null;
  }
}

document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible" && ler().sessaoAtiva) telaLigada(true);
});

/** Chamado ao abrir o app: volta para o treino/descanso que estava em andamento. */
export function retomarTreino() {
  const sessao = ler().sessaoAtiva;
  if (!sessao) return;
  telaLigada(true);
  if (sessao.fimDescanso && sessao.fimDescanso > Date.now()) abrirDescanso(sessao);
}
