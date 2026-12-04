
let derniereSignature = null;
let etatPrecedent = null;
let enCours = false;

function notifier(message, type = "info") {
    const zone = document.getElementById("toast-zone");
    if (!zone) return;
    const toast = document.createElement("div");
    toast.className = "toast toast-" + type;
    toast.textContent = message;
    zone.appendChild(toast);
    setTimeout(() => toast.classList.add("toast-out"), 3800);
    setTimeout(() => toast.remove(), 4300);
}

// Compare deux états et signale ce qui a changé (ex. une commande curl lancée ailleurs)
function detecterChangements(avant, apres) {
    if (!avant) return;
    const ouvertAvant = avant.incidents.incidents.filter(i => i.statut === "OUVERT").length;
    const ouvertApres = apres.incidents.incidents.filter(i => i.statut === "OUVERT").length;
    if (ouvertApres > ouvertAvant) notifier("SOS received (terminal or dashboard)", "danger");
    if (ouvertApres < ouvertAvant) notifier("SOS resolved — explorer safe", "ok");
    if (avant.mission.statut !== apres.mission.statut) notifier("Mission status: " + apres.mission.statut, "info");
    if (avant.progression !== apres.progression) notifier("Checklist updated: " + apres.progression + "%", "info");
}

async function chargerTableauDeBord() {
    if (enCours) return;
    enCours = true;
    try {
        const reponse = await fetch("/api/dashboard", { cache: "no-store" });

        if (!reponse.ok) {
            throw new Error("Erreur API");
        }

        const data = await reponse.json();

        // Rien n'a changé : on ne reconstruit pas la page
        const signature = JSON.stringify([data.mission, data.checklist, data.environnement,
            data.alertes, data.sante, data.incidents]);
        if (signature === derniereSignature) return;
        derniereSignature = signature;
        detecterChangements(etatPrecedent, data);
        etatPrecedent = data;

        afficherMission(data.mission, data.progression);
        afficherConditionsDepart(data.conditionsDepart);
        afficherEnvironnement(data.environnement);
        afficherChecklist(data.checklist);
        afficherAlertes(data.alertes);
        afficherSante(data.sante);
        afficherCentreSecours(data.incidents);
        afficherBanniereSOS(data.incidents);

    } catch (erreur) {
        console.error("Erreur NOMAD OS :", erreur);
    } finally {
        enCours = false;
    }
}

// BANNIÈRE SOS (visible dès qu'un incident est ouvert, d'où qu'il vienne)
function afficherBanniereSOS(data) {
    const banniere = document.getElementById("sos-banner");
    if (!banniere) return;
    const ouverts = (data.incidents || []).filter(i => i.statut === "OUVERT");
    banniere.hidden = ouverts.length === 0;
    document.body.classList.toggle("sos-active", ouverts.length > 0);

    const bouton = document.getElementById("sos-button");
    if (bouton) {
        bouton.disabled = ouverts.length > 0;
        bouton.classList.toggle("sos-sent", ouverts.length > 0);
        bouton.innerHTML = ouverts.length > 0
            ? "<span>✚</span> SOS TRANSMITTED"
            : "<span>✚</span> TRIGGER SOS";
    }
    if (ouverts.length === 0) return;

    const incident = ouverts[0];
    document.getElementById("sos-banner-title").textContent =
        `SOS ACTIVE — INCIDENT #${incident.id}`;
    document.getElementById("sos-banner-text").textContent =
        `${incident.description} · ${new Date(incident.date).toLocaleTimeString("fr-FR")}`;
    document.getElementById("sos-banner-resolve").dataset.id = incident.id;
}

// MISSION

