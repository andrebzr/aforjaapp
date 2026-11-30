// Aba "Perfil": rotina dos últimos dias, configurações e exportar/importar dados.
import { ler, salvar, isoData, deIso, somarDias, substituirDados } from "./dados.js";
import { TREINOS, SESSOES, SONO_META, CORRIDA_ETAPAS } from "./plano.js";
import { metaAgua, totalAguaDoDia } from "./hoje.js";
import { prepararSom, bipes, vibrar } from "./timer.js";
import { CONQUISTAS } from "./conquistas.js";

const icones = {
  gota: '<svg viewBox="0 0 24 24"><path d="M12 3s6 6.4 6 11a6 6 0 0 1-12 0c0-4.6 6-11 6-11z"/></svg>',
  som: '<svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4zM16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/></svg>',
  vibrar: '<svg viewBox="0 0 24 24"><rect x="7" y="3" width="10" height="18" rx="2"/><path d="M3 8v8M21 8v8"/></svg>',
  baixar: '<svg viewBox="0 0 24 24"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>',
  subir: '<svg viewBox="0 0 24 24"><path d="M12 20V9M7 14l5-5 5 5M5 4h14"/></svg>',
  calendario: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>',
};

const numero = (v, casas = 2) => v.toLocaleString("pt-BR", { maximumFractionDigits: casas });

/* ============================================================
   Importar: verificar e limpar o arquivo antes de aceitar
   ============================================================ */

const ISO = /^\d{4}-\d{2}-\d{2}$/;
const lista = (v) => (Array.isArray(v) ? v : []);
const objeto = (v) => (v && typeof v === "object" && !Array.isArray(v) ? v : {});
function num(v, min, max) {
  return typeof v === "number" && Number.isFinite(v) && v >= min && v <= max ? v : null;
}

const IDS_CONQUISTAS = new Set(CONQUISTAS.map((c) => c.id));

const NOMES_EXERCICIOS = new Set(
  Object.values(TREINOS).flatMap((t) => t.exercicios.flatMap((e) => [e.nome, e.substituto]))
);

/**
 * Aceita só o que o Forja conhece (datas, números, nomes de exercício do plano).
 * Qualquer outra coisa é descartada. Dá erro se não parecer um backup do Forja.
 */
export function limparImportado(bruto) {
  if (!bruto || typeof bruto !== "object" || bruto.versao !== 1 || !ISO.test(bruto.inicio ?? "")) {
    throw new Error("Este arquivo não parece um backup do Forja.");
  }

  const feitos = {};
  for (const [dia, id] of Object.entries(objeto(bruto.feitos))) {
    if (ISO.test(dia) && Object.hasOwn(SESSOES, id)) feitos[dia] = id;
  }

  const agua = {};
  for (const [dia, toques] of Object.entries(objeto(bruto.agua))) {
    const ml = lista(toques).map((x) => num(x, 1, 5000)).filter((x) => x !== null).slice(0, 100);
    if (ISO.test(dia) && ml.length) agua[dia] = ml;
  }

  const sono = {};
  for (const [dia, horas] of Object.entries(objeto(bruto.sono))) {
    if (ISO.test(dia) && num(horas, 0, 24) !== null) sono[dia] = horas;
  }

  const historico = lista(bruto.historico)
    .filter((t) => t && ISO.test(t.data ?? "") && ["A", "B", "C"].includes(t.treino))
    .map((t) => ({
      data: t.data,
      treino: t.treino,
      inicio: num(t.inicio, 0, 1e15) ?? 0,
      fim: num(t.fim, 0, 1e15) ?? 0,
      nota: typeof t.nota === "string" ? t.nota.slice(0, 1000) : "",
      exercicios: lista(t.exercicios)
        .filter((e) => e && NOMES_EXERCICIOS.has(e.nome))
        .map((e) => ({
          nome: e.nome,
          numSeries: num(e.numSeries, 1, 10) ?? lista(e.series).length,
          series: lista(e.series)
            .map((s) => ({ carga: num(s?.carga, 0, 1000), reps: num(s?.reps, 0, 1000) }))
            .filter((s) => s.reps !== null)
            .slice(0, 20),
        })),
    }));

  const corridas = lista(bruto.corridas)
    .filter((c) => c && ISO.test(c.data ?? ""))
    .map((c) => ({
      data: c.data,
      inicio: num(c.inicio, 0, 1e15) ?? 0,
      etapa: num(c.etapa, 1, CORRIDA_ETAPAS.length) ?? 1,
      duracao: num(c.duracao, 0, 86400) ?? 0,
      distancia: num(c.distancia, 0, 100000),
      blocos: num(c.blocos, 0, 20) ?? 0,
      blocosPlano: num(c.blocosPlano, 0, 20) ?? 0,
      completa: c.completa === true,
      tipo: ["C1", "C2", "OPC", "extra"].includes(c.tipo) ? c.tipo : "extra",
      panturrilha: ["sim", "nao"].includes(c.panturrilha) ? c.panturrilha : null,
      livre: c.livre === true,
    }));

  const config = objeto(bruto.config);
  return {
    versao: 1,
    inicio: bruto.inicio,
    feitos,
    agua,
    sono,
    historico,
    corridas,
    alongamentos: lista(bruto.alongamentos).filter((d) => typeof d === "string" && ISO.test(d)),
    config: {
      som: config.som !== false,
      vibrar: config.vibrar !== false,
      aguaMetaMl: num(config.aguaMetaMl, 1000, 6000) ?? 3000,
    },
    corridaGPS: bruto.corridaGPS !== false,
    rankVisto: num(bruto.rankVisto, 0, 3) ?? 0,
    sequenciaVista: ISO.test(String(bruto.sequenciaVista ?? "")) ? bruto.sequenciaVista : null,
    conquistas: Object.fromEntries(
      Object.entries(objeto(bruto.conquistas)).filter(([id, dia]) => IDS_CONQUISTAS.has(id) && ISO.test(String(dia)))
    ),
    // Nada "em andamento" vem de um backup.
    sessaoAtiva: null,
    corridaAtiva: null,
    alongamentoAtivo: null,
  };
}

