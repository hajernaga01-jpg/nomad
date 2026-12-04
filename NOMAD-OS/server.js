"use strict";
const express = require("express");
const path = require("path");

const webRoutes = require("./routes/web.routes");
const apiRoutes = require("./routes/api.routes");
const terminalRoutes = require("./routes/terminal.routes");
const { estTerminal } = require("./lib/client");
const terminalService = require("./services/terminal.service");

const app = express();
const PORT = process.env.PORT || 3000;

app.set("trust proxy", true);          // hébergeur derrière un proxy : bon protocole https dans les URLs
app.disable("x-powered-by");

app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// Fichiers statiques (css/js) sans intercepter la route /
app.use(express.static(path.join(__dirname, "public"), { index: false }));

app.use("/api", apiRoutes);            // API JSON (utilisée par le site web)
app.use("/", terminalRoutes);          // version terminal (curl)
app.use("/", webRoutes);               // racine : site web OU accueil terminal

// Route inconnue : texte pour curl, JSON pour le reste
app.use((req, res) => {
    if (estTerminal(req)) {
        return res.status(404).type("text/plain; charset=utf-8")
            .send(terminalService.erreur("Route introuvable : " + req.path));
    }
    res.status(404).json({ succes: false, message: "Route introuvable sur NOMAD OS." });
});

app.use((err, req, res, next) => {
    console.error(err);
    if (estTerminal(req)) {
        return res.status(500).type("text/plain; charset=utf-8")
            .send(terminalService.erreur("Erreur interne du serveur."));
    }
    res.status(500).json({ succes: false, message: "Erreur interne du serveur." });
});

app.listen(PORT, () => {
    console.log("NOMAD OS opérationnel sur le port " + PORT);
});