function afficherMission(mission, progression) {
    document.getElementById("mission-status").textContent =
        mission.statut;

    document.getElementById("readiness-value").textContent =
        progression + "%";

    document.getElementById("readiness-bar").style.width =
        progression + "%";

    const detail = (id, texte) => {
        const el = document.getElementById(id);
        if (el && texte) el.textContent = texte;
    };
    detail("mission-objective", mission.objectif);
    detail("mission-duration", mission.dureePrevue);
    detail("mission-date", mission.dateDepart);

    const description = document.getElementById("mission-description");

    if (description) {
        const messages = {
            PLANNED: "Preparation in progress. Verify the equipment to unlock departure.",
            READY: "Safety checks complete. Expedition ready for departure.",
            IN_PROGRESS: "Expedition in progress. Monitoring explorer safety.",
            COMPLETED: "Expedition completed. All mission objectives reviewed."
        };

        description.textContent =
            messages[mission.statut] ||
            "Mission status currently unavailable.";
    }
}


// ENVIRONNEMENT
function afficherEnvironnement(data) {
    const c = data.conditions;
    const r = data.ressources;

    document.getElementById("temperature-value").textContent =
        c.temperature;

    document.getElementById("water-value").textContent =
        r.niveauEau;

    document.getElementById("battery-value").textContent =
        r.batterie;

    document.getElementById("wind-value").textContent =
        c.vitesseVent;

    document.getElementById("humidity-value").textContent =
        c.humidite + "%";

    document.getElementById("visibility-value").textContent =
        c.visibilite + " km";

    document.getElementById("wind-detail").textContent =
        c.vitesseVent + " km/h";

    document.getElementById("temperature-detail").textContent =
        c.temperature + " °C";
}

// CHECKLIST

function afficherChecklist(data) {
    const liste = document.getElementById("equipment-list");

    if (!liste) return;

    liste.innerHTML = "";

    data.equipements.forEach(item => {
        const element = document.createElement("div");
        element.className = "equipment-item";

        const label = document.createElement("label");
        const checkbox = document.createElement("input");

        checkbox.type = "checkbox";
        checkbox.dataset.id = item.id;
        checkbox.checked = item.verifie;

        const nom = document.createElement("span");
        nom.textContent = item.nom;

        const statut = document.createElement("span");
        statut.textContent = item.verifie ? "VERIFIED" : "TO CHECK";
        statut.className = "equipment-status " + (item.verifie ? "is-ok" : "is-todo");
        element.classList.toggle("verified", item.verifie);

        label.appendChild(checkbox);
        label.appendChild(nom);

        element.appendChild(label);
        element.appendChild(statut);

        liste.appendChild(element);
    });

    const progression = data.equipements.length === 0
        ? 0
        : Math.round(
            data.equipements.filter(e => e.verifie).length /
            data.equipements.length * 100
        );

    document.getElementById("checklist-progress").textContent =
        data.equipements.filter(e => e.verifie).length + " / " + data.equipements.length;

    document.getElementById("checklist-percent").textContent =
        progression + "%";

    document.getElementById("checklist-bar").style.width =
        progression + "%";
}


// ALERTES
function afficherAlertes(alertes) {
    const actives = alertes.filter(a => a.active);

    document.getElementById("alert-count").textContent =
        String(actives.length).padStart(2, "0");

    const liste = document.getElementById("alert-preview");
    liste.innerHTML = "";

    if (actives.length === 0) {
        liste.textContent = "No active alerts.";
        return;
    }

    actives.forEach(alerte => {
        const niveau = String(alerte.niveau).toUpperCase();
        const classe = /CRIT/.test(niveau) ? "critical" : /WARN/.test(niveau) ? "warning" : "info";

        const element = document.createElement("div");
        element.className = "alert-item";

        const pastille = document.createElement("span");
        pastille.className = "alert-indicator " + classe;

        const texte = document.createElement("div");
        const titre = document.createElement("strong");
        titre.textContent = alerte.titre;
        const message = document.createElement("small");
        message.textContent = alerte.message;
        texte.append(titre, message);

        const etiquette = document.createElement("span");
        etiquette.className = "alert-level " + classe;
        etiquette.textContent = niveau;

        const ack = document.createElement("button");
        ack.type = "button";
        ack.className = "ack-button";
        ack.dataset.id = alerte.id;
        ack.textContent = "ACK";
        ack.title = "Acknowledge this alert";

        element.append(pastille, texte, etiquette, ack);
        liste.appendChild(element);
    });
}

