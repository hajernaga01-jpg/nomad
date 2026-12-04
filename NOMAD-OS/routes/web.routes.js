"use strict";
const express = require("express");
const path = require("path");
const router = express.Router();

const terminalService = require("../services/terminal.service");
const { estTerminal, baseUrl } = require("../lib/client");

// Racine : un navigateur voit le site, curl voit l'application en version terminal.
router.get(["/", "/help", "/aide"], (req, res) => {
    res.set("Vary", "User-Agent, Accept");
    if (estTerminal(req)) {
        return res
            .status(200)
            .set("Content-Type", "text/plain; charset=utf-8")
            .send(terminalService.accueil(baseUrl(req)));
    }
    res.sendFile(path.join(__dirname, "../public/index.html"));
});

module.exports = router;
