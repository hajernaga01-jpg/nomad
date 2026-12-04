const fs = require("fs");
const path = require("path");

const missionPath = path.join(__dirname, "../data/mission.json");

const checklistService = require("./checklist.service");

function lireMission() {
    return JSON.parse(
        fs.readFileSync(missionPath, "utf8")
    );
}

function sauvegarderMission(mission) {
    fs.writeFileSync(
        missionPath,
        JSON.stringify(mission, null, 2),
        "utf8"
    );
}

function obtenirMission() {
    return lireMission();
}

function modifierStatut(nouveauStatut) {
    const mission = lireMission();

    mission.statut = nouveauStatut;

    sauvegarderMission(mission);

    return mission;
}

// Préparer la mission

function preparerMission() {
    const mission = lireMission();
    const conditions = verifierConditionsDepart();

    if (!conditions.departAutorise) {
        return {
            succes: false,
            message: "Préparation impossible : conditions de sécurité non validées.",
            conditions
        };
    }

    mission.statut = "READY";
    mission.progression = 0;

    sauvegarderMission(mission);

    return {
        succes: true,
        message: "Toutes les conditions sont validées. Mission prête.",
        mission,
        conditions
    };
}


// Démarrer la mission
function demarrerMission() {
    const mission = lireMission();
    const conditions = verifierConditionsDepart();

    if (!conditions.departAutorise) {
        return {
            succes: false,
            message: "Départ impossible : conditions de sécurité non validées.",
            conditions
        };
    }

    if (mission.statut !== "READY") {
        return {
            succes: false,
            message: "La mission doit être à l'état READY (faire d'abord /mission/prepare).",
            mission
        };
    }

    mission.statut = "IN_PROGRESS";
    sauvegarderMission(mission);

    return {
        succes: true,
        message: "Expédition démarrée avec succès.",
        mission
    };
}

// Terminer la mission
function terminerMission() {
    const mission = lireMission();

    if (mission.statut !== "IN_PROGRESS") {
        return {
            succes: false,
            message: "Aucune mission en cours."
        };
    }

    mission.statut = "COMPLETED";
    mission.progression = 100;

    sauvegarderMission(mission);

    return {
        succes: true,
        message: "Expédition terminée.",
        mission
    };
}

function verifierConditionsDepart() {
    const mission = lireMission();
    const environnement = JSON.parse(
        fs.readFileSync(
            path.join(__dirname, "../data/environment.json"),
            "utf8"
        )
    );

    const checklist = checklistService.obtenirChecklist();

    const telephone = checklist.equipements.find(
        item => item.id === 4
    );

    const eauSuffisante =
        environnement.ressources.niveauEau >= 50;

    const communicationVerifiee =
        telephone && telephone.verifie;

    mission.conditionsDepart.eauSuffisante = eauSuffisante;
    mission.conditionsDepart.communicationVerifiee =
        Boolean(communicationVerifiee);

    sauvegarderMission(mission);

    return {
        equipementVerifie: checklistService.verifierSecurite(),
        eauSuffisante,
        communicationVerifiee: Boolean(communicationVerifiee),
        departAutorise:
            checklistService.verifierSecurite() &&
            eauSuffisante &&
            Boolean(communicationVerifiee)
    };
}


module.exports = {
    obtenirMission,
    modifierStatut,
    preparerMission,
    demarrerMission,
    terminerMission,
    verifierConditionsDepart
};