"use strict";
const fs = require("fs");
const path = require("path");
const missionService = require("./mission.service");
const checklistService = require("./checklist.service");
const alertService = require("./alert.service");
const incidentService = require("./incident.service");
const T = require("../lib/term");
const { C, paint, pad, padL, center, wrap, box, columns, bar, gauge, badge, hr, heure } = T;

function lireJSON(f) {
  return JSON.parse(fs.readFileSync(path.join(__dirname, "../data", f), "utf8"));
}
const L = arr => arr.join("\n") + "\n";
const entete = (titre, droite = "") => {
  const gauche = paint(C.bold + C.byellow, "NOMAD OS") + paint(C.blue, " ▸ ") + paint(C.bold + C.bcyan, titre);
  return pad(gauche, T.W - T.vlen(droite)) + droite;
};
const pied = base => paint(C.blue, "Aide : ") + `curl -sL ${base}/` ;

// ------------------------------------------------------------------ ACCUEIL
function accueil(base) {
  const m = missionService.obtenirMission();
  const cmd = (verbe, chemin, desc) =>
    " " + paint(verbe === "POST" ? C.byellow : C.bgreen, pad(verbe, 5)) + " " +
    paint(C.bold + C.bcyan, pad(chemin, 20)) + desc;
  return L([
    "",
    ...T.logo(),
    center(paint(C.bcyan, "L'assistant numérique de l'explorateur en conditions extrêmes")),
    center(paint(C.blue, "Mission « " + m.nom + " » · Namibie")),
    "",
    paint(C.bold, " Votre navigateur voit le site web. Votre terminal voit ceci : la même app."),
    " NOMAD OS surveille eau, énergie, météo, matériel et santé de l'explorateur.",
    " Il déclenche des alertes (serpent, chaleur) et pilote les secours : SOS,",
    " hélisurface, robot QrX16. Tout est modifiable ici et visible sur le web.",
    "",
    hr(),
    " " + paint(C.bold, "COMMANDES") + paint(C.blue, "   curl -sL ") + paint(C.bcyan, base + "/") + paint(C.blue, "<chemin>"),
    hr(),
    cmd("GET", "/cockpit", "Tableau de bord complet, jauges"),
    cmd("GET", "/mission", "Plan de mission et statut"),
    cmd("GET", "/checklist", "Équipement à vérifier avant départ"),
    cmd("GET", "/meteo", "Météo et ressources du camp"),
    cmd("GET", "/alertes", "Alertes actives (serpent, chaleur...)"),
    cmd("GET", "/sante", "Vigilance et constantes"),
    cmd("GET", "/carte", "Carte ASCII de l'itinéraire"),
    cmd("GET", "/demo", "Démonstration animée (7 secondes)"),
    cmd("POST", "/sos", "SOS ! (-X POST, ou -d \"description=...\")"),
    cmd("POST", "/checklist/5", "Vérifier / dévérifier l'équipement n°5"),
    cmd("POST", "/mission/prepare", "Préparer, puis /start, puis /complete"),
    cmd("POST", "/alertes/4/resoudre", "Acquitter l'alerte n°4"),
    hr(),
    " " + paint(C.byellow, "MODE DÉMONSTRATION · DONNÉES SIMULÉES") + paint(C.blue, "      " + heure()),
    "",
  ]);
}

// ------------------------------------------------------------------ COCKPIT
function etatSOS() {
  const d = incidentService.obtenirIncidents();
  const ouverts = d.incidents.filter(i => i.statut === "OUVERT");
  return { d, ouverts };
}

