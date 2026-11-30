// Recordes pessoais. Sempre CALCULADOS a partir do que já está registrado
// (treinos e corridas) — nada novo é guardado, então o backup continua igual.
// Recorde = superar a sua melhor marca anterior. A primeira vez é só a base.
import { TREINOS, CORRIDA_ETAPAS } from "./plano.js";
import { isoData, somarDias } from "./dados.js";

/* ============================================================
   Ajudantes
   ============================================================ */

/** Repetições do plano para um exercício (original ou substituto). */
export function repsDoPlano(nome) {
  for (const treino of Object.values(TREINOS)) {
    const p = treino.exercicios.find((x) => x.nome === nome || x.substituto === nome);
    if (p) return p.reps;
  }
  return "10";
}

/** "30 s" → exercício de tempo (prancha). */
export function ehTempo(textoReps) {
  return /^\d+\s*s$/.test(String(textoReps).trim());
}

/**
 * O que conta como marca numa série:
 * - tempo: segundos (prancha)
 * - carga: kg (e as repetições feitas com ela)
 * - reps: repetições, quando não tem carga (ex.: flexão)
 */
export function medidaDaSerie(serie, tempo) {
  if (tempo) return { medida: "tempo", valor: serie.reps };
  if (serie.carga) return { medida: "carga", valor: serie.carga, reps: serie.reps };
  return { medida: "reps", valor: serie.reps };
}

/** É melhor? (no ritmo, menor é melhor) */
function melhor(medida, novo, antigo) {
  return medida === "ritmo" ? novo < antigo : novo > antigo;
}

/** A melhor série de cada medida num exercício. */
function melhoresDasSeries(series, tempo) {
  const m = {};
  for (const s of series) {
    const x = medidaDaSerie(s, tempo);
    const a = m[x.medida];
    if (!a || x.valor > a.valor || (x.valor === a.valor && (x.reps ?? 0) > (a.reps ?? 0))) m[x.medida] = x;
  }
  return m;
}

/** Minutos correndo sem parar numa corrida. */
export function minutosSemParar(c) {
  if (c.livre) return (c.duracao ?? 0) / 60;
  const etapa = CORRIDA_ETAPAS[(c.etapa ?? 1) - 1];
  return (c.blocos ?? 0) >= 1 && etapa ? etapa.correr : 0;
}

/** Marcas de uma corrida: distância (m), minutos sem parar e ritmo médio (s por km). */
function marcasDaCorrida(c) {
  const marcas = {};
  if (c.distancia > 0) marcas.distancia = c.distancia;
  const semParar = minutosSemParar(c);
  if (semParar > 0) marcas.semParar = semParar;
  // Ritmo só vale a partir de 1 km (antes disso o GPS engana).
  if (c.distancia >= 1000 && c.duracao > 0) marcas.ritmo = c.duracao / (c.distancia / 1000);
  return marcas;
}

const porData = (a, b) => (a.data < b.data ? -1 : a.data > b.data ? 1 : (a.inicio ?? 0) - (b.inicio ?? 0));

/* ============================================================
   Cálculo
   ============================================================ */

/**
 * Percorre o histórico em ordem e devolve:
 * - exercicios: { "Agachamento": { carga: { valor, reps, data, recordeEm } , ... } }
 * - corrida:    { distancia: { valor, data, recordeEm }, semParar: …, ritmo: … }
 * - eventos:    cada vez que um recorde foi batido (com a marca antiga e a nova)
 * `data` = quando a marca atual foi feita; `recordeEm` = quando superou uma marca anterior.
 */
export function calcularRecordes(dados) {
  const exercicios = {};
  const corrida = {};
  const eventos = [];

  const treinos = (dados.historico ?? []).map((t, indice) => ({ ...t, indice })).sort(porData);
  for (const t of treinos) {
    for (const e of t.exercicios) {
      if (!e.series?.length) continue;
      const tempo = ehTempo(repsDoPlano(e.nome));
      const marcas = (exercicios[e.nome] ||= {});
      for (const [medida, x] of Object.entries(melhoresDasSeries(e.series, tempo))) {
        const atual = marcas[medida];
        if (!atual) {
          marcas[medida] = { ...x, data: t.data, recordeEm: null };
        } else if (x.valor > atual.valor) {
          eventos.push({ tipo: "exercicio", nome: e.nome, medida, antes: atual, depois: x, data: t.data, indice: t.indice });
          marcas[medida] = { ...x, data: t.data, recordeEm: t.data };
        } else if (x.valor === atual.valor && (x.reps ?? 0) > (atual.reps ?? 0)) {
          atual.reps = x.reps; // mesma carga, mais repetições: atualiza o texto
        }
      }
    }
  }

  const corridas = (dados.corridas ?? []).map((c, indice) => ({ ...c, indice })).sort(porData);
  for (const c of corridas) {
    for (const [medida, valor] of Object.entries(marcasDaCorrida(c))) {
      const atual = corrida[medida];
      if (!atual) {
        corrida[medida] = { valor, data: c.data, recordeEm: null };
      } else if (melhor(medida, valor, atual.valor)) {
        eventos.push({ tipo: "corrida", nome: NOMES_CORRIDA[medida], medida, antes: atual, depois: { valor }, data: c.data, indice: c.indice });
        corrida[medida] = { valor, data: c.data, recordeEm: c.data };
      }
    }
  }

  return { exercicios, corrida, eventos };
}

