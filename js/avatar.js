// Avatar atleta estilizado (SVG original). Evolui por rank:
// corpo e postura, equipamento (tênis, faixa, luvas, medalha) e aura de chamas.

export const RANKS = [
  { id: "iniciante", nome: "Iniciante", cor: "#C6FF3D", clara: "#EBFFB8", item: "Tênis de treino" },
  { id: "atleta", nome: "Atleta", cor: "#3DD6FF", clara: "#C4F3FF", item: "Faixa na cabeça" },
  { id: "elite", nome: "Elite", cor: "#A66BFF", clara: "#E2D1FF", item: "Luvas de treino" },
  { id: "lenda", nome: "Lenda", cor: "#FFC93D", clara: "#FFF0C2", item: "Medalha de lenda" },
];

let contador = 0;

/** Onde nascem as chamas da aura (x, y da base, altura). As primeiras aparecem em todos os ranks. */
const CHAMAS = [
  [100, 42, 40], [76, 76, 38], [124, 76, 38], [60, 116, 44], [140, 116, 44], [58, 168, 40],
  [142, 168, 40], [82, 30, 32], [118, 30, 32], [72, 214, 42], [128, 214, 42], [48, 140, 50],
  [152, 140, 50], [90, 18, 36], [110, 18, 36], [62, 252, 38], [138, 252, 38], [100, 8, 50],
];

function chama(x, y, h, largura, atraso, dur, opacidade, grad) {
  const w = largura;
  const d = `M0 0 C ${-w} 0 ${-w * 1.15} ${-h * 0.45} 0 ${-h} C ${w * 1.15} ${-h * 0.45} ${w} 0 0 0Z`;
  return `<g transform="translate(${x} ${y})"><path class="chama" d="${d}" fill="url(#${grad})" style="--atraso:${atraso}s;--dur:${dur}s;--op:${opacidade}"/></g>`;
}

/** Medidas do corpo para cada rank (mais forte e mais confiante a cada um). */
function medidas(L) {
  return {
    s: 26 + 4 * L, // meia largura dos ombros
    w: 17 + 1.5 * L, // meia largura da cintura
    aw: 10 + 2.2 * L, // grossura do braço
    lw: 13 + 2 * L, // grossura da coxa
    cabecaY: L === 0 ? 55 : 52, // iniciante: cabeça um pouco baixa
    ombroY: L === 0 ? 92 : 88, // iniciante: ombros caídos
    abre: L * 2, // braços e pés mais abertos = postura de força
  };
}

/**
 * Silhueta do corpo. Desenhada duas vezes: uma "gorda" na cor do rank (vira o contorno
 * só por fora) e outra por cima com as cores normais.
 */
function silhueta(m, cores, extra = 0) {
  const { s, w, aw, lw, cabecaY, ombroY, abre } = m;
  const traco = (d, larg) =>
    `<path d="${d}" fill="none" stroke="${cores.corpo}" stroke-width="${larg + extra}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const forma = (d, cor) =>
    `<path d="${d}" fill="${cor}" stroke="${extra ? cor : "none"}" stroke-width="${extra}" stroke-linejoin="round"/>`;
  const bola = (cx, cy, raio, cor = cores.corpo) => `<circle cx="${cx}" cy="${cy}" r="${raio + extra / 2}" fill="${cor}"/>`;
  const oval = (cx, cy, rx, ry) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx + extra / 2}" ry="${ry + extra / 2}" fill="${cores.corpo}"/>`;

  let svg = "";
  for (const lado of [-1, 1]) {
    // Perna inteira (quadril → joelho → tornozelo) num traço só, sem "costura".
    const qx = 100 + lado * 10;
    const jx = 100 + lado * (13 + abre * 0.6);
    const tx = 100 + lado * (13 + abre);
    svg += traco(`M${qx} 160 L${jx} 206 L${tx} 250`, lw - 1);
    svg += oval(jx - lado * 0.5, 222, (lw - 3) * 0.62 + m.L * 0.4, 13); // panturrilha
    svg += oval((qx + jx) / 2, 180, lw * 0.62, 18); // coxa
  }
  svg += forma(`M${100 - w - 2} 154 L${100 + w + 2} 154 L${100 + w + 7} 186 L103 186 L100 170 L97 186 L${100 - w - 7} 186 Z`, cores.roupa);
  svg += forma(`M93 ${cabecaY + 10} L107 ${cabecaY + 10} L107 ${ombroY} L93 ${ombroY} Z`, cores.corpo); // pescoço
  svg += forma(
    `M${100 - s} ${ombroY} C ${100 - s} ${ombroY - 8}, 88 ${ombroY - 12}, 100 ${ombroY - 12} C 112 ${ombroY - 12}, ${100 + s} ${ombroY - 8}, ${100 + s} ${ombroY}
     L ${100 + s - 3} ${ombroY + 26} Q ${100 + w + 4} 140 ${100 + w} 156 L ${100 - w} 156 Q ${100 - w - 4} 140 ${100 - s + 3} ${ombroY + 26} Z`,
    cores.roupa
  );
  for (const lado of [-1, 1]) {
    // Braço inteiro (ombro → cotovelo → mão) num traço só.
    const ox = 100 + lado * (s - 4);
    const cx = 100 + lado * (s + 7 + abre);
    const mx = 100 + lado * (s + 5 + abre * 1.2);
    svg += traco(`M${ox} ${ombroY + 4} L${cx} ${ombroY + 38} L${mx} ${ombroY + 72}`, aw - 1);
    svg += bola(ox + lado, ombroY + 5, aw * 0.62 + m.L); // ombro (deltoide)
    if (m.L >= 1) svg += oval((ox + cx) / 2 + lado * 1.5, ombroY + 22, aw * 0.62, 11 + m.L * 1.6); // bíceps
    svg += bola(mx, ombroY + 74, 6 + m.L); // mão
  }
  svg += bola(100, cabecaY, 16); // cabeça
  return svg;
}

