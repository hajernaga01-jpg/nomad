"use strict";
// Test de bout en bout de la version terminal : lance le serveur, joue un scénario,
// vérifie 80 colonnes max, UTF-8, absence de HTML, interactions et durée de la démo.
const { spawn } = require("child_process");
const { vlen, strip } = require("./lib/term");

const PORT = 3999, B = `http://localhost:${PORT}`;
const srv = spawn(process.execPath, ["server.js"], { env: { ...process.env, PORT }, stdio: "ignore" });
let echecs = 0;
const ok = (cond, msg) => { console.log((cond ? "  OK   " : "  ECHEC ") + msg); if (!cond) echecs++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function cmd(method, path, body) {
  const r = await fetch(B + path, {
    method, headers: { "User-Agent": "curl/8.5.0", Accept: "*/*", ...(body ? { "Content-Type": "application/x-www-form-urlencoded" } : {}) },
    body, redirect: "follow",
  });
  return { status: r.status, type: r.headers.get("content-type"), text: await r.text() };
}
function verifierTexte(nom, r) {
  const larg = Math.max(...r.text.split("\n").map(vlen));
  ok(/^text\/plain; charset=utf-8/.test(r.type), `${nom} : text/plain; charset=utf-8`);
  ok(larg <= 80, `${nom} : largeur max ${larg} <= 80`);
  ok(!/<\s*(html|div|body|script|!doctype)/i.test(r.text), `${nom} : aucune balise HTML`);
}

(async () => {
  for (let i = 0; i < 30; i++) { try { await fetch(B + "/"); break; } catch { await sleep(150); } }
  await cmd("POST", "/reset");

  for (const p of ["/", "/cockpit", "/mission", "/checklist", "/meteo", "/alertes", "/sante", "/carte", "/sos", "/inconnu"]) {
    const r = await cmd("GET", p); verifierTexte("GET " + p, r);
  }

  console.log("\nScénario d'interaction");
  let r = await cmd("GET", "/checklist");
  ok(/BLOQUÉ/.test(strip(r.text)), "départ bloqué au départ (2 équipements non vérifiés)");
  r = await cmd("POST", "/checklist/5"); verifierTexte("POST /checklist/5", r);
  r = await cmd("POST", "/checklist/7"); 
  ok(/AUTORISÉ/.test(strip(r.text)), "départ autorisé après vérification des deux équipements");
  r = await cmd("POST", "/mission/start");
  ok(r.status === 409, "démarrage refusé tant que la mission n'est pas prête (409)");
  r = await cmd("POST", "/mission/prepare"); ok(r.status === 200, "mission préparée");
  r = await cmd("POST", "/mission/start"); ok(r.status === 200, "mission démarrée");

  r = await cmd("POST", "/sos", "description=Serpent+d%C3%A9tect%C3%A9"); verifierTexte("POST /sos", r);
  ok(r.status === 201 && /INCIDENT #1/.test(strip(r.text)), "SOS déclenché (201, incident #1)");
  const web = await (await fetch(B + "/api/rescue")).json();
  ok(web.incidents.some(i => i.statut === "OUVERT" && /Serpent/.test(i.description)), "SOS visible côté web (API)");
  r = await cmd("POST", "/sos"); ok(/DÉJÀ ACTIF/.test(strip(r.text)), "second SOS : déjà actif (pas de doublon)");
  r = await cmd("GET", "/cockpit"); ok(/SOS ACTIF/.test(strip(r.text)), "cockpit affiche le SOS actif");
  r = await cmd("POST", "/sos/1/resolve"); ok(r.status === 200, "SOS résolu");
  r = await cmd("POST", "/alertes/2/resoudre"); ok(r.status === 200, "alerte acquittée");
  r = await cmd("GET", "/sos/1/resolve"); ok(r.status === 405, "GET sur une action : message d'aide (405)");

  console.log("\nDémo animée");
  const t0 = Date.now();
  const d = await cmd("GET", "/demo");
  const dt = (Date.now() - t0) / 1000;
  verifierTexte("GET /demo", d);
  ok(dt < 10 && dt > 3, `démo terminée en ${dt.toFixed(1)} s (< 10 s)`);

  console.log("\nNavigateur");
  const nav = await fetch(B + "/", { headers: { "User-Agent": "Mozilla/5.0", Accept: "text/html,application/xhtml+xml" } });
  ok(/<!DOCTYPE html>/i.test(await nav.text()), "un navigateur reçoit toujours le site HTML");

  await cmd("POST", "/reset");
  srv.kill();
  console.log(echecs ? `\n${echecs} échec(s)` : "\nTous les tests passent.");
  process.exit(echecs ? 1 : 0);
})();