let previa = null; // { dados, arquivo } esperando confirmação
let mensagem = null; // { tipo: "ok" | "erro", texto }

function contar(d) {
  return {
    treinos: d.historico.length,
    corridas: d.corridas.length,
    dias: new Set([...Object.keys(d.feitos), ...Object.keys(d.agua), ...Object.keys(d.sono)]).size,
  };
}

/* ============================================================
   Exportar
   ============================================================ */

function exportar() {
  const texto = JSON.stringify(ler(), null, 2);
  const arquivo = new Blob([texto], { type: "application/json" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(arquivo);
  link.download = `forja-backup-${isoData()}.json`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  mensagem = { tipo: "ok", texto: `Backup baixado: ${link.download}. Guarde num lugar seguro (Drive, e-mail…).` };
}

/* ============================================================
   Tela
   ============================================================ */

function cartaoRotina(dados) {
  const hoje = new Date();
  const meta = metaAgua(dados);
  const linhas = [];
  for (let k = 6; k >= 0; k--) {
    const dia = somarDias(hoje, -k);
    const iso = isoData(dia);
    const ml = totalAguaDoDia(dados, iso);
    const horas = dados.sono[iso];
    const nome = k === 0 ? "hoje" : new Intl.DateTimeFormat("pt-BR", { weekday: "short" }).format(dia).replace(".", "");
    const sonoOk = horas !== undefined && horas >= SONO_META.min && horas <= SONO_META.max;
    linhas.push(`
      <div class="rotina-linha">
        <span class="rotina-dia">${nome}</span>
        <div class="progresso azul"><span style="width:${Math.min(100, (ml / meta) * 100)}%"></span></div>
        <span class="rotina-agua${ml >= meta ? " ok" : ""}">${ml ? `${numero(ml / 1000, 1)} L` : "–"}</span>
        <span class="rotina-sono${horas === undefined ? "" : sonoOk ? " ok" : " baixo"}">${horas === undefined ? "–" : `${numero(horas, 1)} h`}</span>
      </div>`);
  }
  return `
    <section class="vidro cartao">
      <h2>Últimos 7 dias</h2>
      <div class="rotina-cabeca"><span></span><span>Água</span><span></span><span>Sono</span></div>
      ${linhas.join("")}
      <p class="nota">Meta: ${numero(meta / 1000)} L de água e ${SONO_META.min}–${SONO_META.max} h de sono (dormir às ${SONO_META.horaDeDormir}).</p>
    </section>`;
}

function botaoAlternar(acao, icone, titulo, descricao, ligado) {
  return `
    <button class="alternar${ligado ? " ligado" : ""}" data-acao="${acao}" aria-pressed="${ligado}">
      ${icone}<span><strong>${titulo}: ${ligado ? "ligado" : "desligado"}</strong><small>${descricao}</small></span>
    </button>`;
}

function cartaoConfiguracoes(dados) {
  const c = dados.config ?? {};
  return `
    <section class="vidro cartao">
      <h2>Configurações</h2>
      <div class="config-linha">
        <span class="config-rotulo">${icones.gota}Meta de água</span>
        <div class="stepper stepper-pequeno">
          <button class="passo" data-acao="meta-menos" aria-label="Diminuir meta">−</button>
          <output>${numero(metaAgua(dados) / 1000)} L</output>
          <button class="passo" data-acao="meta-mais" aria-label="Aumentar meta">+</button>
        </div>
      </div>
      ${botaoAlternar("alternar-som", icones.som, "Som", "Bipes dos timers de descanso, corrida e alongamento.", c.som !== false)}
      ${botaoAlternar("alternar-vibrar", icones.vibrar, "Vibração", "Vibra nas trocas de fase e no fim do descanso.", c.vibrar !== false)}
      <button class="botao botao-sec" data-acao="testar-avisos">Testar som e vibração</button>
    </section>`;
}

function cartaoDados(dados) {
  const n = contar({ historico: dados.historico ?? [], corridas: dados.corridas ?? [], feitos: dados.feitos, agua: dados.agua, sono: dados.sono });
  const inicio = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "long", year: "numeric" }).format(deIso(dados.inicio));

  let importar;
  if (previa) {
    const p = contar(previa.dados);
    importar = `
      <div class="previa">
        <p><strong>${previa.arquivo}</strong></p>
        <p>${p.treinos} treinos · ${p.corridas} corridas · ${p.dias} dias com registros</p>
        <p class="nota nota-aviso">Importar <strong>substitui</strong> tudo o que está neste aparelho agora (${n.treinos} treinos, ${n.corridas} corridas). Treino ou corrida em andamento serão perdidos.</p>
        <div class="acoes">
          <button class="botao botao-sec" data-acao="importar-cancelar">Cancelar</button>
          <button class="botao botao-perigo" data-acao="importar-confirmar">Substituir</button>
        </div>
      </div>`;
  } else {
    importar = `
      <label class="botao botao-sec botao-arquivo">
        ${icones.subir}Importar dados
        <input type="file" accept=".json,application/json" data-campo="importar" hidden>
      </label>`;
  }

  return `
    <section class="vidro cartao">
      <h2>Seus dados</h2>
      <p>Tudo fica salvo <strong>só neste aparelho</strong>. Exporte um backup de vez em quando — e antes de trocar de celular ou limpar o navegador.</p>
      <p class="nota">${icones.calendario} Programa começou em ${inicio} · ${n.treinos} treinos · ${n.corridas} corridas</p>
      ${mensagem ? `<p class="nota ${mensagem.tipo === "ok" ? "nota-ok" : "nota-aviso"}">${mensagem.texto}</p>` : ""}
      <button class="botao" data-acao="exportar">${icones.baixar}Exportar dados</button>
      ${importar}
    </section>`;
}