/**
 * Desenha o avatar.
 * nivel: 0 Iniciante · 1 Atleta · 2 Elite · 3 Lenda
 * opcoes.animado: aura com chamas subindo (padrão true)
 */
export function avatarSVG(nivel = 0, { animado = true, rotulo = true } = {}) {
  const L = Math.max(0, Math.min(3, nivel));
  const r = RANKS[L];
  const id = `av${++contador}`;
  const m = { ...medidas(L), L };
  const { s, w, cabecaY, ombroY, abre } = m;

  const cores = { corpo: "#1A1E24", roupa: "#262C35" };
  const contorno = { corpo: r.cor, roupa: r.cor };

  // ---------- Aura ----------
  const qtd = 7 + L * 4;
  const escala = 1 + L * 0.22;
  const chamas = CHAMAS.slice(0, qtd)
    .map(([x, y, h], k) =>
      chama(x, y + 6, h * escala, 9 + L * 2, ((k * 0.37) % 1.6).toFixed(2), (1.4 + (k % 4) * 0.25).toFixed(2), (0.45 + L * 0.13).toFixed(2), `${id}-fogo`)
    )
    .join("");
  const nucleos = L >= 2
    ? CHAMAS.slice(0, 6)
        .map(([x, y, h], k) => chama(x, y + 6, h * escala * 0.6, 5 + L, ((k * 0.53) % 1.4).toFixed(2), (1.2 + (k % 3) * 0.2).toFixed(2), 0.7, `${id}-nucleo`))
        .join("")
    : "";

  // ---------- Detalhes por cima do corpo ----------
  let detalhes = "";
  // Regata: gola em V na cor do rank; peito e abdômen marcados nos ranks altos.
  detalhes += `<path d="M${100 - s + 7} ${ombroY - 3} L 100 ${ombroY + 15} L ${100 + s - 7} ${ombroY - 3}" fill="none" stroke="${r.cor}" stroke-width="2" stroke-linecap="round" opacity="0.75"/>`;
  if (L >= 1) {
    detalhes += `<path d="M${100 - s + 9} ${ombroY + 22} Q ${100 - s / 2} ${ombroY + 30 + L} 99 ${ombroY + 24} M${100 + s - 9} ${ombroY + 22} Q ${100 + s / 2} ${ombroY + 30 + L} 101 ${ombroY + 24}" fill="none" stroke="#3A424D" stroke-width="1.6" stroke-linecap="round"/>`;
  }
  if (L >= 2) {
    detalhes += `<path d="M100 ${ombroY + 32} L100 150 M${92 - L} 122 L${108 + L} 122 M${93 - L} 136 L${107 + L} 136" stroke="#323943" stroke-width="1.4" stroke-linecap="round"/>`;
  }
  // Faixas laterais do short
  detalhes += `<path d="M${100 - w - 1} 158 L${100 - w - 5} 184 M${100 + w + 1} 158 L${100 + w + 5} 184" stroke="${r.cor}" stroke-width="2.4" stroke-linecap="round"/>`;

  for (const lado of [-1, 1]) {
    // Tênis (todos os ranks): cinza no Iniciante, na cor do rank depois.
    const tx = 100 + lado * (13 + abre);
    const tenisCor = L === 0 ? "#4A525C" : r.cor;
    const solado = L === 0 ? r.cor : "#F2F4F5";
    detalhes += `
      <path d="M${tx - 12} 263 C ${tx - 12} 252, ${tx - 6} 247, ${tx} 247 C ${tx + 7} 247, ${tx + 13} 252, ${tx + 13} 263 Z" fill="${tenisCor}"/>
      <rect x="${tx - 13}" y="260" width="27" height="5" rx="2.5" fill="${solado}"/>
      <path d="M${tx - 5} 252 L${tx + 5} 252 M${tx - 6} 256 L${tx + 6} 256" stroke="#0A0B0D" stroke-width="1.4" stroke-linecap="round" opacity="0.5"/>`;
    // Luvas (Elite e Lenda)
    if (L >= 2) {
      const mx = 100 + lado * (s + 5 + abre * 1.2);
      detalhes += `
        <rect x="${mx - 7 - L}" y="${ombroY + 64}" width="${14 + 2 * L}" height="${16 + L}" rx="6" fill="${r.cor}"/>
        <rect x="${mx - 7 - L}" y="${ombroY + 64}" width="${14 + 2 * L}" height="5" rx="2" fill="${r.clara}"/>`;
    }
  }

  // Cabelo curto, olhos e faixa
  detalhes += `
    <path d="M84.5 ${cabecaY - 2} C 85 ${cabecaY - 16}, 92 ${cabecaY - 20}, 100 ${cabecaY - 20} C 109 ${cabecaY - 20}, 116 ${cabecaY - 15}, 115.5 ${cabecaY - 2} C 110 ${cabecaY - 9}, 90 ${cabecaY - 9}, 84.5 ${cabecaY - 2}Z" fill="#0E1013"/>
    <path d="M92 ${cabecaY + 2} L97 ${cabecaY + 2} M103 ${cabecaY + 2} L108 ${cabecaY + 2}" stroke="${r.clara}" stroke-width="${L >= 2 ? 2.4 : 2}" stroke-linecap="round"/>`;
  if (L >= 1) {
    detalhes += `
      <rect x="84" y="${cabecaY - 9}" width="32" height="6" rx="3" fill="${r.cor}"/>
      <path d="M115 ${cabecaY - 6} q 9 2 15 -4 M115 ${cabecaY - 5} q 10 6 17 3" fill="none" stroke="${r.cor}" stroke-width="3" stroke-linecap="round"/>`;
  }
  // Medalha (Lenda)
  if (L >= 3) {
    detalhes += `
      <path d="M88 ${ombroY - 8} L100 ${ombroY + 26} L112 ${ombroY - 8}" fill="none" stroke="#3DD6FF" stroke-width="4" stroke-linejoin="round"/>
      <circle cx="100" cy="${ombroY + 32}" r="9" fill="#FFC93D" stroke="#FFF0C2" stroke-width="2"/>
      <path d="M100 ${ombroY + 26.5} l1.8 3.6 4 .5 -2.9 2.8 .7 4 -3.6 -1.9 -3.6 1.9 .7 -4 -2.9 -2.8 4 -.5z" fill="#B88A12"/>`;
  }

  return `
    <svg class="avatar${animado ? " animado" : ""}" viewBox="0 0 200 280" role="img" aria-label="${rotulo ? `Avatar atleta, rank ${r.nome}` : ""}" style="--cor-rank:${r.cor}">
      <defs>
        <radialGradient id="${id}-brilho" cx="50%" cy="55%" r="50%">
          <stop offset="0" stop-color="${r.cor}" stop-opacity="${0.32 + L * 0.08}"/>
          <stop offset="1" stop-color="${r.cor}" stop-opacity="0"/>
        </radialGradient>
        <linearGradient id="${id}-fogo" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stop-color="${r.cor}" stop-opacity="0.95"/>
          <stop offset="0.6" stop-color="${r.cor}" stop-opacity="0.55"/>
          <stop offset="1" stop-color="${r.clara}" stop-opacity="0"/>
        </linearGradient>
        <linearGradient id="${id}-nucleo" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stop-color="#FFFFFF" stop-opacity="0.9"/>
          <stop offset="1" stop-color="${r.clara}" stop-opacity="0"/>
        </linearGradient>
        <filter id="${id}-borrar" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="${2.5 - L * 0.3}"/></filter>
      </defs>
      <ellipse cx="100" cy="150" rx="${74 + L * 8}" ry="${128 + L * 6}" fill="url(#${id}-brilho)"/>
      <g class="aura" filter="url(#${id}-borrar)">${chamas}</g>
      <g class="aura-nucleo">${nucleos}</g>
      <ellipse cx="100" cy="268" rx="${46 + L * 6}" ry="7" fill="${r.cor}" opacity="${0.18 + L * 0.06}"/>
      <g class="corpo">
        <g opacity="0.7">${silhueta(m, contorno, 2.8)}</g>
        ${silhueta(m, cores)}
        ${detalhes}
      </g>
    </svg>`;
}
