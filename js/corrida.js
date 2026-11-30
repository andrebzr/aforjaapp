// Aba "Corrida": timer de intervalos (bipes + vibração), GPS (distância e ritmo)
// e o check da panturrilha.
import { ler, salvar, isoData, deIso } from "./dados.js";
import { CORRIDA_ETAPAS, CORRIDA_AQUECIMENTO_MIN } from "./plano.js";
import { sessaoDoDia } from "./hoje.js";
import { prepararSom, bipes, vibrar } from "./timer.js";
import { manterTelaLigada } from "./tela.js";
import { faiscasNoBotao } from "./faiscas.js";
import { xpDaCorrida } from "./xp.js";
import { recordesDaNovaCorrida, htmlCartaoRecordes } from "./recordes.js";
import { estadoCorrida, htmlCheckPanturrilha, htmlSinaisAlerta, acaoPanturrilha } from "./panturrilha.js";

const icones = {
  corrida: '<svg viewBox="0 0 24 24"><circle cx="14.5" cy="4.5" r="2"/><path d="M8 21l3-6 3 2 1 4M11 15l1.5-5.5L9 10.5 6.5 13M12.5 9.5l3 3 3.5-1"/></svg>',
  gps: '<svg viewBox="0 0 24 24"><path d="M12 21s-6-5.6-6-11a6 6 0 0 1 12 0c0 5.4-6 11-6 11z"/><circle cx="12" cy="10" r="2.2"/></svg>',
  pausa: '<svg viewBox="0 0 24 24"><path d="M9 5v14M15 5v14"/></svg>',
  play: '<svg viewBox="0 0 24 24"><path d="M7 4.5v15l12-7.5z"/></svg>',
  check: '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
};

const NOME_FASE = {
  aquecimento: "Caminhe",
  correr: "Corra",
  caminhar: "Caminhe",
  desaquecimento: "Caminhe",
  livre: "Corra",
};
const DETALHE_FASE = {
  aquecimento: "Aquecimento",
  correr: "Ritmo leve, dá para conversar",
  caminhar: "Recupere o fôlego",
  desaquecimento: "Desaquecimento",
  livre: "Corrida livre · no seu ritmo",
};

/* ============================================================
   Ajudantes
   ============================================================ */

const numero = (v, casas = 2) => v.toLocaleString("pt-BR", { maximumFractionDigits: casas, minimumFractionDigits: casas });