function cockpit(base) {
  const env = lireJSON("environment.json");
  const sante = lireJSON("health.json");
  const m = missionService.obtenirMission();
  const cond = missionService.verifierConditionsDepart();
  const prog = checklistService.calculerProgression();
  const al = alertService.genererAlertesAutomatiques().alertes.filter(a => a.active);
  const { d, ouverts } = etatSOS();
  const c = env.conditions, r = env.ressources;
  const [stTxt, stCol] = T.STATUTS_MISSION[m.statut] || [m.statut, C.white];

  const gauche = box("RESSOURCES", [
    gauge("Eau", r.niveauEau, `${r.niveauEau} %`),
    gauge("Batterie", r.batterie, `${r.batterie} %`),
    gauge("Matériel", prog, `${prog} %`),
    gauge("Activité", sante.parametres.niveauActivite, `${sante.parametres.niveauActivite} %`, C.bcyan),
  ], C.cyan, 39);
  const droite = box("ENVIRONNEMENT", [
    gauge("Chaleur", (c.temperature / 50) * 100, `${c.temperature} °C`, T.heatColor((c.temperature / 50) * 100)),
    gauge("Vent", (c.vitesseVent / 80) * 100, `${c.vitesseVent} km/h`, T.heatColor((c.vitesseVent / 80) * 100)),
    gauge("Humidité", c.humidite, `${c.humidite} %`, C.bcyan),
    gauge("Cœur", (sante.parametres.frequenceCardiaque / 180) * 100, `${sante.parametres.frequenceCardiaque} bpm`, C.bgreen),
  ], C.cyan, 39);

  const ok = v => (v ? paint(C.bgreen, "OK ") : paint(C.bred, "NON"));
  const missionBox = box("MISSION · " + m.nom.toUpperCase(), [
    pad("Statut", 9) + badge(stTxt, stCol) + "   " + pad("Départ", 7) +
      (cond.departAutorise ? badge("AUTORISÉ", C.bgreen) : badge("BLOQUÉ", C.bred)),
    pad("Contrôles", 9) + `matériel ${ok(cond.equipementVerifie)}  eau ${ok(cond.eauSuffisante)}  téléphone sat. ${ok(cond.communicationVerifiee)}`,
  ], C.cyan);

  const lignesAl = al.length
    ? al.slice(0, 4).map(a => {
        const col = /CRIT/i.test(a.niveau) ? C.bred : /WARN/i.test(a.niveau) ? C.byellow : C.bcyan;
        return paint(col, pad(String(a.niveau).slice(0, 8), 9)) + a.titre;
      })
    : [paint(C.bgreen, "Aucune alerte active.")];
  const alBox = box(`ALERTES (${al.length})`, lignesAl, al.some(a => /CRIT/i.test(a.niveau)) ? C.red : C.yellow);

  const sosBox = ouverts.length
    ? box("SECOURS · SOS ACTIF", [
        paint(C.bold + C.bred, `INCIDENT #${ouverts[0].id} OUVERT`) + " — " + ouverts[0].description.slice(0, 42),
        `QG : ${paint(C.bred, d.centreControle.statut)}   Résoudre : POST /sos/${ouverts[0].id}/resolve`,
      ], C.red)
    : box("SECOURS", [
        `QG ${paint(C.bgreen, d.centreControle.statut)} · aucun incident ouvert · déclencher : POST /sos`,
      ], C.green);

  return L([
    entete("COCKPIT", paint(C.blue, heure())),
    "",
    ...columns(gauche, droite, 39, 39),
    ...missionBox, ...alBox, ...sosBox,
    paint(C.blue, " Agir : /checklist · /mission · /sos · /demo   (même état que le site web)"),
    "",
  ]);
}

