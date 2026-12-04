
const fs = require("fs");
const path = require("path");

const incidentPath = path.join(
    __dirname,
    "../data/incidents.json"
);

function lireIncidents() {
    return JSON.parse(
        fs.readFileSync(incidentPath, "utf8")
    );
}

function sauvegarderIncidents(data) {
    fs.writeFileSync(
        incidentPath,
        JSON.stringify(data, null, 2),
        "utf8"
    );
}

function obtenirIncidents() {
    return lireIncidents();
}

function declarerSOS(
    description = "Demande de secours déclenchée par l'explorateur"
) {
    const data = lireIncidents();

    const incidentExistant = data.incidents.find(
        incident =>
            incident.type === "SOS" &&
            incident.statut === "OUVERT"
    );

    if (incidentExistant) {
        return {
            succes: true,
            dejaActif: true,
            message: "Une alerte SOS est déjà active.",
            incident: incidentExistant
        };
    }

    const incident = {
        id: data.prochainId,
        type: "SOS",
        niveau: "CRITIQUE",
        titre: "ALERTE SOS - EXPLORATEUR EN DANGER",
        description,
        date: new Date().toISOString(),
        statut: "OUVERT",
        explorateur: "Explorateur NOMAD",
        localisation: "Désert du Namib, Namibie",
        mode: "SIMULATION"
    };

    data.incidents.push(incident);
    data.prochainId++;

    data.centreControle.statut = "ALERTE";
    data.centreControle.derniereAlerte = incident.date;

    sauvegarderIncidents(data);

    return {
        succes: true,
        dejaActif: false,
        message: "Alerte SOS enregistrée au centre de contrôle.",
        incident
    };
}

function resoudreIncident(id) {
    const data = lireIncidents();

    const incident = data.incidents.find(
        item => item.id === id
    );

    if (!incident) {
        return null;
    }

    if (incident.statut === "RESOLU") {
        return {
            succes: false,
            message: "Cet incident est déjà résolu.",
            incident
        };
    }

    incident.statut = "RESOLU";
    incident.dateResolution = new Date().toISOString();

    const incidentsOuverts = data.incidents.some(
        item => item.statut === "OUVERT"
    );

    data.centreControle.statut =
        incidentsOuverts ? "ALERTE" : "NORMAL";

    sauvegarderIncidents(data);

    return {
        succes: true,
        message: "Incident résolu avec succès.",
        incident
    };
}

module.exports = {
    obtenirIncidents,
    declarerSOS,
    resoudreIncident
};
