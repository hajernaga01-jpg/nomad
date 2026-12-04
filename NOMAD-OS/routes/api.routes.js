
const express = require("express");
const fs = require("fs");
const path = require("path");

const router = express.Router();

const missionService = require("../services/mission.service");
const checklistService = require("../services/checklist.service");
const alertService = require("../services/alert.service");
const incidentService = require("../services/incident.service");

function lireJSON(fichier) {
    const chemin = path.join(__dirname, "../data", fichier);
    return JSON.parse(fs.readFileSync(chemin, "utf8"));
}

// ==========================================
// TABLEAU DE BORD
// ==========================================

router.get("/dashboard", (req, res) => {
    try {
        const alertes = alertService.genererAlertesAutomatiques();

        res.json({
            mission: missionService.obtenirMission(),
            checklist: checklistService.obtenirChecklist(),
            progression: checklistService.calculerProgression(),
            conditionsDepart: missionService.verifierConditionsDepart(),
            environnement: lireJSON("environment.json"),
            alertes: alertes.alertes,
            sante: lireJSON("health.json"),
            incidents: lireJSON("incidents.json")
        });

    } catch (error) {
        console.error("Erreur dashboard :", error);

        res.status(500).json({
            succes: false,
            message: "Erreur lors du chargement du tableau de bord."
        });
    }
});

// ==========================================
// MISSION
// ==========================================

// Consulter la mission
router.get("/mission", (req, res) => {
    res.json(missionService.obtenirMission());
});

// Vérifier les conditions de départ
router.get("/mission/conditions", (req, res) => {
    const resultat = missionService.verifierConditionsDepart();
    res.json(resultat);
});

// Préparer la mission
router.post("/mission/prepare", (req, res) => {
    const resultat = missionService.preparerMission();
    res.status(resultat.succes ? 200 : 409).json(resultat);
});

// Démarrer la mission
router.post("/mission/start", (req, res) => {
    const resultat = missionService.demarrerMission();
    res.status(resultat.succes ? 200 : 409).json(resultat);
});

// Terminer la mission
router.post("/mission/complete", (req, res) => {
    const resultat = missionService.terminerMission();
    res.status(resultat.succes ? 200 : 409).json(resultat);
});

// ==========================================
// CHECKLIST
// ==========================================

// Consulter la checklist
router.get("/checklist", (req, res) => {
    res.json({
        equipements: checklistService.obtenirChecklist(),
        progression: checklistService.calculerProgression(),
        conditionsDepart: missionService.verifierConditionsDepart()
    });
});

// Modifier la vérification d'un équipement
router.post("/checklist/:id/toggle", (req, res) => {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({
            succes: false,
            message: "Identifiant invalide."
        });
    }

    const equipement = checklistService.modifierEquipement(id);

    if (!equipement) {
        return res.status(404).json({
            succes: false,
            message: "Equipement introuvable."
        });
    }

    res.json({
        succes: true,
        equipement,
        checklist: checklistService.obtenirChecklist(),
        progression: checklistService.calculerProgression(),
        conditionsDepart: missionService.verifierConditionsDepart()
    });
});

// ==========================================
// ALERTES
// ==========================================

// Consulter les alertes
router.get("/alerts", (req, res) => {
    const resultat = alertService.genererAlertesAutomatiques();
    res.json(resultat.alertes);
});

// Résoudre une alerte
router.post("/alerts/:id/resolve", (req, res) => {
    const id = Number(req.params.id);
    const resultat = alertService.resoudreAlerte(id);

    if (!resultat) {
        return res.status(404).json({
            succes: false,
            message: "Alerte introuvable."
        });
    }

    res.json({
        succes: true,
        message: "Alerte resolue."
    });
});

// ==========================================
// SURVEILLANCE
// ==========================================

router.get("/health", (req, res) => {
    res.json(lireJSON("health.json"));
});


// SECOURS
router.get("/rescue", (req, res) => {
    res.json(incidentService.obtenirIncidents());
});

router.post("/rescue/:id/resolve", (req, res) => {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({
            succes: false,
            message: "Identifiant invalide."
        });
    }

    const resultat = incidentService.resoudreIncident(id);

    if (!resultat) {
        return res.status(404).json({
            succes: false,
            message: "Incident introuvable."
        });
    }

    if (!resultat.succes) {
        return res.status(409).json(resultat);
    }

    res.json(resultat);
});

// Déclencher une alerte SOS
router.post("/rescue/sos", (req, res) => {
    try {
        const description =
           req.body?.description || 
            "Demande de secours déclenchée par l'explorateur.";

        const resultat = incidentService.declarerSOS(description);

        res.status(201).json(resultat);

    } catch (error) {
        console.error("Erreur SOS :", error);

        res.status(500).json({
            succes: false,
            message: "Impossible d'enregistrer l'alerte SOS."
        });
    }
});


module.exports = router;
