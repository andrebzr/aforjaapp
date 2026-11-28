// Conteúdo de cada aba do app.
// Cada tela é uma função que devolve o HTML dela.

/** Saudação conforme a hora (0 a 23). */
export function saudacao(hora) {
  if (hora >= 5 && hora < 12) return "Bom dia";
  if (hora >= 12 && hora < 18) return "Boa tarde";
  return "Boa noite, hora de forjar";
}

/** Saudação em HTML: a parte depois da vírgula fica em verde-limão. */
function saudacaoHTML(hora) {
  const [inicio, resto] = saudacao(hora).split(", ");
  return resto ? `${inicio},<br><span class="destaque">${resto}</span>` : inicio;
}

function dataPorExtenso(data) {
  return new Intl.DateTimeFormat("pt-BR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(data);
}

const icones = {
  haltere: '<svg viewBox="0 0 24 24"><path d="M6.5 7v10M17.5 7v10M3.5 9.5v5M20.5 9.5v5M6.5 12h11"/></svg>',
  gota: '<svg viewBox="0 0 24 24"><path d="M12 3s6 6.4 6 11a6 6 0 0 1-12 0c0-4.6 6-11 6-11z"/></svg>',
  lua: '<svg viewBox="0 0 24 24"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/></svg>',
  trofeu: '<svg viewBox="0 0 24 24"><path d="M8 4h8v5a4 4 0 0 1-8 0V4zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 21h8M9 17h6"/></svg>',
  ferramenta: '<svg viewBox="0 0 24 24"><path d="M14.5 6.5a4 4 0 0 0 5 5L12 19a2.1 2.1 0 0 1-3-3l7.5-7.5zM4 20l3-3"/></svg>',
};

function cartao({ icone, cor = "", titulo, texto, destaque = false }) {
  return `
    <section class="vidro cartao${destaque ? " cartao-destaque" : ""}">
      <div class="cartao-topo">
        <span class="cartao-icone ${cor}">${icones[icone]}</span>
        <h2>${titulo}</h2>
        <span class="selo">em breve</span>
      </div>
      <p>${texto}</p>
    </section>`;
}

function hoje() {
  const agora = new Date();
  return `
    <header>
      <div class="marca"><img src="icones/logo.svg" alt="">FORJA</div>
      <h1 class="saudacao">${saudacaoHTML(agora.getHours())}</h1>
      <p class="data">${dataPorExtenso(agora)}</p>
    </header>
    <div class="lista-cartoes">
      ${cartao({ icone: "haltere", titulo: "Treino do dia", texto: "Aqui vai aparecer o treino de hoje, pronto para começar.", destaque: true })}
      <div class="grade-2">
        ${cartao({ icone: "gota", cor: "azul", titulo: "Água", texto: "Meta de 3 L por dia." })}
        ${cartao({ icone: "lua", cor: "roxo", titulo: "Sono", texto: "Meta de 7 a 9 h." })}
      </div>
      ${cartao({ icone: "trofeu", cor: "dourado", titulo: "Desafio da semana", texto: "Um desafio novo toda segunda, valendo XP." })}
    </div>`;
}

function emConstrucao(titulo, subtitulo, texto) {
  return `
    <header>
      <h1 class="titulo-tela">${titulo}</h1>
      <p class="subtitulo">${subtitulo}</p>
    </header>
    <div class="lista-cartoes">
      ${cartao({ icone: "ferramenta", titulo: "Em construção", texto })}
    </div>`;
}

export const telas = {
  hoje: { titulo: "Hoje", html: hoje },
  treino: {
    titulo: "Treino",
    html: () => emConstrucao("Treino", "Musculação A, B e C", "Lista de exercícios, cargas, séries e o timer de descanso."),
  },
  corrida: {
    titulo: "Corrida",
    html: () => emConstrucao("Corrida", "Intervalos de corrida e caminhada", "Timer com bipes, GPS e o check da panturrilha."),
  },
  progresso: {
    titulo: "Progresso",
    html: () => emConstrucao("Progresso", "Sua evolução", "Histórico, recordes e conquistas."),
  },
  perfil: {
    titulo: "Perfil",
    html: () => emConstrucao("Perfil", "Você e suas configurações", "Seus dados, configurações e exportar/importar."),
  },
};
