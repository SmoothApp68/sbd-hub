---
paths:
  - "tests/banc/**"
  - ".github/**"
---

# Vérifier vite (CLAUDE.md §4 quater)

> **Règle permanente** (29-30/09/2026). Rien ne se relâche : on change la
> façon de lancer, pas ce qui est vérifié.

- **Les tests se lancent toujours sur l'état commité.** On commite, puis on vérifie.
- **Pendant le travail** : les tests unitaires ciblés (`npx jest tests/unit/…`)
  et le **banc réduit** aux sections concernées :
  `node tests/banc/seance-rapide.js --sections 7-G-sexies,7-tricies`.
  Il se déclare « BANC RÉDUIT : N section(s) sur M » et n'est jamais le banc
  complet. `--lister` donne les sections, leurs chaînes et leur durée.
- **Le banc complet, une seule fois, à la fin**, sur l'état commité, avec
  `npm test` et les trois autres bancs (routines, service worker, création du profil —
  `tests/banc/profil-creation.js`, 60-2b), à tour de rôle (`.claude/rules/bancs-a-tour-de-role.md`) :
  `node tests/banc/tout.js`. Le banc de séance y tourne en parallèle
  (6 groupes, ~5 min au lieu de ~50) ; `--sequentiel` rejoue la référence historique.
- **Sur GitHub, chaque PR joue le banc de séance UNE fois, réparti sur 3 machines** (23/12/2026, `.github/workflows/bancs.yml` ; il était joué deux fois, dont ~57 min à la file dans `banc-sequentiel`, coche disparue). Les jobs `séance k/3` jouent chacun 4 groupes (`seance-rapide.js --partie k/n`) ; le job **`banc-seance`** assemble (`--assembler`), refait la répartition depuis le banc et échoue si une seule section manque : c'est LA coche à lire. `bancs-courts` = `tout.js --sans-npm-test --sans-seance` (tous les autres bancs). Le séquentiel reste joué chaque semaine sur `main` (`bancs-nuit.yml`). Changer le nombre de machines : la liste `partie` de `bancs.yml`, rien d'autre. La règle « un banc à la fois » reste pour la machine locale.
- **CI sans gaspillage (27/11/2026)** : (1) un brouillon ne joue pas les bancs, le passage à « prête » les lance (23/12/2026, `.claude/rules/bancs-au-passage-a-prete.md`) ; (2) `npm test` ne se joue qu'une fois sur GitHub, dans le job `unit` (`tout.js --sans-npm-test`, posé seulement par `bancs.yml` ; en local `tout.js` le joue toujours) ; (3) les bancs de PR jouent sur une **horloge fixe** (`BANC_HORLOGE`, un mercredi 10 h) et **`.github/workflows/bancs-nuit.yml`** joue sur `main` le banc complet à l'heure réelle chaque nuit et, le lundi, le séquentiel et chaque frontière de date (minuit à Paris, minuit UTC, 1er du mois, dimanche → lundi, les deux changements d'heure ; depuis le 23/12/2026, le 1er du mois et le lundi partent à 0 h 05, et c'est la section `minuit` du banc de séance qui franchit minuit exprès) : **un rouge de nuit se traite le matin, comme un rouge de PR** ; (4) tout banc qui date ses séances passe par `tests/banc/horloge.js` (`tests/unit/ci-bancs-workflows.test.js`). On change la façon de lancer, jamais ce qui est vérifié.
- **Avant toute fusion d'une PR qui touche `v2/` ou un banc : les jobs `banc-seance` et `bancs-courts` de GitHub verts sur son dernier commit (les coches de la PR) ; une PR de banc : trois exécutions vertes de suite, obtenues par le bouton « Run workflow » du workflow Bancs (passages = 3), sur la branche** (24/10/2026, 161 ; bouton : 27/11/2026). Le banc ne tient plus de poignée d'élément entre deux gestes (`vive`, localisateurs), `serieMontee` attend l'ÉCRITURE de la série, et une section qui plante est suivie d'un état propre (`remettreAPropre`).
- **Attendre un banc en local** : `pgrep -f` avec le motif dans la ligne de commande se reconnaît lui-même ; attendre par nom de processus (`pgrep -x node`, `pgrep -x chrome`), comme `/home/claude/nuit/156-attendre.sh`.
- **Le banc séquentiel complet** (`node tests/banc/seance-rapide.js --sequentiel`, ~55 min) se joue chaque lundi sur `main`, plus à la fin
  de chaque chantier (23/12/2026 : sur 259 PR relues, il n'a trouvé seul aucun défaut de l'app). En local, seulement pour prouver un
  changement de groupes ou de chaînes. **Une section qui plante n'arrête ni le séquentiel ni une partie** (`sectionResistante`) :
  une exception devient un contrôle en échec « [exception] … », la section suivante joue, et le résumé liste **tous** les échecs.