// ------------------------------------------------------------------ MISSION
function mission() {
  const m = missionService.obtenirMission();
  const [stTxt, stCol] = T.STATUTS_MISSION[m.statut] || [m.statut, C.white];
  const champ = (k, v) => paint(C.byellow, pad(k, 12)) + v;
  const etapes = m.itineraire.map((e, i) => {
    const frac = (i / (m.itineraire.length - 1)) * 100;
    const fait = m.progression >= frac && m.progression > 0;
    return " " + (fait ? paint(C.bgreen, "●") : paint(C.blue, "○")) + " " + (fait ? e : paint(C.blue, e));
  });
  return L([
    entete("MISSION CONTROL"),
    "",
    ...box("« " + m.nom.toUpperCase() + " »", [
      champ("Explorateur", m.explorateur),
      champ("Destination", m.destination),
      champ("Départ", m.dateDepart + " · durée " + m.dureePrevue),
      ...wrap(m.objectif, 64).map((l, i) => (i === 0 ? champ("Objectif", l) : " ".repeat(12) + l)),
      "",
      champ("Statut", badge(stTxt, stCol)),
      champ("Progression", bar(m.progression, 30, C.bcyan) + " " + m.progression + " %"),
    ]),
    ...box("ITINÉRAIRE", etapes, C.blue),
    paint(C.blue, " Étapes : ") + "POST /mission/prepare → /mission/start → /mission/complete",
    paint(C.blue, " (le départ exige : équipement vérifié, eau ≥ 50 %, téléphone satellite)"),
    "",
  ]);
}

// ------------------------------------------------------------------ CHECKLIST
function lignesDepart(cond) {
  const ok = v => (v ? paint(C.bgreen, "OK ") : paint(C.bred, "NON"));
  return [
    " Équipement obligatoire vérifié : " + ok(cond.equipementVerifie),
    " Eau suffisante (≥ 50 %)        : " + ok(cond.eauSuffisante),
    " Téléphone satellite vérifié    : " + ok(cond.communicationVerifiee),
  ];
}

function checklist() {
  const data = checklistService.obtenirChecklist();
  const prog = checklistService.calculerProgression();
  const cond = missionService.verifierConditionsDepart();
  const cut = (s, n) => ([...s].length > n ? [...s].slice(0, n - 1).join("") + "…" : s);
  const head = " " + paint(C.bold + C.bcyan,
    pad("N°", 3) + " " + pad("ÉTAT", 6) + pad("ÉQUIPEMENT", 29) + pad("CATÉGORIE", 14) + "QUANTITÉ");
  const rows = data.equipements.map(e =>
    " " + padL(String(e.id), 2) + " " +
    (e.verifie ? paint(C.bgreen, pad("[OK]", 6)) : paint(C.bred, pad("[  ]", 6))) +
    (e.verifie ? "" : C.bold) + pad(cut(e.nom, 28), 29) + C.reset +
    paint(C.blue, pad(cut(e.categorie, 13), 14)) + cut(e.quantite, 25));
  const nb = data.equipements.filter(e => e.verifie).length;
  return L([
    entete("CHECKLIST DE SÉCURITÉ", paint(C.blue, `${nb}/${data.equipements.length} vérifiés`)),
    "",
    head, hr(), ...rows, hr(),
    " Préparation  " + bar(prog, 40) + " " + prog + " %",
    "",
    ...lignesDepart(cond),
    " Départ : " + (cond.departAutorise ? badge("AUTORISÉ", C.bgreen) : badge("BLOQUÉ", C.bred)),
    "",
    paint(C.blue, " Agir : ") + "curl -sL -X POST <site>/checklist/<n°>   (bascule vérifié / à vérifier)",
    "",
  ]);
}

function basculer(id, valeurDemandee) {
  const avant = checklistService.obtenirChecklist().equipements.find(e => e.id === id);
  if (!avant) return { status: 404, text: erreur(`Équipement n°${id} introuvable.`) };
  let item = avant;
  if (valeurDemandee === undefined || valeurDemandee !== avant.verifie) {
    item = checklistService.modifierEquipement(id);
  }
  const prog = checklistService.calculerProgression();
  const cond = missionService.verifierConditionsDepart();
  return {
    status: 200,
    text: L([
      "",
      ...box("CHECKLIST MISE À JOUR", [
        (item.verifie ? paint(C.bgreen, "[OK]") : paint(C.bred, "[  ]")) + " " + paint(C.bold, item.nom),
        `Statut : ${item.verifie ? paint(C.bgreen, "VÉRIFIÉ") : paint(C.byellow, "À VÉRIFIER")}`,
        "Préparation " + bar(prog, 30) + " " + prog + " %",
        "Départ : " + (cond.departAutorise ? badge("AUTORISÉ", C.bgreen) : badge("BLOQUÉ", C.bred)),
      ], item.verifie ? C.green : C.yellow),
      paint(C.blue, " Visible aussi sur le site web (section Equipment checklist)."),
      "",
    ]),
  };
}

