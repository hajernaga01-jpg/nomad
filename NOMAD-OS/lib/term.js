"use strict";
// Boîte à outils de rendu terminal : 80 colonnes, UTF-8, couleurs ANSI (16 couleurs).
const W = 80;

const C = {
  reset: "\x1b[0m", bold: "\x1b[1m",
  red: "\x1b[31m", green: "\x1b[32m", yellow: "\x1b[33m", blue: "\x1b[34m",
  magenta: "\x1b[35m", cyan: "\x1b[36m", white: "\x1b[37m",
  bred: "\x1b[91m", bgreen: "\x1b[92m", byellow: "\x1b[93m", bcyan: "\x1b[96m", bwhite: "\x1b[97m",
};

const paint = (color, s) => color + s + C.reset;
const strip = s => String(s).replace(/\x1b\[[0-9;]*m/g, "");
const vlen = s => [...strip(s).normalize("NFC")].length;
const pad = (s, n) => s + " ".repeat(Math.max(0, n - vlen(s)));
const padL = (s, n) => " ".repeat(Math.max(0, n - vlen(s))) + s;
const center = (s, n = W) => {
  const total = Math.max(0, n - vlen(s));
  const left = Math.floor(total / 2);
  return " ".repeat(left) + s + " ".repeat(total - left);
};

// Coupe une chaîne (avec ANSI) à n colonnes visibles.
function clip(s, n) {
  let out = "", count = 0;
  for (const p of String(s).split(/(\x1b\[[0-9;]*m)/)) {
    if (/^\x1b\[/.test(p)) { out += p; continue; }
    for (const ch of p) { if (count >= n) break; out += ch; count++; }
  }
  return out + C.reset;
}

// Retour à la ligne (texte brut).
function wrap(text, width) {
  const lines = [];
  let line = "";
  for (const w of String(text).split(/\s+/).filter(Boolean)) {
    if (!line) line = w;
    else if ([...line].length + 1 + [...w].length <= width) line += " " + w;
    else { lines.push(line); line = w; }
  }
  if (line) lines.push(line);
  return lines.length ? lines : [""];
}

// Cadre arrondi ╭─ TITRE ─╮ de largeur fixe.
function box(title, lines, color = C.cyan, width = W) {
  const inner = width - 4;
  const t = title ? ` ${title} ` : "";
  const top = color + "╭─" + C.reset + C.bold + color + t + C.reset + color +
    "─".repeat(Math.max(0, width - 3 - vlen(t))) + "╮" + C.reset;
  const body = lines.map(l =>
    color + "│" + C.reset + " " + pad(clip(l, inner), inner) + " " + color + "│" + C.reset);
  const bottom = color + "╰" + "─".repeat(width - 2) + "╯" + C.reset;
  return [top, ...body, bottom];
}

// Deux blocs côte à côte (largeurs fixes).
function columns(a, b, wa, wb, gap = 2) {
  const n = Math.max(a.length, b.length);
  const out = [];
  for (let i = 0; i < n; i++) {
    out.push(pad(a[i] ?? "", wa) + " ".repeat(gap) + pad(b[i] ?? "", wb));
  }
  return out;
}

const levelColor = pct => (pct >= 50 ? C.bgreen : pct >= 25 ? C.byellow : C.bred);   // plus haut = mieux
const heatColor = pct => (pct < 70 ? C.bgreen : pct < 85 ? C.byellow : C.bred);      // plus haut = pire

function bar(pct, width = 14, color = levelColor(pct)) {
  const p = Math.max(0, Math.min(100, Number(pct) || 0));
  const filled = Math.round((p / 100) * width);
  return color + "█".repeat(filled) + C.reset + C.blue + "░".repeat(width - filled) + C.reset;
}

const gauge = (label, pct, text, color, w = 14) =>
  pad(label, 9) + bar(pct, w, color) + " " + text;

const badge = (text, color) => paint(C.bold + color, `[ ${text} ]`);

// Titre ASCII "NOMAD OS" (5 lignes, en demi-pavés).
const FONT = {
  N: ["█   █", "██  █", "█ █ █", "█  ██", "█   █"],
  O: [" ███ ", "█   █", "█   █", "█   █", " ███ "],
  M: ["█   █", "██ ██", "█ █ █", "█   █", "█   █"],
  A: [" ███ ", "█   █", "█████", "█   █", "█   █"],
  D: ["████ ", "█   █", "█   █", "█   █", "████ "],
  S: [" ████", "█    ", " ███ ", "    █", "████ "],
  " ": ["   ", "   ", "   ", "   ", "   "],
};
function logo() {
  const word = "NOMAD OS";
  const rows = [];
  for (let r = 0; r < 5; r++) {
    let left = "", right = "";
    [...word].forEach((ch, i) => {
      const cell = FONT[ch][r] + " ";
      if (i < 5) left += cell; else right += cell;
    });
    rows.push(C.byellow + left + C.reset + C.bcyan + right.replace(/^ +/, m => m) + C.reset);
  }
  return rows.map(r => center(r, W));
}

const hr = (color = C.blue, w = W) => color + "─".repeat(w) + C.reset;
const heure = () => new Date().toISOString().slice(11, 19) + " UTC";

const STATUTS_MISSION = {
  PLANNED: ["PLANIFIÉE", C.byellow],
  READY: ["PRÊTE AU DÉPART", C.bgreen],
  IN_PROGRESS: ["EN COURS", C.bcyan],
  COMPLETED: ["TERMINÉE", C.bgreen],
};

module.exports = {
  W, C, paint, strip, vlen, pad, padL, center, clip, wrap, box, columns,
  levelColor, heatColor, bar, gauge, badge, logo, hr, heure, STATUTS_MISSION,
};