function relogio(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

function minutosTexto(min) {
  return Number.isInteger(min) ? `${min} min` : `${numero(min, 1)} min`;
}

function montarFases(etapa) {
  const e = CORRIDA_ETAPAS[etapa - 1];
  const fases = [{ tipo: "aquecimento", seg: CORRIDA_AQUECIMENTO_MIN * 60 }];
  for (let b = 1; b <= e.repeticoes; b++) {
    fases.push({ tipo: "correr", seg: e.correr * 60, bloco: b });
    fases.push({ tipo: "caminhar", seg: e.caminhar * 60, bloco: b });
  }
  fases.push({ tipo: "desaquecimento", seg: CORRIDA_AQUECIMENTO_MIN * 60 });
  return fases;
}

const totalMs = (c) => c.fases.reduce((t, f) => t + f.seg * 1000, 0);

/** Tempo de corrida já passado (sem contar pausas). */
function decorrido(c, agora = Date.now()) {
  const ate = c.encerradaEm ?? c.pausadoEm ?? agora;
  return Math.max(0, ate - c.inicio - c.pausaTotal);
}

/** Em qual fase estamos e quanto falta nela. */
function posicao(c, ms) {
  let acumulado = 0;
  for (let k = 0; k < c.fases.length; k++) {
    const dur = c.fases[k].seg * 1000;
    if (ms < acumulado + dur) return { indice: k, restante: acumulado + dur - ms };
    acumulado += dur;
  }
  return { indice: c.fases.length, restante: 0 };
}

function blocosCompletos(c) {
  const ms = decorrido(c);
  let acumulado = 0;
  let blocos = 0;
  for (const f of c.fases) {
    acumulado += f.seg * 1000;
    if (f.tipo === "correr" && ms >= acumulado) blocos++;
  }
  return blocos;
}

function ritmoTexto(distanciaM, tempoMs) {
  if (distanciaM < 50) return "–:–";
  const segPorKm = tempoMs / 1000 / (distanciaM / 1000);
  if (segPorKm > 59 * 60) return "–:–";
  return relogio(segPorKm * 1000);
}

/* ============================================================
   GPS
   ============================================================ */

let vigia = null;
let ultimoPonto = null;
let amostras = []; // { t, d } para a velocidade dos últimos segundos
let ultimoSalvo = 0;

function distanciaEntre(a, b) {
  const R = 6371000;
  const rad = (g) => (g * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLon = rad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

function receberPosicao(pos) {
  const c = ler().corridaAtiva;
  if (!c || c.encerradaEm) return;
  const { latitude, longitude, accuracy } = pos.coords;
  c.gpsEstado = "ok";
  c.precisao = Math.round(accuracy);
  if (c.pausadoEm) {
    ultimoPonto = null; // não conta o caminho feito durante a pausa
    return;
  }
  if (accuracy > 35) return; // ponto impreciso demais

  const ponto = { lat: latitude, lon: longitude, t: pos.timestamp || Date.now() };
  if (ultimoPonto) {
    const d = distanciaEntre(ultimoPonto, ponto);
    const dt = (ponto.t - ultimoPonto.t) / 1000;
    if (dt <= 0) return;
    if (d / dt > 7) {
      ultimoPonto = ponto; // salto de GPS (mais de 25 km/h): ignora
      return;
    }
    if (d < 3) return; // espera andar um pouco para evitar "tremedeira" do GPS
    c.distancia += d;
    amostras.push({ t: ponto.t, d });
    amostras = amostras.filter((a) => ponto.t - a.t <= 30000);
  }
  ultimoPonto = ponto;
  if (Date.now() - ultimoSalvo > 3000) {
    ultimoSalvo = Date.now();
    salvar();
  }
}

function erroGPS(erro) {
  const c = ler().corridaAtiva;
  if (!c) return;
  c.gpsEstado = erro.code === 1 ? "negado" : "erro";
  salvar();
}

function ligarGPS(c) {
  if (!c.usarGPS) {
    c.gpsEstado = "desligado";
    return;
  }
  if (!("geolocation" in navigator)) {
    c.gpsEstado = "indisponivel";
    return;
  }
  if (vigia !== null) return;
  if (c.gpsEstado !== "ok") c.gpsEstado = "aguardando";
  ultimoPonto = null;
  amostras = [];
  vigia = navigator.geolocation.watchPosition(receberPosicao, erroGPS, {
    enableHighAccuracy: true,
    maximumAge: 0,
    timeout: 30000,
  });
}

function desligarGPS() {
  if (vigia !== null) navigator.geolocation.clearWatch(vigia);
  vigia = null;
  ultimoPonto = null;
}

function velocidadeAgora() {
  if (amostras.length < 2) return null;
  const janela = (Date.now() - amostras[0].t) / 1000;
  if (janela < 5) return null;
  const d = amostras.reduce((t, a) => t + a.d, 0);
  return (d / janela) * 3.6;
}

function textoGPS(c) {
  switch (c.gpsEstado) {
    case "ok": return `GPS ±${c.precisao ?? "?"} m`;
    case "aguardando": return "GPS buscando…";
    case "negado": return "GPS sem permissão";
    case "indisponivel": return "Sem GPS";
    case "erro": return "GPS com falha";
    default: return "GPS desligado";
  }
}

/* ============================================================
   Motor do timer (roda 4x por segundo durante a corrida)
   ============================================================ */

let relogioMotor = null;
let ultimaFase = null;
let ultimoSegundoAviso = null;
let ultimaMarca = null; // corrida livre: aviso a cada 5 min

function avisarFase(fase) {
  if (fase.tipo === "correr") {
    bipes([{ freq: 1320, dur: 0.15 }, { freq: 1320, dur: 0.15 }, { freq: 1760, dur: 0.3 }]);
    vibrar([200, 100, 200, 100, 200]);
  } else {
    bipes([{ freq: 660, dur: 0.6 }]);
    vibrar([600]);
  }
}

function tique() {
  const dados = ler();
  const c = dados.corridaAtiva;
  if (!c || c.encerradaEm) return pararMotor();

  const pos = posicao(c, decorrido(c));
  if (c.livre) {
    const marca = Math.floor(decorrido(c) / 300000); // a cada 5 min
    if (!c.pausadoEm && ultimaMarca !== null && marca > ultimaMarca) {
      bipes([{ freq: 1100, dur: 0.15 }, { freq: 1320, dur: 0.25 }]);
      vibrar([150, 80, 150]);
    }
    ultimaMarca = marca;
    atualizarTela(c, pos);
    return;
  }
  if (!c.pausadoEm) {
    if (pos.indice >= c.fases.length) return terminar(dados, true);
    if (ultimaFase !== null && pos.indice !== ultimaFase) avisarFase(c.fases[pos.indice]);
    // Contagem 3, 2, 1 antes de trocar de fase
    const seg = Math.ceil(pos.restante / 1000);
    if (seg <= 3 && seg >= 1 && seg !== ultimoSegundoAviso && pos.indice < c.fases.length - 1) {
      bipes([{ freq: 990, dur: 0.07 }]);
    }
    ultimoSegundoAviso = seg;
  }
  ultimaFase = pos.indice;
  atualizarTela(c, pos);
}

function ligarMotor() {
  const c = ler().corridaAtiva;
  if (!c) return;
  ultimaFase = posicao(c, decorrido(c)).indice;
  ultimoSegundoAviso = null;
  ultimaMarca = c.livre ? Math.floor(decorrido(c) / 300000) : null;
  clearInterval(relogioMotor);
  relogioMotor = setInterval(tique, 250);
  tique();
}

function pararMotor() {
  clearInterval(relogioMotor);
  relogioMotor = null;
}

function terminar(dados, completa) {
  const c = dados.corridaAtiva;
  // Se completou, o tempo é exatamente o total do plano (o relógio pode passar alguns milissegundos).
  c.encerradaEm = completa ? c.inicio + c.pausaTotal + totalMs(c) : c.pausadoEm ?? Date.now();
  c.completa = completa;
  pararMotor();
  desligarGPS();
  manterTelaLigada("corrida", false);
  if (completa) {
    bipes([{ freq: 880, dur: 0.2 }, { freq: 1100, dur: 0.2 }, { freq: 1320, dur: 0.45 }]);
    vibrar([300, 120, 300, 120, 300]);
  }
  salvar();
  window.dispatchEvent(new Event("forja:redesenhar"));
}

/** Atualiza só os números da tela (sem redesenhar tudo). */
function atualizarTela(c, pos) {
  const raiz = document.querySelector(".corrida-ativa");
  if (!raiz) return;
  const fase = c.fases[Math.min(pos.indice, c.fases.length - 1)];
  const proxima = c.fases[pos.indice + 1];
  const etapa = CORRIDA_ETAPAS[c.etapa - 1];
  const ms = decorrido(c);

  raiz.dataset.fase = c.pausadoEm ? "pausa" : fase.tipo;
  const definir = (chave, valor) => {
    const el = raiz.querySelector(`[data-c="${chave}"]`);
    if (el && el.textContent !== valor) el.textContent = valor;
  };
  definir("fase", c.pausadoEm ? "Pausado" : NOME_FASE[fase.tipo]);
  definir("detalhe", c.pausadoEm ? "Toque em Retomar para continuar" : DETALHE_FASE[fase.tipo]);
  if (c.livre) {
    definir("fase", c.pausadoEm ? "Pausado" : NOME_FASE.livre);
    definir("detalhe", c.pausadoEm ? "Toque em Retomar para continuar" : DETALHE_FASE.livre);
    definir("tempo", relogio(ms));
    definir("bloco", `${Math.floor(ms / 60000)} min correndo`);
    definir("proximo", "Bipe a cada 5 min · encerre quando quiser");
    definir("total", "");
  } else {
  definir("tempo", relogio(pos.restante));
  definir("bloco", fase.bloco ? `Bloco ${fase.bloco} de ${etapa.repeticoes}` : fase.tipo === "aquecimento" ? "Antes dos blocos" : "Blocos concluídos!");
  definir("proximo", proxima ? `Depois: ${NOME_FASE[proxima.tipo].toLowerCase()} ${minutosTexto(proxima.seg / 60)}` : "Última fase");
  definir("total", `${relogio(ms)} de ${relogio(totalMs(c))}`);
  }
  definir("dist", c.usarGPS ? `${numero(c.distancia / 1000)} km` : "–");
  definir("ritmo", c.usarGPS ? ritmoTexto(c.distancia, ms) : "–");
  const vel = velocidadeAgora();
  definir("vel", c.usarGPS && vel !== null && !c.pausadoEm ? `${numero(vel, 1)} km/h` : "–");
  definir("gps", textoGPS(c));

  const barra = raiz.querySelector('[data-c="barra"]');
  if (barra) barra.style.width = c.livre ? "100%" : `${Math.min(100, (ms / totalMs(c)) * 100)}%`;
}

/* ============================================================
   Telas
   ============================================================ */

let confirmandoEncerrar = false;
let confirmandoDescartar = false;

function descricaoEtapa(etapa) {
  const e = CORRIDA_ETAPAS[etapa - 1];
  const total = CORRIDA_AQUECIMENTO_MIN * 2 + e.repeticoes * (e.correr + e.caminhar);
  return { e, total };
}

function htmlInicio(dados) {
  const hoje = new Date();
  const estado = estadoCorrida(dados, hoje);
  const { e, total } = descricaoEtapa(estado.etapa);
  const usarGPS = dados.corridaGPS !== false;
  const sessao = sessaoDoDia(dados, hoje);
  const ehDia = ["C1", "C2", "OPC"].includes(sessao.id) && !sessao.feito;

  const etapas = CORRIDA_ETAPAS.map((et, k) => {
    const n = k + 1;
    const classe = n < estado.etapa || estado.completo ? "feita" : n === estado.etapa ? "atual" : "";
    return `<li class="${classe}"><span>Semanas ${et.semanas}</span>${minutosTexto(et.correr)} correndo / ${minutosTexto(et.caminhar)} caminhando · ${et.repeticoes}x</li>`;
  }).join("");

  let situacao = `Corridas nesta semana: <strong>${estado.corridasNaSemana}</strong> de 2.`;
  if (estado.doeuNaSemana) situacao = `A panturrilha doeu nesta semana: ela não conta e você <strong>repete a semana</strong>.`;
  if (estado.completo) situacao = `Você completou as 8 semanas! Continue na etapa 4 ou mantenha o ritmo.`;

  return `
    <header>
      <h1 class="titulo-tela">Corrida</h1>
      <p class="subtitulo">Etapa ${estado.etapa} de ${CORRIDA_ETAPAS.length} · semana ${estado.semanaNaEtapa} de 2</p>
    </header>
    <div class="lista-cartoes">
      ${htmlCheckPanturrilha(dados, hoje)}
      <section class="vidro cartao cartao-destaque">
        <div class="cartao-topo">
          <span class="cartao-icone azul">${icones.corrida}</span>
          <div class="cartao-titulos">
            <p class="rotulo">${ehDia ? "Treino de hoje" : "Corrida intervalada"}</p>
            <h2>Etapa ${estado.etapa} · ~${total} min</h2>
          </div>
        </div>
        <ol class="passos">
          <li><strong>${CORRIDA_AQUECIMENTO_MIN} min</strong> caminhando (aquecimento)</li>
          <li><strong>${e.repeticoes}x</strong> ${minutosTexto(e.correr)} correndo + ${minutosTexto(e.caminhar)} caminhando</li>
          <li><strong>${CORRIDA_AQUECIMENTO_MIN} min</strong> caminhando (desaquecimento)</li>
        </ol>
        <p class="nota">Ritmo leve, ~7 km/h: dá para conversar enquanto corre.</p>
        <button class="opcao-gps${usarGPS ? " ligado" : ""}" data-acao="gps-alternar" aria-pressed="${usarGPS}">
          ${icones.gps}<span><strong>GPS ${usarGPS ? "ligado" : "desligado"}</strong><small>Mede distância e ritmo. A tela fica ligada durante a corrida.</small></span>
        </button>
        <button class="botao botao-serie" data-acao="corrida-comecar">${icones.play}Começar corrida</button>
      </section>
      <section class="vidro cartao">
        <div class="cartao-topo">
          <span class="cartao-icone">${icones.corrida}</span>
          <div class="cartao-titulos"><p class="rotulo">Sem intervalos</p><h2>Corrida livre</h2></div>
        </div>
        <p>Cronômetro e GPS, no seu ritmo, com bipe a cada 5 min. Boa para o sábado e para depois das 8 semanas.</p>
        <button class="botao botao-sec" data-acao="corrida-livre">${icones.play}Começar corrida livre</button>
      </section>
      <section class="vidro cartao">
        <h2>Progresso das etapas</h2>
        <p>${situacao}</p>
        <ol class="etapas">${etapas}</ol>
        <p class="nota">Uma semana conta quando você faz as 2 corridas e a panturrilha não dói em nenhuma. Cada etapa tem 2 semanas.</p>
      </section>
      <details class="vidro cartao detalhes-alerta">
        <summary>Sinais de alerta da panturrilha</summary>
        ${htmlSinaisAlerta("Quando parar")}
      </details>
    </div>`;
}

function htmlAtiva(c) {
  const fase = c.fases[0];
  return `
    <div class="foco corrida-ativa" data-fase="${fase.tipo}">
      <div class="foco-topo">
        <span class="rotulo">Etapa ${c.etapa}</span>
        <span class="chip-gps" data-c="gps">${textoGPS(c)}</span>
      </div>
      <div class="corrida-meio">
        <p class="corrida-fase" data-c="fase">${NOME_FASE[fase.tipo]}</p>
        <p class="corrida-detalhe" data-c="detalhe"></p>
        <p class="corrida-tempo" data-c="tempo">0:00</p>
        <p class="corrida-bloco" data-c="bloco"></p>
        <p class="nota" data-c="proximo"></p>
      </div>
      <div class="corrida-total">
        <div class="progresso"><span data-c="barra" style="width:0%"></span></div>
        <p class="nota" data-c="total"></p>
      </div>
      <div class="corrida-numeros">
        <div><strong data-c="dist">–</strong><span>distância</span></div>
        <div><strong data-c="ritmo">–:–</strong><span>ritmo /km</span></div>
        <div><strong data-c="vel">–</strong><span>agora</span></div>
      </div>
      <div class="foco-baixo">
        ${c.pausadoEm
          ? `<button class="botao botao-serie" data-acao="corrida-retomar">${icones.play}Retomar</button>`
          : `<button class="botao botao-serie botao-sec" data-acao="corrida-pausar">${icones.pausa}Pausar</button>`}
        ${confirmandoEncerrar
          ? `<p class="nota nota-aviso">Encerrar agora? O que você fez até aqui fica salvo.</p>
             <div class="acoes">
               <button class="botao botao-sec" data-acao="corrida-voltar">Continuar</button>
               <button class="botao botao-perigo" data-acao="corrida-encerrar">Encerrar</button>
             </div>`
          : `<button class="botao-link" data-acao="corrida-encerrar">Encerrar corrida</button>`}
      </div>
    </div>`;
}

function htmlFim(c) {
  const ms = decorrido(c);
  const etapa = CORRIDA_ETAPAS[c.etapa - 1];
  // Recordes que esta corrida bate (comparando com as corridas já salvas).
  const recordes = recordesDaNovaCorrida(ler(), {
    distancia: c.usarGPS ? c.distancia : null,
    duracao: ms / 1000,
    livre: c.livre,
    etapa: c.etapa,
    blocos: c.livre ? 0 : blocosCompletos(c),
  });
  return `
    <div class="resumo">
      <header class="resumo-topo">
        <span class="resumo-medalha">${icones.corrida}</span>
        <h1 class="titulo-tela">${c.livre ? "Corrida livre feita!" : c.completa ? "Corrida completa!" : "Corrida encerrada"}</h1>
        <p class="subtitulo">${c.livre ? `${Math.floor(ms / 60000)} min no seu ritmo` : `Etapa ${c.etapa} · ${blocosCompletos(c)} de ${etapa.repeticoes} blocos de corrida`}</p>
        <p class="xp-ganho">+${xpDaCorrida({ completa: c.completa, blocos: blocosCompletos(c), livre: c.livre, duracao: ms / 1000 })} XP</p>
      </header>
      <div class="resumo-numeros">
        <div class="vidro"><strong>${relogio(ms)}</strong><span>tempo</span></div>
        <div class="vidro"><strong>${c.usarGPS ? `${numero(c.distancia / 1000)} km` : "–"}</strong><span>distância</span></div>
        <div class="vidro"><strong>${c.usarGPS ? ritmoTexto(c.distancia, ms) : "–"}</strong><span>ritmo /km</span></div>
      </div>
      <div class="lista-cartoes">
        ${htmlCartaoRecordes(recordes)}
        ${recordes.length ? `<p class="nota resumo-explica">Toque em “Salvar corrida” para guardar ${recordes.length > 1 ? "os recordes" : "o recorde"}.</p>` : ""}
        <section class="vidro cartao">
          <h2>Amanhã: check da panturrilha</h2>
          <p>O app vai perguntar se a panturrilha doeu. A resposta decide se você avança de etapa.</p>
        </section>
        ${c.usarGPS && c.gpsEstado !== "ok" && c.distancia === 0
          ? `<p class="nota nota-aviso">O GPS não conseguiu medir esta corrida (${textoGPS(c).toLowerCase()}).</p>` : ""}
        <div class="acoes"><button class="botao" data-acao="corrida-salvar">Salvar corrida</button></div>
        ${confirmandoDescartar
          ? `<div class="acoes">
               <button class="botao botao-sec" data-acao="corrida-voltar">Voltar</button>
               <button class="botao botao-perigo" data-acao="corrida-descartar">Descartar mesmo</button>
             </div>`
          : `<button class="botao-link" data-acao="corrida-descartar">Descartar esta corrida</button>`}
      </div>
    </div>`;
}

export function htmlCorrida() {
  const dados = ler();
  const c = dados.corridaAtiva;
  if (!c) return htmlInicio(dados);
  if (c.encerradaEm) return htmlFim(c);
  // Preenche os números logo depois de a tela ser colocada na página (antes de aparecer).
  queueMicrotask(() => {
    const atual = ler().corridaAtiva;
    if (atual && !atual.encerradaEm) atualizarTela(atual, posicao(atual, decorrido(atual)));
  });
  return htmlAtiva(c);
}

/* ============================================================
   Ações
   ============================================================ */

function comecar(dados, livre = false) {
  const hoje = new Date();
  const estado = estadoCorrida(dados, hoje);
  const sessao = sessaoDoDia(dados, hoje);
  dados.corridaAtiva = {
    data: isoData(hoje),
    inicio: Date.now(),
    pausadoEm: null,
    pausaTotal: 0,
    encerradaEm: null,
    completa: false,
    etapa: estado.etapa,
    livre,
    fases: livre ? [{ tipo: "livre", seg: 24 * 3600 }] : montarFases(estado.etapa),
    tipo: ["C1", "C2", "OPC"].includes(sessao.id) && !sessao.feito ? sessao.id : "extra",
    usarGPS: dados.corridaGPS !== false,
    gpsEstado: "desligado",
    precisao: null,
    distancia: 0,
  };
  prepararSom();
  avisarFase(dados.corridaAtiva.fases[0]);
  ligarGPS(dados.corridaAtiva);
  manterTelaLigada("corrida", true);
  ligarMotor();
}

function salvarCorrida(dados) {
  const c = dados.corridaAtiva;
  const etapa = CORRIDA_ETAPAS[c.etapa - 1];
  dados.corridas ||= [];
  dados.corridas.push({
    data: c.data,
    inicio: c.inicio,
    etapa: c.etapa,
    duracao: Math.round(decorrido(c) / 1000),
    distancia: c.usarGPS ? Math.round(c.distancia) : null,
    blocos: c.livre ? 0 : blocosCompletos(c),
    blocosPlano: c.livre ? 0 : etapa.repeticoes,
    completa: c.livre ? true : c.completa,
    livre: Boolean(c.livre),
    tipo: c.tipo,
    panturrilha: null,
  });
  if (c.tipo !== "extra" && !dados.feitos[c.data]) dados.feitos[c.data] = c.tipo;
  dados.corridaAtiva = null;
}

export function acaoCorrida(acao, botao) {
  const dados = ler();
  const c = dados.corridaAtiva;

  if (acaoPanturrilha(dados, acao, botao)) {
    salvar();
    return;
  }
  if (acao !== "corrida-encerrar") confirmandoEncerrar = false;
  if (acao !== "corrida-descartar") confirmandoDescartar = false;

  switch (acao) {
    case "gps-alternar":
      dados.corridaGPS = dados.corridaGPS === false;
      break;
    case "corrida-comecar":
    case "corrida-livre":
      comecar(dados, acao === "corrida-livre");
      window.scrollTo(0, 0);
      break;
    case "corrida-pausar":
      c.pausadoEm = Date.now();
      break;
    case "corrida-retomar":
      prepararSom();
      c.pausaTotal += Date.now() - c.pausadoEm;
      c.pausadoEm = null;
      ultimoPonto = null;
      break;
    case "corrida-voltar":
      break;
    case "corrida-encerrar":
      if (!confirmandoEncerrar) {
        confirmandoEncerrar = true;
        return;
      }
      confirmandoEncerrar = false;
      terminar(dados, false);
      return;
    case "corrida-salvar":
      faiscasNoBotao(botao, 30);
      salvarCorrida(dados);
      salvar();
      location.hash = "#hoje";
      return;
    case "corrida-descartar":
      if (!confirmandoDescartar) {
        confirmandoDescartar = true;
        return;
      }
      confirmandoDescartar = false;
      dados.corridaAtiva = null;
      break;
    default:
      return;
  }
  salvar();
}

/** Ao abrir o app: continua a corrida que estava em andamento. */
export function retomarCorrida() {
  const c = ler().corridaAtiva;
  if (!c || c.encerradaEm) return;
  ligarGPS(c);
  manterTelaLigada("corrida", true);
  ligarMotor();
}