/** Quantos recordes de musculação já foram batidos (conquista "10 recordes"). */
export function contarRecordes(dados) {
  return calcularRecordes(dados).eventos.filter((e) => e.tipo === "exercicio").length;
}

/** Recordes batidos num treino do histórico (para o resumo pós-treino). */
export function recordesDoTreino(dados, indice) {
  return calcularRecordes(dados).eventos.filter((e) => e.tipo === "exercicio" && e.indice === indice);
}

/** Recordes que uma corrida AINDA NÃO SALVA bateria (para o resumo pós-corrida). */
export function recordesDaNovaCorrida(dados, candidata) {
  const { corrida } = calcularRecordes(dados);
  const novos = [];
  for (const [medida, valor] of Object.entries(marcasDaCorrida(candidata))) {
    const atual = corrida[medida];
    if (atual && melhor(medida, valor, atual.valor)) {
      novos.push({ tipo: "corrida", nome: NOMES_CORRIDA[medida], medida, antes: atual, depois: { valor } });
    }
  }
  return novos;
}

/**
 * Durante o treino: quais séries já feitas bateram recorde.
 * `base` = marcas do exercício ANTES deste treino (calcularRecordes(...).exercicios[nome]).
 * Cada série precisa superar o recorde E as séries anteriores do mesmo treino.
 */
export function seriesRecorde(base, series, tempo) {
  const melhorAqui = {};
  return series.map((s) => {
    const x = medidaDaSerie(s, tempo);
    const antes = base?.[x.medida]?.valor;
    const referencia = Math.max(antes ?? -Infinity, melhorAqui[x.medida] ?? -Infinity);
    melhorAqui[x.medida] = Math.max(melhorAqui[x.medida] ?? -Infinity, x.valor);
    return antes !== undefined && x.valor > referencia;
  });
}

/** A marca principal de um exercício (a que aparece na lista e no treino). */
export function marcaPrincipal(marcas) {
  if (!marcas) return null;
  for (const medida of ["tempo", "carga", "reps"]) {
    if (marcas[medida]) return { medida, ...marcas[medida] };
  }
  return null;
}

/** Recorde feito nos últimos 7 dias? */
export function recordeRecente(marca, agora = new Date()) {
  return Boolean(marca?.recordeEm) && marca.recordeEm >= isoData(somarDias(agora, -6));
}

/* ============================================================
   Textos
   ============================================================ */

export const NOMES_CORRIDA = {
  distancia: "Maior distância",
  semParar: "Mais tempo correndo sem parar",
  ritmo: "Melhor ritmo médio",
};

const num = (v, casas = 2) => v.toLocaleString("pt-BR", { maximumFractionDigits: casas });

function minutosTexto(min) {
  const total = Math.round(min * 60);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return s ? `${m} min ${s} s` : `${m} min`;
}

/** "22,5 kg × 10", "15 reps", "45 s", "3,2 km", "7:30 /km"… */
export function textoMarca(medida, marca) {
  const v = marca.valor;
  switch (medida) {
    case "carga": return `${num(v)} kg${marca.reps ? ` × ${marca.reps}` : ""}`;
    case "reps": return `${v} reps`;
    case "tempo": return `${v} s`;
    case "distancia": return `${num(v / 1000)} km`;
    case "semParar": return minutosTexto(v);
    case "ritmo": {
      const s = Math.round(v);
      return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")} /km`;
    }
    default: return String(v);
  }
}

/** Versão curta, sem as repetições (para "antes → depois"). */
export function textoMarcaCurto(medida, marca) {
  return medida === "carga" ? `${num(marca.valor)} kg` : textoMarca(medida, marca);
}

/* ============================================================
   HTML
   ============================================================ */

export const ICONE_TROFEU = '<svg viewBox="0 0 24 24"><path d="M8 4h8v5a4 4 0 0 1-8 0V4zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 21h8M9 17h6"/></svg>';

/** Cartão dourado "Novos recordes" (usado também no fim da corrida). */
export function htmlCartaoRecordes(recordes) {
  if (!recordes.length) return "";
  const itens = recordes.map((e) => `
    <li>
      <span>${e.nome}</span>
      <span class="recorde-valores">${textoMarcaCurto(e.medida, e.antes)} → <strong>${textoMarcaCurto(e.medida, e.depois)}</strong></span>
    </li>`).join("");
  return `
    <section class="vidro cartao cartao-recorde">
      <div class="cartao-topo">
        <span class="cartao-icone dourado">${ICONE_TROFEU}</span>
        <h2>${recordes.length > 1 ? `${recordes.length} novos recordes!` : "Novo recorde!"}</h2>
      </div>
      <ul class="lista-recordes">${itens}</ul>
    </section>`;
}
