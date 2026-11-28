// Lista das abas do app. Cada uma tem título, o HTML e (se precisar) as ações dos botões.
import { htmlHoje, acaoHoje } from "./hoje.js";
import { htmlTreino, acaoTreino, entradaTreino } from "./treino.js";
import { htmlCorrida, acaoCorrida } from "./corrida.js";
import { htmlAlongar, acaoAlongar } from "./alongamento.js";
import { htmlPerfil, acaoPerfil, entradaPerfil } from "./perfil.js";
import { htmlProgresso } from "./progresso.js";

export const telas = {
  hoje: { titulo: "Hoje", html: htmlHoje, acao: acaoHoje },
  treino: { titulo: "Treino", html: htmlTreino, acao: acaoTreino, entrada: entradaTreino },
  corrida: { titulo: "Corrida", html: htmlCorrida, acao: acaoCorrida },
  // Tela sem botão na barra inferior (abre pelo cartão de descanso da aba Hoje).
  alongar: { titulo: "Alongamento", html: htmlAlongar, acao: acaoAlongar },
  progresso: { titulo: "Progresso", html: htmlProgresso },
  perfil: { titulo: "Perfil", html: htmlPerfil, acao: acaoPerfil, entrada: entradaPerfil },
};
