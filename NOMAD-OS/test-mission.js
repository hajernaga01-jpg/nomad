const missionService = require("./services/mission.service");

console.log("\n======================================");
console.log("       NOMAD OS - TEST MISSION");
console.log("======================================\n");

// 1. Afficher la mission
let mission = missionService.obtenirMission();

console.log("Mission :", mission.nom);
console.log("Statut initial :", mission.statut);

// 2. Préparer la mission
console.log("\n[1] Preparation de la mission...");

let resultat = missionService.preparerMission();

console.log(resultat.message);

// 3. Démarrer la mission
console.log("\n[2] Demarrage de l'expedition...");

resultat = missionService.demarrerMission();

console.log(resultat.message);

// 4. Afficher le statut
mission = missionService.obtenirMission();

console.log("Statut actuel :", mission.statut);

// 5. Terminer la mission
console.log("\n[3] Fin de l'expedition...");

resultat = missionService.terminerMission();

console.log(resultat.message);

// 6. Vérification finale
mission = missionService.obtenirMission();

console.log("Statut final :", mission.statut);

console.log("\n======================================");
console.log("       TEST TERMINE");
console.log("======================================\n");