// SURVEILLANCE
function afficherSante(data) {
    document.getElementById("heart-value").textContent =
        data.parametres.frequenceCardiaque;

    document.getElementById("activity-value").textContent =
        data.parametres.niveauActivite + "%";

    document.getElementById("rest-value").textContent =
        data.parametres.tempsRepos + " min";

    document.getElementById("vigilance-value").textContent =
        data.activite.vigilance;
}

function afficherCentreSecours(data) {
    const incidents = data.incidents || [];
    const incidentsOuverts = incidents.filter(
        incident => incident.statut === "OUVERT"
    );

    const compteur = document.getElementById("rescue-count");
    const statutCentre = document.getElementById("center-status");
    const liste = document.getElementById("incidents-list");
    const derniereMaj = document.getElementById("rescue-last-update");

    if (compteur) {
        compteur.textContent = incidentsOuverts.length;
    }

    if (statutCentre) {
        statutCentre.textContent =
            data.centreControle?.statut || "UNKNOWN";
    }

    if (derniereMaj) {
        derniereMaj.textContent =
            "UPDATED " + new Date().toLocaleTimeString("fr-FR");
    }

    if (!liste) return;

    liste.innerHTML = "";

    if (incidents.length === 0) {
        liste.textContent = "No incidents recorded.";
        return;
    }

    incidents.slice().reverse().forEach(incident => {
        const element = document.createElement("div");
        element.className = "alert-item";

        const titre = document.createElement("strong");
        titre.textContent = `#${incident.id} — ${incident.titre}`;

        const description = document.createElement("p");
        description.textContent = incident.description;

        const informations = document.createElement("small");
        informations.textContent =
            `${incident.niveau} | ${incident.statut} | ` +
            new Date(incident.date).toLocaleString("fr-FR");

        element.appendChild(titre);
        element.appendChild(description);
        element.appendChild(informations);

        if (incident.statut === "OUVERT") {
            const bouton = document.createElement("button");
            bouton.type = "button";
            bouton.className = "resolve-button";
            bouton.dataset.id = incident.id;
            bouton.textContent = "RESOLVE INCIDENT";

            element.appendChild(bouton);
        } else {
            const resolu = document.createElement("p");
            resolu.textContent = "✓ INCIDENT RESOLVED";
            element.appendChild(resolu);
        }

        liste.appendChild(element);
    });
}



function afficherConditionsDepart(conditions) {
    if (!conditions) return;

    const indicateurs = [
        {
            element: "equipment-condition",
            statut: "equipment-status",
            valide: conditions.equipementVerifie
        },
        {
            element: "water-condition",
            statut: "water-status",
            valide: conditions.eauSuffisante
        },
        {
            element: "communication-condition",
            statut: "communication-status",
            valide: conditions.communicationVerifiee
        }
    ];

    indicateurs.forEach(item => {
        const carte = document.getElementById(item.element);
        const statut = document.getElementById(item.statut);

        if (!carte || !statut) return;

        carte.classList.toggle("condition-valid", item.valide);
        carte.classList.toggle("condition-invalid", !item.valide);

        statut.textContent = item.valide ? "VERIFIED" : "NOT VERIFIED";
    });

    const autorise = conditions.departAutorise;

    const statutGeneral = document.getElementById("departure-status");
    const indicateur = document.getElementById("departure-indicator");

    if (statutGeneral) {
        statutGeneral.textContent = autorise
            ? "DEPARTURE AUTHORIZED"
            : "DEPARTURE BLOCKED";
    }

    if (indicateur) {
        indicateur.classList.toggle("status-authorized", autorise);
        indicateur.classList.toggle("status-blocked", !autorise);

        indicateur.querySelector("strong").textContent =
            autorise ? "ALL CLEAR" : "ACTION REQUIRED";
    }
}


