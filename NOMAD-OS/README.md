# NOMAD OS — Nuit de l'Info 2026 (sujet « Explorateur » + défi « curl-moi ça »)

Même application, deux clients :
- **navigateur** → tableau de bord web ;
- **curl / terminal** → version texte, 80 colonnes, UTF-8, couleurs ANSI.

Détection : en-têtes `User-Agent` + `Accept` (curl n'annonce pas `text/html`). `/mission?text` force le texte depuis un navigateur.

## Lancer
    npm install
    npm start            # http://localhost:3000
    npm test             # scénario complet (80 colonnes, SOS, démo < 10 s)

## Commandes terminal
| Commande | Effet |
|---|---|
| `curl -sL SITE/` | accueil : nom, propos, liste des commandes |
| `curl -sL SITE/cockpit` | tableau de bord à jauges |
| `curl -sL SITE/mission` `/checklist` `/meteo` `/alertes` `/sante` `/carte` `/sos` | écrans |
| `curl -sL -X POST SITE/sos -d "description=Serpent"` | **déclenche un SOS** (visible sur le web) |
| `curl -sL -X POST SITE/sos/1/resolve` | résout l'incident |
| `curl -sL -X POST SITE/checklist/5` | vérifie / dévérifie l'équipement n°5 |
| `curl -sL -X POST SITE/mission/prepare` puis `/start`, `/complete` | cycle de la mission |
| `curl -sL -X POST SITE/alertes/4/resoudre` | acquitte une alerte |
| `curl -sL SITE/demo` | démo animée de 7 s (aucune écriture) |
| `curl -sL -X POST SITE/reset` | remet la démo à zéro (à lancer avant le passage du jury) |

Windows : utiliser `curl.exe`.

## Déployer (obligatoire : un hébergeur Node.js, pas un hébergement statique)
Render, Railway, Fly.io ou un VPS. Build : `npm install` — Start : `npm start`.
Ne pas utiliser Vercel/Netlify : le disque y est en lecture seule (les données sont des fichiers JSON).
Vérifier ensuite, depuis un autre réseau : `curl -sL --max-time 10 https://VOTRE-SITE`