// ------------------------------------------------------------------ MÉTÉO
function meteo() {
  const e = lireJSON("environment.json");
  const c = e.conditions, r = e.ressources, p = e.position;
  const niveau = e.securite.niveau;
  return L([
    entete("MÉTÉO & CAMP", paint(C.blue, heure())),
    "",
    ...columns(
      box("CONDITIONS", [
        gauge("Chaleur", (c.temperature / 50) * 100, `${c.temperature} °C`, T.heatColor((c.temperature / 50) * 100)),
        gauge("Vent", (c.vitesseVent / 80) * 100, `${c.vitesseVent} km/h`, T.heatColor((c.vitesseVent / 80) * 100)),
        gauge("Humidité", c.humidite, `${c.humidite} %`, C.bcyan),
        gauge("Visibilité", Math.min(100, c.visibilite * 10), `${c.visibilite} km`, C.bgreen),
      ], C.cyan, 39),
      box("POSITION GPS", [
        pad("Zone", 10) + e.zone,
        pad("Latitude", 10) + p.latitude + "°",
        pad("Longitude", 10) + p.longitude + "°",
        pad("Altitude", 10) + p.altitude + " m",
      ], C.cyan, 39), 39, 39),
    ...box("RESSOURCES DU CAMP", [
      gauge("Eau", r.niveauEau, `${r.niveauEau} %`, undefined, 30),
      gauge("Batterie", r.batterie, `${r.batterie} %`, undefined, 30),
    ], C.cyan),
    ...box("NIVEAU DE SÉCURITÉ : " + niveau, wrap(e.securite.message, 74), niveau === "ATTENTION" ? C.yellow : C.green),
    paint(C.byellow, " DONNÉES SIMULÉES"),
    "",
  ]);
}

// ------------------------------------------------------------------ ALERTES
function alertes() {
  const toutes = alertService.genererAlertesAutomatiques().alertes;
  const actives = toutes.filter(a => a.active);
  const lignes = [];
  actives.forEach(a => {
    const col = /CRIT/i.test(a.niveau) ? C.bred : /WARN/i.test(a.niveau) ? C.byellow : C.bcyan;
    lignes.push(paint(C.bold + col, `#${a.id} [${String(a.niveau).toUpperCase()}] ${a.titre}`));
    wrap(a.message, 70).forEach(l => lignes.push("   " + l));
    lignes.push("");
  });
  if (!actives.length) lignes.push(paint(C.bgreen, "Aucune alerte active."), "");
  lignes.pop();
  return L([
    entete("CENTRE D'ALERTES", paint(C.blue, `${actives.length} active(s) · ${toutes.length - actives.length} acquittée(s)`)),
    "",
    ...box("ALERTES ACTIVES", lignes, actives.some(a => /CRIT/i.test(a.niveau)) ? C.red : C.yellow),
    paint(C.blue, " Acquitter : ") + "curl -sL -X POST <site>/alertes/<n°>/resoudre",
    "",
  ]);
}

function resoudreAlerte(id) {
  const a = alertService.resoudreAlerte(id);
  if (!a) return { status: 404, text: erreur(`Alerte n°${id} introuvable.`) };
  return {
    status: 200,
    text: L(["", ...box("ALERTE ACQUITTÉE", [paint(C.bgreen, `#${a.id} ${a.titre}`), "Retirée de la liste active (web inclus)."], C.green), ""]),
  };
}

