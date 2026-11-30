// Dados salvos no próprio aparelho (localStorage) + ajudantes de data.

const CHAVE = "forja-dados";

/* ---------- Datas (sempre no fuso do aparelho) ---------- */

/** Data no formato "2026-11-28". */
export function isoData(data = new Date()) {
  const a = data.getFullYear();
  const m = String(data.getMonth() + 1).padStart(2, "0");
  const d = String(data.getDate()).padStart(2, "0");
  return `${a}-${m}-${d}`;
}

/** Converte "2026-11-28" de volta para data. */
export function deIso(texto) {
  const [a, m, d] = texto.split("-").map(Number);
  return new Date(a, m - 1, d);
}

export function somarDias(data, dias) {
  const nova = new Date(data.getFullYear(), data.getMonth(), data.getDate());
  nova.setDate(nova.getDate() + dias);
  return nova;
}

/** Dia da semana com segunda = 0 … domingo = 6. */
export function diaDaSemana(data) {
  return (data.getDay() + 6) % 7;
}

export function segundaDaSemana(data) {
  return somarDias(data, -diaDaSemana(data));
}

/* ---------- Leitura e gravação ---------- */

function dadosNovos() {
  return {
    versao: 1,
    inicio: isoData(), // dia em que o app foi aberto pela primeira vez
    feitos: {},        // "2026-11-30": "A"  (sessão concluída no dia)
    agua: {},          // "2026-11-30": [250, 500]  (cada toque)
    sono: {},          // "2026-11-30": 7.5  (horas dormidas na noite anterior)
    historico: [],     // treinos de musculação concluídos: { data, treino, inicio, fim, exercicios }
    sessaoAtiva: null, // treino em andamento (para continuar se o app fechar)
    corridas: [],      // corridas concluídas: { data, etapa, duracao, distancia, ..., panturrilha }
    corridaAtiva: null, // corrida em andamento
    alongamentos: [],   // dias em que fez o alongamento guiado: ["2026-11-29", …]
    alongamentoAtivo: null,
    config: { som: true, vibrar: true, aguaMetaMl: 3000 },
    rankVisto: 0, // último rank comemorado
    sequenciaVista: null, // último dia em que a chama da sequência acendeu (animação)
  };
}

/** Troca TODOS os dados pelos novos (usado ao importar um backup). */
export function substituirDados(novos) {
  dados = { ...dadosNovos(), ...novos };
  salvar();
}

let dados = null;

export function ler() {
  if (dados) return dados;
  let salvos = null;
  try {
    salvos = JSON.parse(localStorage.getItem(CHAVE));
  } catch {
    salvos = null;
  }
  dados = { ...dadosNovos(), ...(salvos || {}) };
  if (!salvos) salvar();
  return dados;
}

export function salvar() {
  try {
    localStorage.setItem(CHAVE, JSON.stringify(dados));
  } catch (erro) {
    console.warn("Não foi possível salvar os dados:", erro);
  }
}
