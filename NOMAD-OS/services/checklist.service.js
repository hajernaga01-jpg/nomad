const fs = require("fs");
const path = require("path");

const checklistPath = path.join(__dirname, "../data/checklist.json");

function lireChecklist() {
    const contenu = fs.readFileSync(checklistPath, "utf8");
    return JSON.parse(contenu);
}

function sauvegarderChecklist(checklist) {
    fs.writeFileSync(
        checklistPath,
        JSON.stringify(checklist, null, 2),
        "utf8"
    );
}

// Récupérer tous les équipements
function obtenirChecklist() {
    return lireChecklist();
}

// Valider ou dévalider un équipement
function modifierEquipement(id) {
    const checklist = lireChecklist();

    const equipement = checklist.equipements.find(
        item => item.id === Number(id)
    );

    if (!equipement) {
        return null;
    }

    equipement.verifie = !equipement.verifie;

    sauvegarderChecklist(checklist);

    return equipement;
}

// Calculer le pourcentage de préparation
function calculerProgression() {
    const checklist = lireChecklist();

    const total = checklist.equipements.length;

    if (total === 0) {
        return 0;
    }

    const verifies = checklist.equipements.filter(
        item => item.verifie
    ).length;

    return Math.round((verifies / total) * 100);
}

// Vérifier si tous les équipements obligatoires sont validés
function verifierSecurite() {
    const checklist = lireChecklist();

    return checklist.equipements
        .filter(item => item.obligatoire)
        .every(item => item.verifie);
}

module.exports = {
    obtenirChecklist,
    modifierEquipement,
    calculerProgression,
    verifierSecurite
};