const checklistService = require("./services/checklist.service");

console.log("\n======================================");
console.log("   NOMAD OS - VALIDATION MATERIEL");
console.log("======================================\n");

const checklist = checklistService.obtenirChecklist();

checklist.equipements.forEach(equipement => {
    if (equipement.obligatoire) {
        checklistService.modifierEquipement(equipement.id);
        console.log("[OK] " + equipement.nom);
    }
});

console.log("\nProgression :",
    checklistService.calculerProgression() + "%"
);

console.log("Securite du depart :",
    checklistService.verifierSecurite()
        ? "AUTORISE"
        : "BLOQUE"
);

console.log("\n======================================\n");