- **Un seul banc à la fois** (25/10/2026, 168). `tout.js`, `seance-rapide.js`, `muter.js`, `profil-creation.js`,
  `routines-ecran.js`, `sw-navigation.js` (et `seance-ecran.js`, `journal-mesure.js`) prennent un verrou fichier commun
  (`os.tmpdir()/trainhub-banc.verrou`, PID dedans, repris si le PID est mort) et **attendent** qu'il soit libre en le
  disant (« banc en attente : un autre tourne, PID … ») : le verrou **remplace l'attente à la main**
  (`156-attendre.sh`), deux bancs ne tournent jamais ensemble. Les bancs lancés par un banc jouent sous son verrou
  (`BANC_VERROU_TENU`, pas d'interblocage ; `muter.js` le prend une fois pour tout son lot). `--sans-verrou`
  (ou `BANC_SANS_VERROU=1`) l'écarte ; la CI n'en a pas besoin (une machine par job). **Plus aucun port fixe** :
  chaque serveur de banc écoute sur un port demandé au système (`tests/banc/verrou.js`, `ecouter`).
- **Le garde-fou de vitesse** (231, 04/11/2026) : `tests/banc/vitesse.js` (627 séances synthétiques, processeur ×4, le MEILLEUR de 3 passages (le bruit ne fait que ralentir ; une vraie lenteur ralentit tous les passages), historique lu en entier avant la mesure) mesure démarrer, valider une série, passer à l'exercice suivant, ouvrir la fiche d'un exercice, et échoue au-delà de plafonds EN RAPPORT À UN ÉTALON (un calcul JS fixe mesuré dans la même page : indépendant de la vitesse de la machine ; rapports relevés × 2, écrits en tête du fichier). `tout.js` le joue SEUL avant les autres bancs (il mesure du temps) et imprime son tableau s'il échoue. Mutation : `muter.js --lot tests/banc/mutations-231.json` (banc `vitesse`), un lot à la fois — jamais deux mutations de temps ensemble.
- **Aucun test ne parle à la vraie base** (59-4, 07/10/2026). Tout navigateur de test
  s'ouvre par `Garde.lancer(chromium, …)` (`tests/banc/garde-reseau.js`) : une requête
  ou un WebSocket vers `*.supabase.co` que le faux serveur du banc n'a pas pris en charge
  est coupé et fait échouer le banc, avec son URL. `tests/unit/v2-garde-reseau.test.js`
  refuse tout fichier hors `archive/` qui lance un navigateur autrement. Les tests
  navigateur v1 sont dans `archive/v1/` : **ne pas les lancer**.
- **Les mutations** : tests ciblés et le banc qui doit les tuer, jamais le banc
  de séance complet, lancées ensemble :
  `node tests/banc/muter.js --lot mutations.json` (format dans l'en-tête du
  fichier). Chaque mutation désigne son banc — `seance` (avec ses `sections`),
  `profil-creation`, `routines`, `sw-navigation` — et ses `unitaires` ; un témoin
  porte `"attendu": "survit"`. Chacune joue dans sa copie de l'état commité
  (`git archive HEAD` dans le dossier temporaire, lien vers `node_modules`, ni
  `.git` ni `.claude/`) ; le rapport dit, par mutation, tuée ou survivante, par
  quels contrôles, en combien de temps. **Ne plus muter à la main.**
- **Le banc complet est superflu** pour un changement de texte seul (commentaire,
  spec, description de PR) ou de tests unitaires seuls. Sur GitHub, une PR qui
  ne touche que des `.md` (hors `v2/`), des maquettes ou `android/` ne joue aucun banc : `bancs-courts` et les
  `séance` sont sautés, `banc-seance` répond vert en le disant (`.github/bancs-necessaires.js`, la liste ; au
  moindre autre fichier, tout tourne ; `unit` tourne toujours). Il reste obligatoire
  dès qu'un fichier servi (`v2/`) ou un banc change.
- **Changer les groupes ou les chaînes** se prouve : `--sequentiel --rapport seq.json`
  une fois (~50 min), puis `node tests/banc/seance-rapide.js --contre seq.json` —
  mêmes contrôles, un par un.
- **Une section ajoutée au banc** qui lit l'état laissé par une autre s'inscrit
  dans une chaîne (`tests/banc/seance-chaines.json`) : sinon, en parallèle ou
  seule, elle ne rend pas ses contrôles. Le lanceur vérifie à chaque exécution
  que chaque section a été jouée, une fois.