export function htmlPerfil() {
  const dados = ler();
  return `
    <header>
      <h1 class="titulo-tela">Perfil</h1>
      <p class="subtitulo">Rotina, configurações e backup</p>
    </header>
    <div class="lista-cartoes">
      ${cartaoRotina(dados)}
      ${cartaoConfiguracoes(dados)}
      ${cartaoDados(dados)}
    </div>`;
}

/* ============================================================
   Ações
   ============================================================ */

export function acaoPerfil(acao) {
  const dados = ler();
  dados.config ||= { som: true, vibrar: true, aguaMetaMl: 3000 };
  if (acao !== "exportar") mensagem = null;

  switch (acao) {
    case "meta-menos":
      dados.config.aguaMetaMl = Math.max(1000, metaAgua(dados) - 250);
      break;
    case "meta-mais":
      dados.config.aguaMetaMl = Math.min(6000, metaAgua(dados) + 250);
      break;
    case "alternar-som":
      dados.config.som = dados.config.som === false;
      break;
    case "alternar-vibrar":
      dados.config.vibrar = dados.config.vibrar === false;
      break;
    case "testar-avisos":
      prepararSom();
      bipes([{ freq: 880, dur: 0.2 }, { freq: 1320, dur: 0.3 }]);
      vibrar([200, 100, 200]);
      return;
    case "exportar":
      exportar();
      return;
    case "importar-cancelar":
      previa = null;
      return;
    case "importar-confirmar":
      substituirDados(previa.dados);
      previa = null;
      mensagem = { tipo: "ok", texto: "Dados importados com sucesso!" };
      return;
    default:
      return;
  }
  salvar();
}

/** Arquivo escolhido para importar: lê, verifica e mostra a prévia. */
export async function entradaPerfil(campo) {
  if (campo.dataset.campo !== "importar") return;
  const arquivo = campo.files?.[0];
  campo.value = "";
  if (!arquivo) return;
  try {
    if (arquivo.size > 5 * 1024 * 1024) throw new Error("Arquivo grande demais para ser um backup do Forja.");
    let bruto;
    try {
      bruto = JSON.parse(await arquivo.text());
    } catch {
      throw new Error("Não consegui ler o arquivo. Ele precisa ser o .json exportado pelo Forja.");
    }
    previa = { dados: limparImportado(bruto), arquivo: arquivo.name.replace(/[<>&"']/g, "") };
    mensagem = null;
  } catch (erro) {
    previa = null;
    mensagem = { tipo: "erro", texto: erro.message };
  }
  window.dispatchEvent(new Event("forja:redesenhar"));
}
