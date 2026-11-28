// Mantém a tela do celular ligada enquanto algo importante acontece
// (treino ou corrida em andamento). Cada parte do app pede com um "motivo".

const motivos = new Set();
let trava = null;

async function pedir() {
  if (trava || !("wakeLock" in navigator) || document.visibilityState !== "visible") return;
  try {
    trava = await navigator.wakeLock.request("screen");
    trava.addEventListener("release", () => (trava = null));
  } catch {
    trava = null;
  }
}

async function soltar() {
  if (!trava) return;
  try {
    await trava.release();
  } catch {
    /* já estava solta */
  }
  trava = null;
}

/** manterTelaLigada("corrida", true) liga; manterTelaLigada("corrida", false) desliga. */
export function manterTelaLigada(motivo, ligar) {
  if (ligar) motivos.add(motivo);
  else motivos.delete(motivo);
  if (motivos.size) pedir();
  else soltar();
}

// O navegador solta a trava quando o app vai para segundo plano; pede de novo ao voltar.
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible" && motivos.size) pedir();
});
