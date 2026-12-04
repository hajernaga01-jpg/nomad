"use strict";
// Détecte un client "terminal" (curl, wget, HTTPie, PowerShell...) par User-Agent et Accept.
function estTerminal(req) {
  if (req.query && req.query.text !== undefined) return true;   // /mission?text pour tester depuis un navigateur
  const ua = req.get("user-agent") || "";
  const accept = req.get("accept") || "";
  if (/curl|wget|httpie|powershell|libwww|python-requests|go-http|fetch/i.test(ua)) return true;
  return !accept.includes("text/html");                          // curl n'annonce pas text/html
}
function baseUrl(req) {
  return `${req.protocol}://${req.get("host")}`;
}
module.exports = { estTerminal, baseUrl };
