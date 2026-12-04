"use strict";
const express = require("express");
const router = express.Router();

const T = require("../services/terminal.service");
const demo = require("../services/demo.service");
const reset = require("../services/reset.service");
const { estTerminal, baseUrl } = require("../lib/client");

const TXT = "text/plain; charset=utf-8";
const envoyer = (res, status, text) => res.status(status).set("Content-Type", TXT).send(text);

// Navigateur : on garde le site web normal (ancre correspondante). Terminal : texte.
const ANCRES = { cockpit: "dashboard", mission: "mission", checklist: "checklist", meteo: "environment",
  carte: "environment", alertes: "alerts", sante: "health", sos: "rescue", demo: "terminal" };

function ecran(nom, fabrique) {
  const chemins = nom === "meteo" ? ["/meteo", "/environment", "/terminal/environment"]
    : nom === "alertes" ? ["/alertes", "/alerts", "/terminal/alerts"]
    : nom === "sante" ? ["/sante", "/health-text"]
    : [`/${nom}`, `/terminal/${nom}`];
  router.get(chemins, (req, res, next) => {
    if (!estTerminal(req)) return res.redirect(302, "/#" + ANCRES[nom]);
    envoyer(res, 200, fabrique(baseUrl(req)));
  });
}

ecran("cockpit", b => T.cockpit(b));
ecran("mission", () => T.mission());
ecran("checklist", () => T.checklist());
ecran("meteo", () => T.meteo());
ecran("alertes", () => T.alertes());
ecran("sante", () => T.sante());
ecran("carte", () => T.carte());
ecran("sos", () => T.sos());

// ---- Actions (modifient l'état, visibles côté web) ---------------------------------
const entier = v => (/^\d+$/.test(v) ? Number(v) : NaN);
const verifie = v => {
  const s = String(v ?? "").toLowerCase();
  if (["1", "true", "oui", "ok", "yes"].includes(s)) return true;
  if (["0", "false", "non", "no"].includes(s)) return false;
  return undefined;
};

router.post(["/sos", "/terminal/sos"], (req, res) => {
  const r = T.declencherSOS((req.body && req.body.description) || "");
  envoyer(res, r.status, r.text);
});
router.post("/sos/:id/resolve", (req, res) => {
  const id = entier(req.params.id);
  const r = Number.isNaN(id) ? { status: 400, text: T.erreur("Identifiant invalide.") } : T.resoudreSOS(id);
  envoyer(res, r.status, r.text);
});
router.post("/checklist/:id", (req, res) => {
  const id = entier(req.params.id);
  const r = Number.isNaN(id) ? { status: 400, text: T.erreur("Identifiant invalide.") }
    : T.basculer(id, verifie(req.body && req.body.verifie));
  envoyer(res, r.status, r.text);
});
router.post("/mission/:action", (req, res) => {
  const r = T.actionMission(req.params.action);
  envoyer(res, r.status, r.text);
});
router.post("/alertes/:id/resoudre", (req, res) => {
  const id = entier(req.params.id);
  const r = Number.isNaN(id) ? { status: 400, text: T.erreur("Identifiant invalide.") } : T.resoudreAlerte(id);
  envoyer(res, r.status, r.text);
});
router.post("/reset", (req, res) => {
  reset.reinitialiser();
  envoyer(res, 200, T.cockpit(baseUrl(req)));
});

// ---- Démo animée (< 10 s, sans écriture) --------------------------------------------
router.get("/demo", (req, res) => {
  if (!estTerminal(req)) return res.redirect(302, "/#terminal");
  demo.jouer(req, res, baseUrl(req));
});

// Un GET sur une action : message d'aide clair plutôt qu'un 404
router.get(["/sos/:id/resolve", "/checklist/:id", "/mission/:action", "/alertes/:id/resoudre", "/reset"], (req, res, next) => {
  if (!estTerminal(req)) return next();
  envoyer(res, 405, T.erreur("Cette commande modifie l'état : ajoutez -X POST à curl."));
});

module.exports = router;