// ------------------------------------------------------------------ SANTÉ
function sante() {
  const h = lireJSON("health.json");
  const p = h.parametres, a = h.activite;
  const vig = a.vigilance;
  const colVig = vig === "NORMALE" ? C.bgreen : vig === "FAIBLE" ? C.bred : C.byellow;
  return L([
    entete("TÉLÉ-ASSISTANCE VIE"),
    "",
    ...box("CONSTANTES DE L'EXPLORATEUR", [
      gauge("Cœur", (p.frequenceCardiaque / 180) * 100, `${p.frequenceCardiaque} bpm`, C.bgreen, 30),
      gauge("Activité", p.niveauActivite, `${p.niveauActivite} %`, C.bcyan, 30),
      gauge("Repos", Math.min(100, p.tempsRepos * 2), `${p.tempsRepos} min`, C.bcyan, 30),
      "",
      pad("État", 9) + a.etat.replace("_", " ") + "     Vigilance " + badge(vig, colVig),
      pad("Analyse", 9) + h.surveillance.message,
    ]),
    center(paint(C.byellow, "SIMULATION · PAS UN DISPOSITIF MÉDICAL")),
    "",
  ]);
}

// ------------------------------------------------------------------ CARTE
function carte() {
  const m = missionService.obtenirMission();
  const GW = 72, GH = 13;
  const pts = [[5, 10], [22, 3], [44, 2], [64, 8], [5, 10]];
  const noms = ["C", "1", "A", "B"];
  const grille = Array.from({ length: GH }, (_, y) =>
    Array.from({ length: GW }, (_, x) => {
      let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) >>> 0;
      h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
      const v = (h ^ (h >>> 16)) % 14;
      return v === 0 ? C.yellow + "^" + C.reset : v === 1 ? C.yellow + "~" + C.reset : v === 2 ? C.yellow + "." + C.reset : " ";
    }));
  const chemin = [];
  for (let i = 0; i < pts.length - 1; i++) {
    let [x0, y0] = pts[i]; const [x1, y1] = pts[i + 1];
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    for (;;) {
      chemin.push([x0, y0]);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; x0 += sx; }
      if (e2 <= dx) { err += dx; y0 += sy; }
    }
  }
  chemin.forEach(([x, y]) => { grille[y][x] = C.bcyan + "•" + C.reset; });
  pts.slice(0, 4).forEach(([x, y], i) => {
    grille[y][x] = paint(C.bold + (i === 0 ? C.bgreen : C.byellow), noms[i]);
  });
  const idx = Math.round((m.progression / 100) * (chemin.length - 1));
  const [ex, ey] = chemin[idx];
  grille[ey][ex] = paint(C.bold + C.bred, "@");
  return L([
    entete("CARTE · NAMIB", paint(C.blue, "-24.7271 / 15.3442")),
    "",
    ...box("ITINÉRAIRE DE LA MISSION", grille.map(r => r.join("")), C.yellow, 76),
    " " + paint(C.bold + C.bgreen, "C") + " Camp  " + paint(C.bold + C.byellow, "1") + " Zone désertique  " +
      paint(C.bold + C.byellow, "A") + " Contrôle A  " + paint(C.bold + C.byellow, "B") + " Contrôle B  " +
      paint(C.bold + C.bred, "@") + " Explorateur",
    " Progression " + bar(m.progression, 30, C.bcyan) + " " + m.progression + " %",
    "",
  ]);
}

