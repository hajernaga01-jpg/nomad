"use strict";
const T = require("../lib/term");
const { C, paint, pad, center, bar, badge, hr } = T;
const RYTHME = 0.72;   // la démo dure ~7 s (limite du jury : 10 s)

// Démonstration animée ~8 s : aucune écriture, ligne par ligne (pas de codes curseur,
// pour que la copie enregistrée du jury reste lisible).
function scenario(base) {
  const ok = paint(C.bgreen, "OK");
  const s = [];
  const add = (delai, texte) => s.push([Math.round(delai * RYTHME), texte]);

  add(0, "");
  T.logo().forEach(l => add(0, l));
  add(150, center(paint(C.bcyan, "DÉMONSTRATION · 8 secondes · aucune donnée modifiée")));
  add(350, "");
  add(0, paint(C.bold, " 1/4  DÉMARRAGE"));
  [["Capteurs environnement", ""], ["GPS Namib -24.7271 / 15.3442", ""], ["Liaison satellite", ""], ["Robot CH2019 (patrouille)", ""], ["Mule QrX16", ""]]
    .forEach(([n]) => add(280, "   " + pad(n, 34) + ok));
  add(500, "");
  add(0, paint(C.bold, " 2/4  SURVEILLANCE"));
  add(300, "   " + pad("Eau", 10) + bar(85, 20) + " 85 %");
  add(250, "   " + pad("Batterie", 10) + bar(92, 20) + " 92 %");
  add(250, "   " + pad("Chaleur", 10) + bar(76, 20, C.byellow) + " 38 °C");
  add(500, "   " + paint(C.bold + C.byellow, "[ATTENTION] ") + "CH2019 : serpent détecté à 40 m du camp");
  add(600, "   " + paint(C.bold + C.bred, "[CRITIQUE]  ") + "Chaleur 41 °C · fréquence cardiaque 142 bpm");
  add(700, "");
  add(0, paint(C.bold + C.bred, " 3/4  SOS"));
  add(350, "   " + paint(C.bred, "Alerte déclenchée..."));
  add(350, "   " + paint(C.bred, "Transmission au QG ........ 3"));
  add(350, "   " + paint(C.bred, "Transmission au QG ........ 2"));
  add(350, "   " + paint(C.bred, "Transmission au QG ........ 1"));
  add(300, paint(C.bold + C.bred, center("!!! SOS TRANSMIS !!!")));
  add(400, "");
  add(0, paint(C.bold + C.bgreen, " 4/4  SECOURS"));
  [20, 45, 70, 100].forEach((p, i) =>
    add(i === 0 ? 350 : 450, "   " + pad("QrX16 → hélisurface", 21) + bar(p, 24, C.bcyan) + " " + String(p).padStart(3) + " %"));
  add(350, "   " + badge("EXPLORATEUR EN SÉCURITÉ", C.bgreen));
  add(500, "");
  add(0, hr());
  add(0, " À vous : " + paint(C.bold + C.bcyan, `curl -sL -X POST ${base}/sos`));
  add(0, "          " + paint(C.bold + C.bcyan, `curl -sL ${base}/cockpit`) + paint(C.blue, "   (et regardez le site web)"));
  return s;
}

function jouer(req, res, base) {
  res.status(200);
  res.set({
    "Content-Type": "text/plain; charset=utf-8",
    "Cache-Control": "no-cache, no-transform",
    "X-Accel-Buffering": "no",
  });
  res.flushHeaders();
  if (req.socket && req.socket.setNoDelay) req.socket.setNoDelay(true);

  const etapes = scenario(base);
  let i = 0, ferme = false, timer = null;
  req.on("close", () => { ferme = true; clearTimeout(timer); });

  const suite = () => {
    if (ferme) return;
    if (i >= etapes.length) return res.end("\n");
    const [delai, texte] = etapes[i++];
    timer = setTimeout(() => {
      if (ferme) return;
      res.write(texte + "\n");
      suite();
    }, delai);
  };
  suite();
}

module.exports = { jouer, scenario };
