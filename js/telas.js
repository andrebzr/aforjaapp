// Lista das abas do app. Cada uma tem título, o HTML e (se precisar) as ações dos botões.
import { htmlHoje, acaoHoje } from "./hoje.js";
import { htmlTreino, acaoTreino, entradaTreino } from "./treino.js";
import { htmlCorrida, acaoCorrida } from "./corrida.js";
import { htmlAlongar, acaoAlongar } from "./alongamento.js";
import { htmlPerfil, acaoPerfil, entradaPerfil } from "./perfil.js";

const iconeFerramenta =
  '<svg viewBox="0 0 24 24"><path d="M14.5 6.5a4 4 0 0 0 5 5L12 19a2.1 2.1 0 0 1-3-3l7.5-7.5zM4 20l3-3"/></svg>';

function emConstrucao(titulo, subtitulo, texto) {
  return `
    <header>
      <h1 class="titulo-tela">${titulo}</h1>
      <p class="subtitulo">${subtitulo}</p>
    </header>
    <div class="lista-cartoes">
      <section class="vidro cartao">
        <div class="cartao-topo">
          <span class="cartao-icone">${iconeFerramenta}</span>
          <h2>Em construção</h2>
          <span class="selo">em breve</span>
        </div>
        <p>${texto}</p>
      </section>
    </div>`;
}

export const telas = {
  hoje: { titulo: "Hoje", html: htmlHoje, acao: acaoHoje },
  treino: { titulo: "Treino", html: htmlTreino, acao: acaoTreino, entrada: entradaTreino },
  corrida: { titulo: "Corrida", html: htmlCorrida, acao: acaoCorrida },
  // Tela sem botão na barra inferior (abre pelo cartão de descanso da aba Hoje).
  alongar: { titulo: "Alongamento", html: htmlAlongar, acao: acaoAlongar },
  progresso: {
    titulo: "Progresso",
    html: () => emConstrucao("Progresso", "Sua evolução", "Histórico, recordes e conquistas."),
  },
  perfil: { titulo: "Perfil", html: htmlPerfil, acao: acaoPerfil, entrada: entradaPerfil },
};