// ------------------------------------------------------------------ SOS
function sos() {
  const { d, ouverts } = etatSOS();
  const dern = d.incidents.slice(-4).reverse().map(i =>
    (i.statut === "OUVERT" ? paint(C.bred, "OUVERT ") : paint(C.bgreen, "RÉSOLU ")) +
    `#${i.id} ` + new Date(i.date).toISOString().slice(11, 19) + " " + i.description.slice(0, 40));
  return L([
    entete("CENTRE DE SECOURS"),
    "",
    ...box("QG · " + d.centreControle.nom, [
      pad("Statut QG", 11) + (d.centreControle.statut === "NORMAL" ? badge("NORMAL", C.bgreen) : badge("ALERTE", C.bred)),
      pad("Ouverts", 11) + ouverts.length,
    ], ouverts.length ? C.red : C.green),
    ...box("DERNIERS INCIDENTS", dern.length ? dern : ["Aucun incident enregistré."], C.blue),
    paint(C.blue, " Déclencher : ") + paint(C.bold, "curl -sL -X POST <site>/sos -d \"description=Serpent\""),
    paint(C.blue, " Résoudre   : ") + "curl -sL -X POST <site>/sos/<n°>/resolve",
    "",
  ]);
}

function declencherSOS(description) {
  const r = incidentService.declarerSOS(description || undefined);
  const i = r.incident;
  if (r.dejaActif) {
    return { status: 200, text: L(["", ...box("SOS DÉJÀ ACTIF", [
      paint(C.bold + C.byellow, `Incident #${i.id} ouvert depuis ${new Date(i.date).toISOString().slice(11, 19)} UTC`),
      "Le QG est déjà alerté.",
    ], C.yellow), ""]) };
  }
  return {
    status: 201,
    text: L([
      "",
      paint(C.bold + C.bred, center("!!! SOS TRANSMIS !!!")),
      ...box("ALERTE SOS · INCIDENT #" + i.id, [
        paint(C.bold + C.bred, "EXPLORATEUR EN DANGER"),
        ...wrap(i.description, 70),
        "",
        pad("Position", 10) + i.localisation,
        pad("Heure", 10) + new Date(i.date).toISOString().slice(11, 19) + " UTC",
        pad("QG", 10) + paint(C.bred, "ALERTE") + " — équipe de secours prévenue",
        pad("QrX16", 10) + "route vers l'hélisurface la plus proche",
      ], C.red),
      " Le site web affiche maintenant la bannière SOS rouge.",
      paint(C.blue, " Résoudre : ") + `curl -sL -X POST <site>/sos/${i.id}/resolve`,
      "",
    ]),
  };
}

function resoudreSOS(id) {
  const r = incidentService.resoudreIncident(id);
  if (!r) return { status: 404, text: erreur(`Incident n°${id} introuvable.`) };
  if (!r.succes) return { status: 409, text: erreur("Cet incident est déjà résolu.") };
  return { status: 200, text: L(["", ...box("INCIDENT #" + id + " RÉSOLU", [paint(C.bgreen, "Explorateur en sécurité."), "QG revenu à l'état NORMAL."], C.green), ""]) };
}

// ------------------------------------------------------------------ MISSION : actions
function actionMission(nom) {
  const fn = { prepare: missionService.preparerMission, start: missionService.demarrerMission, complete: missionService.terminerMission }[nom];
  if (!fn) return { status: 404, text: erreur("Action inconnue : prepare, start ou complete.") };
  const r = fn();
  if (r.succes) {
    const [t, col] = T.STATUTS_MISSION[r.mission.statut];
    return { status: 200, text: L(["", ...box("MISSION", [paint(C.bgreen, r.message), "Statut : " + badge(t, col)], C.green), ""]) };
  }
  const details = r.conditions ? lignesDepart(r.conditions) : [];
  return { status: 409, text: L(["", ...box("ACTION REFUSÉE", [paint(C.bred, r.message), ...details], C.red),
    paint(C.blue, " Voir : ") + "curl -sL <site>/checklist", ""]) };
}

function erreur(msg) {
  return L(["", ...box("ERREUR", [paint(C.bred, msg)], C.red), paint(C.blue, " Liste des commandes : curl -sL <site>/"), ""]);
}

module.exports = {
  accueil, cockpit, mission, checklist, basculer, meteo, alertes, resoudreAlerte,
  sante, carte, sos, declencherSOS, resoudreSOS, actionMission, erreur,
  // alias rétro-compatibles
  environnement: meteo,
};
