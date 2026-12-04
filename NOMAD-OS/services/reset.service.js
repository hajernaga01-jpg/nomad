"use strict";
const fs = require("fs");
const path = require("path");

// Restaure l'état initial de la démonstration (copie data-seed/ vers data/).
function reinitialiser() {
  const src = path.join(__dirname, "../data-seed");
  const dst = path.join(__dirname, "../data");
  fs.mkdirSync(dst, { recursive: true });
  for (const f of fs.readdirSync(src).filter(n => n.endsWith(".json"))) {
    fs.copyFileSync(path.join(src, f), path.join(dst, f));
  }
}
module.exports = { reinitialiser };
