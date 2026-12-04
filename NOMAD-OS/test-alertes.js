const alertService = require("./services/alert.service");

console.log("\n======================================");
console.log("       NOMAD OS - TEST ALERTES");
console.log("======================================\n");

console.log("[1] Analyse des conditions environnementales...");

const alertes = alertService.genererAlertesAutomatiques();

console.log("\n[2] Alertes detectees :\n");

alertes.alertes
    .filter(alerte => alerte.active)
    .forEach(alerte => {
        console.log("--------------------------------------");
        console.log("Type    :", alerte.type);
        console.log("Niveau  :", alerte.niveau);
        console.log("Titre   :", alerte.titre);
        console.log("Message :", alerte.message);
    });

console.log("\n======================================");
console.log("       TEST TERMINE");
console.log("======================================\n");