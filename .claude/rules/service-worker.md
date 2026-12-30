---
paths:
  - "v2/service-worker.js"
  - "v2-atelier/outils/estamper-sw.js"
  - "v2-atelier/outils/minifier.js"
  - "v2-atelier/banc/serveur-pages.js"
  - "tests/banc/sw-navigation.js"
  - "tests/banc/ouverture.js"
  - "tests/unit/v2-service-worker.test.js"
  - "tests/unit/v2-estamper-sw.test.js"
  - "tests/unit/v2-minifier.test.js"
---

# Tout commit qui touche au service worker v2 (CLAUDE.md §4 bis)

> **Règle permanente, née du chantier 20.** Un service worker cassé ne se
> constate pas en CI : il casse **l'app installée, sur l'appareil, réseau
> présent**, et la seule sortie connue de l'utilisateur est d'effacer les
> données du site. Le coût d'un service worker faux n'est pas celui d'un bug —
> c'est celui d'une app qui ne s'ouvre plus.

**Les quatre vérifications, avant de fusionner. Les points 1 et 3 sont
OBLIGATOIRES ; le 3 est celui qui manquait.**

| # | Vérification | |
|---|---|---|
| **1** | Fenêtre privée, première visite → installation → rechargement → l'app s'affiche. | **obligatoire** |
| 2 | Dans la même session, en console : aucune entrée de cache ne porte `redirected: true`. | |
| **3** | Profil normal, **service worker cassé en place** → l'app revient **au premier rechargement qui suit l'installation du nouveau service worker**, sans effacer les données (sur téléphone, mettre la coquille en cache peut prendre quelques secondes ; un rechargement trop tôt retombe sur l'ancien). | **obligatoire** |
| 4 | Mode avion + rechargement → non-régression du chantier 18 (la coquille est servie, l'app démarre sans attendre le réseau). | |

Pourquoi le 3 manquait : le banc du chantier 18 ne testait que **serveur
coupé**. Or la garde qui manquait ne se voit QUE serveur allumé, sur un
hébergeur qui **canonicalise** (`/index.html` → 308 → `/`). Hors ligne, la garde
et son absence donnent exactement le même résultat — le défaut a traversé un
chantier entier pour cette seule raison. La **configuration discriminante** d'un
service worker est donc toujours : **serveur qui redirige · service worker
installé · serveur allumé**.

**En machine, avant l'appareil** (approche les quatre, ne les remplace pas) :

```
node tests/banc/sw-navigation.js        # 9 scénarios, navigateur réel, code de retour
npx jest tests/unit/v2-service-worker.test.js
```

- Le serveur de banc `v2-atelier/banc/serveur-pages.js` **imite Cloudflare Pages**, la
  canonicalisation comprise. Un banc qui sert les fichiers « normalement » teste
  un hébergeur qui n'existe pas.
- `tests/banc/fixtures/sw-chantier-18.js` est **le défaut, gardé exprès** : le
  scénario 5 l'installe pour de vrai avant de déployer la correction. **Ne le
  répare pas.**
- **Le numéro de cache est estampé au déploiement (178, diagnostic 172) ; ne plus l'incrémenter à la main.**
  La commande de build Cloudflare lance `v2-atelier/outils/estamper-sw.js`, qui remplace la valeur de `CACHE_V2`
  dans le dossier publié par `trainhub-v2-` + les 10 premiers caractères de sha256 de (chemins + octets de chaque
  fichier de `SHELL` + octets de `service-worker.js` dont la ligne `CACHE_V2` est neutralisée). Le numéro change
  donc si et seulement si ce qui est servi depuis le cache change. **Échec fermé** : le script sort en code 1 si le
  littéral `const CACHE_V2 = '…';` n'apparaît pas exactement une fois (garde-le tel quel, apostrophes simples), si
  `SHELL` est introuvable ou si un fichier de la coquille manque ; un build en échec laisse l'ancien déploiement en
  ligne. Le fichier du dépôt reste valide SANS le script (valeur de repli). Commande de build tolérante aux vieilles
  branches : `[ ! -f v2-atelier/outils/estamper-sw.js ] || node v2-atelier/outils/estamper-sw.js`.
  **La vérification 3 se fait sur la PRÉVISUALISATION construite par Cloudflare** : ouvrir `<prévisualisation>/service-worker.js`
  et lire `CACHE_V2` — il doit être `trainhub-v2-<10 hexadécimaux>`, pas le littéral du dépôt. Tests :
  `npx jest tests/unit/v2-estamper-sw.test.js`.

- **Minifier puis estamper** (203-2, 01/11/2026) : au déploiement, `estamper-sw.js` appelle d'abord `v2-atelier/outils/minifier.js` (esbuild, `minify`, sans `mangleProps`, sans carte source) sur `js/*.js` et `styles.css`, EN PLACE ; ni `vendor/`, ni `service-worker.js`, ni `index.html`. Le numéro de cache porte donc sur les octets minifiés servis. La commande de build Cloudflare ne change pas. **Échec fermé** : code 1 si esbuild (devDependency racine) manque ou si une sortie est vide ; rien n'est écrit avant que toutes les sorties soient calculées. Ne pas relancer sur un dossier déjà minifié (une 2e passe renomme encore). **Vérification 3 sur la PRÉVISUALISATION** : `/js/app.js` est minifié (une ligne, sans commentaires) ET `/service-worker.js` porte `CACHE_V2 = 'trainhub-v2-<10 hex>'`. Tests : `npx jest tests/unit/v2-minifier.test.js tests/unit/v2-estamper-sw.test.js` (mêmes `TH*` et mêmes clés sur la sortie) ; mesure : `node tests/banc/ouverture.js`.

- **Un cache, une version** (16/10/2026, 117, audit 06 #8) : un fichier de la coquille (`SHELL`) ne se met
  jamais à jour en arrière-plan — une nouvelle version n'arrive que par install/activate, dans SON cache. Le
  scénario 9 du banc joue l'installation ratée d'une nouvelle version, l'ancienne en place.

**Et la règle du fichier lui-même : AUCUN `await` SANS ISSUE DANS LE
GESTIONNAIRE `fetch`.** Un service worker cassé se remplace au rechargement
suivant ; un service worker **qui pend** est le seul cas irrécupérable — la
trappe `/__sw-off` pendrait avec lui.
