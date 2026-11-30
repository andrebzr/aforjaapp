// Aba "Treino": escolher o treino, aquecimento, registrar séries, descanso automático,
// trocar exercício pelo substituto e Modo academia cheia.
import { ler, salvar, isoData, deIso } from "./dados.js";
import { TREINOS, SESSOES, EQUIPAMENTO_SUBSTITUTO, APARELHOS } from "./plano.js";
import { sessaoDoDia, semanaDoPrograma } from "./hoje.js";
import { abrirTanque, fecharTanque, prepararSom, vibrar, bipes } from "./timer.js";
import { faiscasNoBotao, CORES_RECORDE } from "./faiscas.js";
import {
  calcularRecordes, seriesRecorde, marcaPrincipal, recordesDoTreino, textoMarca, textoMarcaCurto, medidaDaSerie,
  htmlCartaoRecordes,
} from "./recordes.js";
import { xpDoTreino } from "./xp.js";
import { abrirDicas, temDicas, fecharDicas } from "./execucao.js";
import { manterTelaLigada } from "./tela.js";

const AQUECIMENTO_SEGUNDOS = 5 * 60;

const icones = {
  check: '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  fogo: '<svg viewBox="0 0 24 24"><path d="M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2.4 1.2-3.8 2.4-5 .3 1.6 1 2.5 2 3 0-3 .6-5.6.6-8z"/></svg>',
  foco: '<svg viewBox="0 0 24 24"><path d="M4 9V5a1 1 0 0 1 1-1h4M15 4h4a1 1 0 0 1 1 1v4M20 15v4a1 1 0 0 1-1 1h-4M9 20H5a1 1 0 0 1-1-1v-4"/><circle cx="12" cy="12" r="2.5"/></svg>',
  fechar: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  ajuda: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M9.6 9.3a2.5 2.5 0 0 1 4.8.9c0 1.7-2.4 2.2-2.4 3.6M12 17h.01"/></svg>',
  trocar: '<svg viewBox="0 0 24 24"><path d="M7 7h11l-3-3M17 17H6l3 3"/></svg>',
  nota: '<svg viewBox="0 0 24 24"><path d="M5 4h10l4 4v12H5zM14 4v5h5M8 13h8M8 17h5"/></svg>',
  pessoas: '<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3"/><circle cx="17" cy="9" r="2.3"/><path d="M3.5 19c.8-3 3-4.5 5.5-4.5s4.7 1.5 5.5 4.5M15 14.6c2.3-.2 4.4 1 5 4.4"/></svg>',
  anterior: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',
  proximo: '<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>',
  trofeu: '<svg viewBox="0 0 24 24"><path d="M8 4h8v5a4 4 0 0 1-8 0V4zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 21h8M9 17h6"/></svg>',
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
/** Dois halteres (um em cada mão)? Aí a carga é "cada halter". */
function usaDoisHalteres(equipamento) {
  return /halteres/i.test(equipamento);
}
function numeroOuNada(valor) {
  const n = parseFloat(String(valor ?? "").replace(",", "."));
  return Number.isFinite(n) && n > 0 ? n : null;
}
const numero = (v) => v.toLocaleString("pt-BR", { maximumFractionDigits: 2 });

/** Texto digitado pela pessoa, seguro para colocar no HTML. */
function escapar(texto) {
  return String(texto ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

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

/** Marcas (recordes) de um exercício, sem contar o treino em andamento. */
function marcasAntes(dados, nome) {
  return calcularRecordes(dados).exercicios[nome];
}

function rascunhoInicial(dados, nome, reps) {
  return { carga: ultimaVez(dados, nome)?.series[0]?.carga ?? "", reps: alvo(reps) };
}

/**
 * O exercício como está sendo feito agora: o original ou, se foi trocado, o substituto.
 * `alternativa` é o outro (para o botão de trocar).
 */
function exercicio(sessao, i) {
  const p = TREINOS[sessao.treino].exercicios[i];
  if (!sessao.exercicios[i].trocado) {
    return { ...p, alternativa: p.substituto, equipAlternativa: EQUIPAMENTO_SUBSTITUTO[p.substituto] ?? "" };
  }
  return {
    ...p,
    nome: p.substituto,
    equipamento: EQUIPAMENTO_SUBSTITUTO[p.substituto] ?? p.equipamento,
    alternativa: p.nome,
    equipAlternativa: p.equipamento,
    trocadoDe: p.nome,
  };
}

function completo(sessao, i) {
  const e = sessao.exercicios[i];
  return e.series.length >= e.numSeries;
}

function seriesFaltando(sessao) {
  return sessao.exercicios.reduce((total, e) => total + Math.max(0, e.numSeries - e.series.length), 0);
}

/* ---------- Modo academia cheia ---------- */

/** Opções de equipamento ("Polia ou halter" → [["Polia"], ["Halteres"]]). */
function aparelhosNecessarios(equipamento) {
  return equipamento
    .split(/\s+ou\s+/i)
    .map((opcao) => APARELHOS.filter(([, re]) => re.test(opcao)).map(([nome]) => nome));
}

/** Ocupado = todas as opções de equipamento precisam de algum aparelho ocupado. */
function equipamentoOcupado(equipamento, ocupados) {
  if (!ocupados?.length) return false;
  return aparelhosNecessarios(equipamento).every((opcao) => opcao.some((a) => ocupados.includes(a)));
}

function estaBloqueado(sessao, i) {
  return Boolean(sessao.cheia) && equipamentoOcupado(exercicio(sessao, i).equipamento, sessao.ocupados);
}

/** Ordem de exibição. Na academia cheia: livres primeiro, depois ocupados, por fim os completos. */
function ordem(sessao) {
  const indices = sessao.exercicios.map((_, i) => i);
  if (!sessao.cheia) return indices;
  const grupo = (i) => (completo(sessao, i) ? 2 : estaBloqueado(sessao, i) ? 1 : 0);
  return indices.sort((a, b) => grupo(a) - grupo(b) || a - b);
}

/** Próximo exercício com série faltando (prefere os que estão com aparelho livre). */
function proximoIncompleto(sessao, de) {
  const n = sessao.exercicios.length;
  const candidatos = [];
  for (let k = 1; k <= n; k++) {
    const j = (de + k) % n;
    if (!completo(sessao, j)) candidatos.push(j);
  }
  if (!candidatos.length) return -1;
  return candidatos.find((j) => !estaBloqueado(sessao, j)) ?? candidatos[0];
}

/** Aparelhos usados neste treino (originais e substitutos). */
function aparelhosDoTreino(letra) {
  const textos = TREINOS[letra].exercicios.flatMap((p) => [p.equipamento, EQUIPAMENTO_SUBSTITUTO[p.substituto] ?? ""]);
  return APARELHOS.map(([nome]) => nome).filter((nome) =>
    textos.some((t) => aparelhosNecessarios(t).some((op) => op.includes(nome)))
  );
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
   Pedaços reaproveitados (lista e Modo foco)
   ============================================================ */

function botaoDicas(p, i) {
  if (!temDicas(p.nome)) return "";
  return `<button class="botao-dicas" data-acao="dicas" data-i="${i}">${icones.ajuda}Como executar</button>`;
}

/** Aviso de aparelho ocupado + botão de trocar pelo substituto (só antes da 1ª série). */
function htmlTroca(sessao, p, i) {
  const e = sessao.exercicios[i];
  const bloqueado = estaBloqueado(sessao, i);
  const alternativaLivre = !equipamentoOcupado(p.equipAlternativa, sessao.ocupados);

  let aviso = "";
  if (bloqueado) {
    aviso = alternativaLivre && !e.series.length
      ? `<p class="nota nota-aviso">Aparelho ocupado. O substituto está livre:</p>`
      : `<p class="nota nota-aviso">Aparelho ocupado. Faça outro exercício e volte depois.</p>`;
  }

  if (e.series.length) return aviso;
  const destaque = bloqueado && alternativaLivre;
  const rotulo = p.trocadoDe ? `Voltar para ${p.alternativa}` : `Trocar por ${p.alternativa}`;
  return `${aviso}
    <button class="botao-trocar${destaque ? " destaque" : ""}" data-acao="trocar" data-i="${i}">${icones.trocar}<span>${rotulo}</span></button>`;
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
  const recorde = marcaPrincipal(marcasAntes(dados, p.nome));
  if (recorde) {
    html += `<p class="nota nota-recorde">${icones.trofeu}Seu recorde: <strong>${textoMarca(recorde.medida, recorde)}</strong></p>`;
  }
  const bateuTudo = ultima.series.length >= 2 && ultima.series.every((s) => s.reps >= alvo(p.reps));
  if (bateuTudo && !tempo) {
    html += `<p class="nota nota-ok">Você completou todas as repetições da última vez: tente subir um pouco a carga.</p>`;
  }
  return html;
}

/** Séries já feitas. As que bateram recorde ganham o selo dourado. */
function htmlSeriesFeitas(dados, e, tempo) {
  if (!e.series.length) return "";
  const recordes = seriesRecorde(marcasAntes(dados, e.nome), e.series, tempo);
  return `<ol class="series-feitas">${e.series
    .map((s, k) => recordes[k]
      ? `<li class="recorde"><span>${k + 1}ª</span>${textoSerie(s, tempo)}<em>${icones.trofeu}Recorde!</em></li>`
      : `<li><span>${k + 1}ª</span>${textoSerie(s, tempo)}</li>`)
    .join("")}</ol>`;
}

/** Campos de carga e repetições + botão "Concluir série". */
function htmlEditor(p, e, i) {
  const r = e.rascunho;
  const tempo = ehTempo(p.reps);
  return `
      <div class="editor">
        <div class="campo">
          <label for="carga-${i}">Carga (kg)${usaDoisHalteres(p.equipamento) ? " <small>cada halter</small>" : ""}</label>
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

/* ============================================================
   Tela com treino em andamento
   ============================================================ */

let confirmando = null; // "concluir" | "cancelar" | null

function cartaoAquecimento(sessao) {
  const primeiro = exercicio(sessao, ordem(sessao)[0]).nome;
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

function cartaoAcademiaCheia(sessao) {
  const chips = aparelhosDoTreino(sessao.treino)
    .map((nome) => {
      const ocupado = sessao.ocupados?.includes(nome);
      return `<button class="chip${ocupado ? " ocupado" : ""}" data-acao="ocupado" data-aparelho="${nome}" aria-pressed="${ocupado}">${nome}</button>`;
    })
    .join("");
  return `
    <section class="vidro cartao cartao-cheia">
      <div class="cartao-topo">
        <span class="cartao-icone dourado">${icones.pessoas}</span>
        <div class="cartao-titulos"><p class="rotulo">Modo academia cheia</p><h2>O que está ocupado?</h2></div>
      </div>
      <p>Toque nos aparelhos ocupados. Os exercícios livres sobem na fila.</p>
      <div class="chips">${chips}</div>
      <button class="botao-link" data-acao="cheia">Desligar modo academia cheia</button>
    </section>`;
}

function cartaoNotas(dados, sessao) {
  const anterior = [...dados.historico].reverse().find((t) => t.treino === sessao.treino && t.nota);
  return `
    <section class="vidro cartao">
      <div class="cartao-topo">
        <span class="cartao-icone roxo">${icones.nota}</span>
        <h2>Notas do treino</h2>
      </div>
      ${anterior ? `<p class="nota">Último treino ${sessao.treino}: “${escapar(anterior.nota)}”</p>` : ""}
      <textarea class="campo-nota" data-campo="nota" rows="3" aria-label="Notas do treino"
        placeholder="Ex.: banco na altura 3, ombro incomodou no supino…">${escapar(sessao.nota)}</textarea>
    </section>`;
}

function cartaoExercicio(dados, sessao, i, posicao) {
  const p = exercicio(sessao, i);
  const e = sessao.exercicios[i];
  const feito = completo(sessao, i);
  const tempo = ehTempo(p.reps);
  const meta = `${e.numSeries}x${p.reps} · descanso ${p.descanso} s`;
  const bloqueado = estaBloqueado(sessao, i);

  if (i !== sessao.atual) {
    const selo = !feito && bloqueado ? `<span class="selo selo-aviso">Ocupado</span>` : "";
    return `
      <button class="vidro exercicio fechado${feito ? " completo" : ""}${!feito && bloqueado ? " bloqueado" : ""}" data-acao="abrir" data-i="${i}">
        <span class="ex-numero">${feito ? icones.check : posicao}</span>
        <span class="ex-info"><strong>${p.nome}</strong><small>${p.trocadoDe ? `no lugar de ${p.trocadoDe} · ` : ""}${meta}</small></span>
        ${selo || `<span class="ex-conta">${e.series.length}/${e.numSeries}</span>`}
      </button>`;
  }

  return `
    <section class="vidro cartao exercicio aberto">
      <div class="ex-cabeca">
        <span class="ex-numero">${posicao}</span>
        <div class="cartao-titulos">
          <h2>${p.nome}</h2>
          <p class="nota">${p.trocadoDe ? `No lugar de ${p.trocadoDe} · ` : ""}${p.equipamento} · ${meta}</p>
        </div>
      </div>
      ${botaoDicas(p, i)}
      ${htmlTroca(sessao, p, i)}
      ${htmlHistorico(dados, p)}
      ${htmlSeriesFeitas(dados, e, tempo)}
      ${feito ? `<p class="nota nota-ok">Exercício completo!</p>` : `<p class="ex-serie">Série ${e.series.length + 1} de ${e.numSeries}</p>${htmlEditor(p, e, i)}`}
      ${e.series.length ? `<button class="botao-link" data-acao="desfazer-serie" data-i="${i}">Desfazer última série</button>` : ""}
    </section>`;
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

  const lista = ordem(sessao).map((i, k) => cartaoExercicio(dados, sessao, i, k + 1)).join("");

  return `
    <header>
      <p class="rotulo">Treino em andamento</p>
      <h1 class="titulo-tela">${info.titulo}</h1>
      <p class="subtitulo">${info.detalhe} · ${faltam ? `faltam ${faltam} séries` : "todas as séries feitas!"}</p>
      <div class="acoes acoes-topo">
        <button class="botao botao-sec botao-foco" data-acao="foco-entrar">${icones.foco}Modo foco</button>
        ${sessao.cheia ? "" : `<button class="botao botao-sec botao-foco" data-acao="cheia">${icones.pessoas}Academia cheia</button>`}
      </div>
    </header>
    <div class="lista-cartoes">
      ${outroDia ? `<section class="vidro cartao"><p class="nota nota-aviso">Este treino foi começado ${dataTexto} e não foi concluído.</p></section>` : ""}
      ${sessao.cheia ? cartaoAcademiaCheia(sessao) : ""}
      ${sessao.aquecimento ? cartaoAquecimento(sessao) : ""}
      <p class="dica">Termine cada série sentindo que ainda faria mais 2 repetições.</p>
      ${lista}
      ${cartaoNotas(dados, sessao)}
      <section class="rodape-treino">${rodape}</section>
    </div>`;
}

/* ============================================================
   Modo foco: tela cheia só com o exercício atual
   ============================================================ */

function htmlFoco(dados, sessao) {
  const lista = ordem(sessao);
  const total = lista.length;
  const i = sessao.atual;
  const p = exercicio(sessao, i);
  const e = sessao.exercicios[i];
  const tempo = ehTempo(p.reps);
  const feito = completo(sessao, i);
  const faltam = seriesFaltando(sessao);
  const feitos = sessao.exercicios.filter((_, k) => completo(sessao, k)).length;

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

  const meio = feito
    ? `<p class="foco-serie completo">Exercício completo!</p>`
    : `<p class="foco-serie">Série <strong>${e.series.length + 1}</strong> de ${e.numSeries}</p>`;

  return `
    <div class="foco">
      ${topo}
      <div class="foco-meio">
        <p class="rotulo">Exercício ${lista.indexOf(i) + 1} de ${total}</p>
        <h1 class="foco-nome">${p.nome}</h1>
        <p class="foco-info">${p.trocadoDe ? `No lugar de ${p.trocadoDe} · ` : ""}${p.equipamento} · ${e.numSeries}x${p.reps} · descanso ${p.descanso} s</p>
        <div class="foco-botoes">${botaoDicas(p, i)}${htmlTroca(sessao, p, i)}</div>
        ${meio}
        ${htmlHistorico(dados, p)}
        ${htmlSeriesFeitas(dados, e, tempo)}
      </div>
      <div class="foco-baixo">
        ${feito ? `<button class="botao botao-serie" data-acao="foco-proximo">Próximo exercício</button>` : htmlEditor(p, e, i)}
        <div class="foco-navegar">
          <button class="botao botao-sec" data-acao="foco-anterior" aria-label="Exercício anterior">${icones.anterior}Anterior</button>
          <button class="botao botao-sec" data-acao="foco-proximo" aria-label="Próximo exercício">Próximo${icones.proximo}</button>
        </div>
        ${e.series.length ? `<button class="botao-link" data-acao="desfazer-serie" data-i="${i}">Desfazer última série</button>` : ""}
      </div>
    </div>`;
}

/* ============================================================
   Resumo pós-treino
   ============================================================ */

let resumoIndice = null; // posição no histórico do treino que acabou de ser concluído

/** Texto de repetições do plano para um exercício (original ou substituto). */
function repsDoPlano(letra, nome) {
  const p = TREINOS[letra].exercicios.find((x) => x.nome === nome || x.substituto === nome);
  return p?.reps ?? "10";
}

/** Última vez ANTES de um treino do histórico (para comparar). */
function ultimaVezAntes(dados, nome, limite) {
  for (let k = limite - 1; k >= 0; k--) {
    const ex = dados.historico[k].exercicios.find((e) => e.nome === nome && e.series.length);
    if (ex) return ex.series;
  }
  return null;
}

const maiorCarga = (series) => Math.max(0, ...series.map((s) => s.carga ?? 0));
const somaReps = (series) => series.reduce((t, s) => t + s.reps, 0);

/** Números do treino: tempo, volume, séries, o que melhorou e onde subir a carga. */
export function calcularResumo(dados, indice) {
  const treino = dados.historico[indice];
  const resumo = {
    minutos: Math.max(1, Math.round((treino.fim - treino.inicio) / 60000)),
    volume: 0,
    series: 0,
    seriesPlano: 0,
    melhorias: [],
    primeiraVez: [],
    subirCarga: [],
    recordes: recordesDoTreino(dados, indice),
  };

  for (const ex of treino.exercicios) {
    const reps = repsDoPlano(treino.treino, ex.nome);
    const tempo = ehTempo(reps);
    resumo.series += ex.series.length;
    resumo.seriesPlano += ex.numSeries ?? ex.series.length;
    if (!ex.series.length) continue;
    if (!tempo) resumo.volume += ex.series.reduce((t, s) => t + (s.carga ?? 0) * s.reps, 0);

    const antes = ultimaVezAntes(dados, ex.nome, indice);
    if (!antes) {
      resumo.primeiraVez.push(ex.nome);
    } else {
      const [cargaAntes, cargaAgora] = [maiorCarga(antes), maiorCarga(ex.series)];
      const [repsAntes, repsAgora] = [somaReps(antes), somaReps(ex.series)];
      if (cargaAgora > cargaAntes) {
        resumo.melhorias.push(`${ex.nome}: ${numero(cargaAntes)} → <strong>${numero(cargaAgora)} kg</strong>`);
      } else if (cargaAgora === cargaAntes && repsAgora > repsAntes) {
        const unidade = tempo ? "segundos" : "repetições";
        resumo.melhorias.push(`${ex.nome}: <strong>+${repsAgora - repsAntes} ${unidade}</strong> no total`);
      }
    }

    const bateuTudo = ex.series.length >= 2 && ex.series.every((s) => s.reps >= alvo(reps));
    if (bateuTudo && !tempo) resumo.subirCarga.push(ex.nome);
  }
  return resumo;
}

function htmlResumo(dados, indice) {
  const treino = dados.historico[indice];
  const info = SESSOES[treino.treino];
  const r = calcularResumo(dados, indice);
  const tempoTexto = r.minutos >= 60 ? `${Math.floor(r.minutos / 60)} h ${r.minutos % 60} min` : `${r.minutos} min`;

  const lista = (itens) => `<ul class="resumo-lista">${itens.map((t) => `<li>${t}</li>`).join("")}</ul>`;

  let melhorou;
  if (r.melhorias.length) {
    melhorou = lista(r.melhorias);
  } else if (r.primeiraVez.length === treino.exercicios.filter((e) => e.series.length).length) {
    melhorou = `<p>Primeiro treino ${treino.treino} registrado! Agora o app tem a sua base para comparar da próxima vez.</p>`;
  } else {
    melhorou = `<p>Mesmo nível da última vez. Constância também é evolução.</p>`;
  }

  return `
    <div class="resumo">
      <header class="resumo-topo">
        <span class="resumo-medalha">${icones.fogo}</span>
        <h1 class="titulo-tela">Treino concluído!</h1>
        <p class="subtitulo">${info.titulo} · ${info.detalhe}</p>
        <p class="xp-ganho">+${xpDoTreino(treino)} XP</p>
      </header>
      <div class="resumo-numeros">
        <div class="vidro"><strong>${tempoTexto}</strong><span>tempo</span></div>
        <div class="vidro"><strong>${numero(r.volume)} kg</strong><span>volume</span></div>
        <div class="vidro"><strong>${r.series}/${r.seriesPlano}</strong><span>séries</span></div>
      </div>
      <div class="lista-cartoes">
        ${htmlCartaoRecordes(r.recordes)}
        <section class="vidro cartao cartao-destaque">
          <h2>O que melhorou</h2>
          ${melhorou}
        </section>
        ${r.subirCarga.length ? `
        <section class="vidro cartao">
          <h2>Próxima vez: suba a carga</h2>
          <p>Você fez todas as repetições em:</p>
          ${lista(r.subirCarga)}
        </section>` : ""}
        ${treino.nota ? `
        <section class="vidro cartao">
          <h2>Sua nota</h2>
          <p>“${escapar(treino.nota)}”</p>
        </section>` : ""}
        <p class="nota resumo-explica">Volume = soma de carga × repetições de todas as séries (sem contar exercícios de tempo).</p>
        <div class="acoes"><button class="botao" data-acao="resumo-fechar">Ir para Hoje</button></div>
      </div>
    </div>`;
}

export function htmlTreino() {
  const dados = ler();
  const sessao = dados.sessaoAtiva;
  if (!sessao && resumoIndice !== null && dados.historico[resumoIndice]) return htmlResumo(dados, resumoIndice);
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
    cheia: false,
    ocupados: [],
    exercicios: TREINOS[letra].exercicios.map((p) => ({
      nome: p.nome,
      numSeries: semana <= 2 ? 2 : p.series,
      trocado: false,
      series: [],
      rascunho: rascunhoInicial(dados, p.nome, p.reps),
    })),
  };
  telaLigada(true);
}

function abrirDescanso(sessao) {
  abrirTanque({
    fim: sessao.fimDescanso,
    total: sessao.descansoTotal,
    titulo: "Descanso",
    proximo: `Próximo: ${sessao.descansoProximo}`,
    destaque: sessao.descansoDestaque,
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

function concluirSerie(dados, sessao, i, botao) {
  prepararSom();

  const p = exercicio(sessao, i);
  const e = sessao.exercicios[i];
  const tempo = ehTempo(p.reps);
  e.series.push({ carga: numeroOuNada(e.rascunho.carga), reps: parseInt(e.rascunho.reps, 10) || alvo(p.reps) });
  sessao.aquecimento = false;

  // Bateu recorde? Faíscas douradas, vibração e bipe de comemoração.
  const bateuRecorde = seriesRecorde(marcasAntes(dados, p.nome), e.series, tempo).at(-1);
  if (bateuRecorde) {
    const serie = medidaDaSerie(e.series.at(-1), tempo);
    sessao.descansoDestaque = `Novo recorde · ${textoMarcaCurto(serie.medida, serie)}`;
    faiscasNoBotao(botao, 56, CORES_RECORDE);
    vibrar([50, 40, 50, 40, 160]);
    bipes([{ freq: 990, dur: 0.1 }, { freq: 1320, dur: 0.25 }]);
  } else {
    sessao.descansoDestaque = null;
    faiscasNoBotao(botao);
    vibrar(30);
  }

  let proximo = null;
  if (e.series.length < e.numSeries) {
    proximo = `${p.nome} · série ${e.series.length + 1} de ${e.numSeries}`;
  } else {
    const j = proximoIncompleto(sessao, i);
    if (j !== -1) {
      sessao.atual = j;
      proximo = `${exercicio(sessao, j).nome} · série ${sessao.exercicios[j].series.length + 1}`;
    }
  }

  if (proximo) {
    sessao.fimDescanso = Date.now() + p.descanso * 1000;
    sessao.descansoTotal = p.descanso;
    sessao.descansoProximo = proximo;
    abrirDescanso(sessao);
  }
}

/** Troca pelo substituto (ou volta para o original). Só antes da primeira série. */
function trocar(dados, sessao, i) {
  const e = sessao.exercicios[i];
  if (e.series.length) return;
  e.trocado = !e.trocado;
  const p = exercicio(sessao, i);
  e.nome = p.nome;
  e.rascunho = rascunhoInicial(dados, p.nome, p.reps);
  sessao.atual = i;
}

/** Se o exercício atual ficou com aparelho ocupado, pula para um livre. */
function fugirDoOcupado(sessao) {
  const i = sessao.atual;
  if (!estaBloqueado(sessao, i) || sessao.exercicios[i].series.length) return;
  const j = proximoIncompleto(sessao, i);
  if (j !== -1 && !estaBloqueado(sessao, j)) sessao.atual = j;
}

function terminarTreino(dados, guardar) {
  const sessao = dados.sessaoAtiva;
  if (guardar) {
    dados.historico.push({
      data: sessao.data,
      treino: sessao.treino,
      inicio: sessao.inicio,
      fim: Date.now(),
      nota: sessao.nota?.trim() || "",
      exercicios: sessao.exercicios.map((e) => ({ nome: e.nome, numSeries: e.numSeries, series: e.series })),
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
  const passoReps = e && ehTempo(exercicio(sessao, i).reps) ? 5 : 1;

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
      abrirDicas(exercicio(sessao, i).nome);
      return;
    case "trocar":
      trocar(dados, sessao, i);
      break;
    case "cheia":
      sessao.cheia = !sessao.cheia;
      if (sessao.cheia) fugirDoOcupado(sessao);
      break;
    case "ocupado": {
      const nome = botao.dataset.aparelho;
      sessao.ocupados ||= [];
      sessao.ocupados = sessao.ocupados.includes(nome)
        ? sessao.ocupados.filter((a) => a !== nome)
        : [...sessao.ocupados, nome];
      fugirDoOcupado(sessao);
      break;
    }
    case "foco-entrar":
      sessao.foco = true;
      window.scrollTo(0, 0);
      break;
    case "foco-sair":
      sessao.foco = false;
      break;
    case "foco-anterior":
    case "foco-proximo": {
      const lista = ordem(sessao);
      const n = lista.length;
      const pos = lista.indexOf(sessao.atual);
      sessao.atual = lista[(pos + (acao === "foco-proximo" ? 1 : n - 1)) % n];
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
      concluirSerie(dados, sessao, i, botao);
      break;
    case "desfazer-serie":
      e.series.pop();
      sessao.atual = i;
      break;
    case "voltar":
      break;
    case "concluir-treino": {
      if (seriesFaltando(sessao) > 0 && confirmando !== "concluir") {
        confirmando = "concluir";
        return;
      }
      confirmando = null;
      const guardar = sessao.exercicios.some((x) => x.series.length);
      terminarTreino(dados, guardar);
      salvar();
      if (!guardar) {
        location.hash = "#hoje";
        return;
      }
      // Mostra o resumo, com faíscas saindo da medalha.
      resumoIndice = dados.historico.length - 1;
      window.scrollTo(0, 0);
      setTimeout(() => {
        const medalha = document.querySelector(".resumo-medalha");
        const teveRecorde = Boolean(document.querySelector(".cartao-recorde"));
        if (medalha) faiscasNoBotao(medalha, teveRecorde ? 56 : 40, teveRecorde ? CORES_RECORDE : undefined);
        vibrar([60, 40, 120]);
      }, 80);
      return;
    }
    case "resumo-fechar":
      resumoIndice = null;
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
  if (sessao && campo.dataset.campo === "nota") {
    sessao.nota = campo.value.slice(0, 1000);
    salvar();
    return;
  }
  const e = sessao?.exercicios[Number(campo.dataset.i)];
  if (!e) return;
  e.rascunho[campo.dataset.campo] = campo.value.replace(/[^\d.,]/g, "");
  salvar();
}

/* ============================================================
   Tela sempre ligada durante o treino + retomar depois de fechar
   ============================================================ */

function telaLigada(ligar) {
  manterTelaLigada("treino", ligar);
}

/** Chamado ao abrir o app: volta para o treino/descanso que estava em andamento. */
export function retomarTreino() {
  const sessao = ler().sessaoAtiva;
  if (!sessao) return;
  telaLigada(true);
  if (sessao.fimDescanso && sessao.fimDescanso > Date.now()) abrirDescanso(sessao);
}