// MODIFICATION DE LA CHECKLIST
document.addEventListener("change", async event => {
    if (!event.target.matches("#equipment-list input[data-id]")) {
        return;
    }

    const id = event.target.dataset.id;

    try {
        const reponse = await fetch(
            `/api/checklist/${id}/toggle`,
            { method: "POST" }
        );

        if (!reponse.ok) {
            throw new Error("Modification impossible");
        }

        derniereSignature = null;
        await chargerTableauDeBord();

    } catch (erreur) {
        console.error(erreur);
        notifier("Unable to update this equipment.", "danger");
        derniereSignature = null;
        await chargerTableauDeBord();
    }
});

// INITIALISATION


// INITIALISATION NOMAD OS

async function initialiserNomadOS() {

    // Chargement du tableau de bord
    await chargerTableauDeBord();

    // BOUTON SOS
    const sosButton = document.getElementById("sos-button");

    if (sosButton) {
        sosButton.addEventListener("click", async () => {

            if (sosButton.disabled) return;

            sosButton.disabled = true;
            sosButton.textContent = "TRANSMISSION EN COURS...";

            try {
                const reponse = await fetch("/api/rescue/sos", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        description:
                            "Alerte SOS déclenchée depuis NOMAD OS."
                    })
                });

                const resultat = await reponse.json();

                if (!reponse.ok || !resultat.succes) {
                    throw new Error(
                        resultat.message || "Erreur SOS"
                    );
                }

                derniereSignature = null;
                await chargerTableauDeBord();

            } catch (erreur) {
                console.error("Erreur SOS :", erreur);

                sosButton.disabled = false;
                sosButton.textContent = "TRIGGER SOS";
            }
        });
    }

    // ACQUITTEMENT D'UNE ALERTE
    document.addEventListener("click", async (event) => {
        const ack = event.target.closest(".ack-button");
        if (!ack || ack.disabled) return;
        ack.disabled = true;
        try {
            await fetch(`/api/alerts/${ack.dataset.id}/resolve`, { method: "POST" });
            derniereSignature = null;
            await chargerTableauDeBord();
        } catch (erreur) {
            console.error(erreur);
            ack.disabled = false;
        }
    });

    // COMMANDES TERMINAL : adresse réelle du site + bouton COPY
    document.querySelectorAll("#terminal-commands .origin").forEach(el => {
        el.textContent = location.origin;
    });
    document.addEventListener("click", async (event) => {
        const copier = event.target.closest(".copy-button");
        if (!copier) return;
        const ligne = copier.closest(".terminal-line");
        const commande = ligne.dataset.cmd.replaceAll("{origin}", location.origin);
        try {
            await navigator.clipboard.writeText(commande);
            copier.textContent = "COPIED";
        } catch {
            copier.textContent = "CTRL+C";
        }
        setTimeout(() => { copier.textContent = "COPY"; }, 1500);
    });

    // SYNCHRONISATION : les commandes curl apparaissent ici sans recharger
    setInterval(() => {
        if (!document.hidden) chargerTableauDeBord();
    }, 3000);

    // RESOLUTION DES INCIDENTS
    document.addEventListener("click", async (event) => {

        const bouton = event.target.closest(".resolve-button");

        if (!bouton) return;

        if (bouton.disabled) return;

        const id = bouton.dataset.id;

        bouton.disabled = true;
        bouton.textContent = "RESOLUTION EN COURS...";

        try {
            const reponse = await fetch(
                `/api/rescue/${id}/resolve`,
                { method: "POST" }
            );

            const resultat = await reponse.json();

            if (!reponse.ok || !resultat.succes) {
                throw new Error(
                    resultat.message || "Erreur de résolution"
                );
            }

            derniereSignature = null;
            await chargerTableauDeBord();

        } catch (erreur) {
            console.error("Erreur résolution :", erreur);

            bouton.disabled = false;
            bouton.textContent = "RESOLVE INCIDENT";
        }
    });

    console.log("NOMAD OS : SYSTEME INTERACTIF OPERATIONNEL");
}

// Démarrage compatible avec tous les moments de chargement
if (document.readyState === "loading") {
    document.addEventListener(
        "DOMContentLoaded",
        initialiserNomadOS,
        { once: true }
    );
} else {
    initialiserNomadOS();
}


