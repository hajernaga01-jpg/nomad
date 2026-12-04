const fs = require("fs");
const path = require("path");

const alertsPath = path.join(__dirname, "../data/alerts.json");
const environmentPath = path.join(__dirname, "../data/environment.json");

function lireAlertes() {
    return JSON.parse(fs.readFileSync(alertsPath, "utf8"));
}

function sauvegarderAlertes(data) {
    fs.writeFileSync(
        alertsPath,
        JSON.stringify(data, null, 2),
        "utf8"
    );
}

function obtenirAlertes() {
    return lireAlertes();
}

// Ajouter une alerte sans créer de doublon actif
function ajouterAlerte(type, niveau, titre, message) {
    const data = lireAlertes();

    const existante = data.alertes.find(
        alerte => alerte.type === type && alerte.active
    );

    // Une alerte déjà acquittée au même niveau n'est pas recréée
    const acquittee = data.alertes.find(
        alerte => alerte.type === type && !alerte.active && alerte.niveau === niveau
    );

    if (existante) {
        existante.niveau = niveau;
        existante.message = message;
    } else if (!acquittee) {
        const prochainId = data.alertes.length > 0
            ? Math.max(...data.alertes.map(a => a.id)) + 1
            : 1;

        data.alertes.push({
            id: prochainId,
            type,
            niveau,
            titre,
            message,
            active: true,
            date: new Date().toISOString(),
            source: "AUTOMATIQUE"
        });
    }

    sauvegarderAlertes(data);
}

// Analyser les conditions environnementales
function genererAlertesAutomatiques() {
    const environnement = JSON.parse(
        fs.readFileSync(environmentPath, "utf8")
    );

    const { conditions, ressources } = environnement;

    if (conditions.temperature >= 40) {
        ajouterAlerte(
            "TEMPERATURE",
            "CRITICAL",
            "Chaleur critique",
            "Température supérieure ou égale à 40 degrés."
        );
    } else if (conditions.temperature >= 35) {
        ajouterAlerte(
            "TEMPERATURE",
            "WARNING",
            "Température élevée",
            "La chaleur exige une surveillance renforcée."
        );
    }

    if (ressources.niveauEau <= 20) {
        ajouterAlerte(
            "WATER",
            "CRITICAL",
            "Réserve d'eau critique",
            "La réserve d'eau est presque épuisée."
        );
    } else if (ressources.niveauEau <= 35) {
        ajouterAlerte(
            "WATER",
            "WARNING",
            "Réserve d'eau faible",
            "Il faut surveiller la consommation d'eau."
        );
    }

    if (ressources.batterie <= 15) {
        ajouterAlerte(
            "BATTERY",
            "CRITICAL",
            "Batterie critique",
            "Recharge nécessaire rapidement."
        );
    } else if (ressources.batterie <= 30) {
        ajouterAlerte(
            "BATTERY",
            "WARNING",
            "Batterie faible",
            "Économiser l'énergie."
        );
    }

    if (conditions.vitesseVent >= 50) {
        ajouterAlerte(
            "WIND",
            "CRITICAL",
            "Vent dangereux",
            "Conditions de vent potentiellement dangereuses."
        );
    } else if (conditions.vitesseVent >= 35) {
        ajouterAlerte(
            "WIND",
            "WARNING",
            "Vent fort",
            "Surveiller les conditions de navigation."
        );
    }

    if (conditions.visibilite <= 1) {
        ajouterAlerte(
            "VISIBILITY",
            "CRITICAL",
            "Visibilité très faible",
            "Navigation à risque : arrêter la progression."
        );
    } else if (conditions.visibilite <= 3) {
        ajouterAlerte(
            "VISIBILITY",
            "WARNING",
            "Visibilité réduite",
            "Rester vigilant pendant la navigation."
        );
    }

    return obtenirAlertes();
}

// Résoudre une alerte
function resoudreAlerte(id) {
    const data = lireAlertes();

    const alerte = data.alertes.find(
        item => item.id === Number(id)
    );

    if (!alerte) {
        return null;
    }

    alerte.active = false;
    alerte.dateResolution = new Date().toISOString();

    sauvegarderAlertes(data);

    return alerte;
}

module.exports = {
    obtenirAlertes,
    genererAlertesAutomatiques,
    resoudreAlerte
};