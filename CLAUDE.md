# CLAUDE.md — SBD Hub / TrainHub

> Constitution du dépôt, lue à chaque session. Respecte-la sauf instruction explicite contraire d'Aurélien.
> **Fichier vivant — tiens-le à jour quand une convention ou une valeur du code change.**
> Fusion de l'ancien « Contexte Complet TrainHub » (détail algos/données/historique) et de la constitution
> « SBD Hub » (état v349). En cas de conflit : **le code est la source de vérité, pas ce fichier.**

---

## 0. ⚠️ LE CODE v1 EST UNE ARCHIVE — ET OÙ VIT LA VÉRITÉ

> **Le code v1 (`app.js`, 31 000 lignes, et tout `js/`) est une archive.** Il n'est ni
> réparé, ni étendu, ni pris pour modèle. **Tout se réécrit dans `v2/`.** Un `grep` qui
> remonte du code v1 sert à **constater**, jamais à réparer. Si tu trouves un gestionnaire
> v1 qui traite ton sujet, signale-le et ignore-le.

Le risque est concret et s'est déjà matérialisé : un prompt qui demande de chercher un
motif fait remonter du code mort, des surfaces non câblées et des gestionnaires à moitié
écrits — et donne l'impression qu'il faut les réparer.

**La source de vérité de l'implémentation v2, ce sont les specs de [`v2-atelier/specs/`](v2-atelier/specs/)**,
pas ce fichier et pas le code v1. Quand le code et une spec divergent, c'est le code qui a
tort. Lis [`v2-atelier/specs/README.md`](v2-atelier/specs/README.md) avant d'écrire dans `v2/`.

> **`v2-atelier/specs/CADRAGE-V2.md` prime sur toutes les autres specs en cas de contradiction.**

⚠️ **La documentation du v1 (§5 à §18 d'avant le 21/10/2026 : stack, algorithmes, données, scope de lancement,
historique) vit dans [`archive/v1/CLAUDE-V1-ARCHIVE.md`](archive/v1/CLAUDE-V1-ARCHIVE.md)**, avec le code v1
(`archive/v1/app/`), ses tests (`archive/v1/tests/`) et ses rapports (`archive/v1/audit-reports/`, `archive/v1/docs/`).
Rien de tout cela ne pilote plus quoi que ce soit : tout ce qui reste dans ce fichier s'applique.
Les commentaires du code qui citent « CLAUDE.md §7 », « §9 » ou « §11 » visent ces sections, gardées sous leur
numéro dans l'archive.

---

## 1. IDENTITÉ

**Trainbase** = nom **produit** (depuis le 18/12/2026 ; l'app s'appelait TrainHub : le nom ne subsiste que dans des identifiants internes gardés exprès — caches `trainhub-v2…`, base locale `trainhub-photos-…`, format `trainhub-mouvement/8` —, jamais dans un texte lu ; garde `tests/unit/v2-nom-de-l-app.test.js`). **SBD Hub** = nom du **repo** (`SmoothApp68/sbd-hub`, **public** — constaté le 16/11/2026 par `gh api` ; la visibilité est une décision d'Aurélien, jamais la tienne ; aucune clé secrète n'y est écrite, mais des identifiants d'utilisateurs y figurent encore : ne jamais y ajouter de donnée personnelle). Ne pas les opposer.

PWA fitness de powerlifting/powerbuilding (français), pour Aurélien et un petit groupe d'utilisateurs réels.
- Hébergement : **Cloudflare Pages**, à la racine du domaine, avec **`v2/` comme dossier publié**.
  Le préfixe `/sbd-hub/` de GitHub Pages n'a plus lieu d'être, et **le v1 n'est plus servi du tout**.
- **Le dossier publié ne contient que l'app** (59-1) ; specs, maquettes et banc vivent dans
  **`v2-atelier/`** (`specs/`, `maquettes/`, `banc/`). La garde de publication
  (`tests/unit/v2-publication.test.js`) refuse tout autre fichier dans `v2/`. Les en-têtes de sécurité
  sont dans `v2/_headers`.
  Cible : Android Chrome et iPhone (Safari, écran d'accueil), PWA installée, 380 px (l'appareil est peut-être à 360).
- Positionnement : « Data-Driven Powerbuilding — l'algorithme de force piloté par votre physiologie ».
- Modèle : Freemium + Premium (gate IA en place, Stripe à venir).

---

## 2. ⚠️ DIVISION DU TRAVAIL (CRITIQUE)

Deux Claude, rôles séparés :
1. **Claude.ai (chat + MCP Supabase)** — fait **TOUT** ce qui touche Supabase : SQL, migrations, vérif des données, RLS. Diagnostics data + décisions coaching (tours de table, §3) vivent là.
2. **Toi, Claude Code** — fais **TOUT** le travail repo : commits, PR, tests, refactors.
   **Écriture, migration et RLS sur Supabase : jamais.** En revanche la **lecture du schéma
   est autorisée** (`v2-atelier/specs/SCHEMA-REEL.md`, « Règle de travail »), précisément pour ne jamais
   coder sur des noms de colonnes non vérifiés.

**Fonctions Edge** (`supabase/functions/demander-coach/`, 160) : tu écris le code dans le dépôt, **Claude.ai les déploie** (jamais toi). Les anciennes fonctions `anthropic-proxy` et `coach-ai` (v1) ont été retirées du dépôt le 11/12/2026 (aucun appelant dans `v2/`, non déployées).

**Conséquence** : si une tâche exige une **écriture**, une migration ou une vérification de RLS, **signale-le explicitement** dans ton rapport et route cette partie via Claude.ai. Lire le schéma pour vérifier un nom de colonne est autorisé et attendu ; lire des données personnelles ne l'est pas. Les prompts de tâche arrivent en `.md` (préparés côté Claude.ai) — ton rôle : les exécuter avec rigueur.

---

## 3. MÉTHODE (non négociable)

- **Diagnostic-first** : jamais « diagnostiquer ET fixer » d'un coup. Phase 1 = diagnostic **read-only** (aucune modif) → valider la cause → Phase 2 = fix **minimal**. Un diagnostic qui finit par STOP ne modifie rien.
- **1 prompt = 1 commit atomique.** Commits séparés si un prompt demande plusieurs changements distincts. Push après chaque commit.
- **Grep les vrais noms avant d'écrire du code** — audits et mémoire dérivent. Le code réel fait foi.
- **Penser en arborescence** (règle d'Aurélien, 30/10/2026) : quand un prompt touche une notion, trouver par grep tous ses lecteurs (écrans, règles du coach, phrases, invariants, générateur, bancs, specs) et les traiter, ou dire pourquoi non ; une notion = une seule fonction câblée partout, jamais une copie.
- **Ne touche JAMAIS aux RLS.**
- **Render pur** : le rendu du Coach ne produit **aucune écriture** en base (`db` identique après deux renders). Invariante. (Dette connue : `blockStartDate` muté au render, préexistant v230.)
- **Ne génère PAS de prompt/PR non demandé.** Un chantier à la fois ; noter-pour-plus-tard plutôt que scope-creep. Signale les problèmes hors-scope sans les corriger.

### La chaîne de validation (coaching/algo)
Claude.ai (data Supabase) → **tours de table** (science sourcée, coachs, pratiquant, ergonome… de nouvelles voix à chaque tour) →
**contradicteur à froid** (un agent qui n'a pas vu le raisonnement relit la règle et ses sources pour la casser) → la règle **jouée
sur les vraies données** → toi, Claude Code (implémentation) → Aurélien (décision finale + vérif device). Ne court-circuite ni le
contradicteur ni la vérif device sur les sujets de coaching. (Décision d'Aurélien du 06/11/2026 : Gemini n'est plus consulté.)

---

## 4. CHECKS OBLIGATOIRES AVANT DE LIVRER

0. **Ne jamais pousser sur `main`.** Un ruleset GitHub « protect main » est actif (PR obligatoire, pas de force-push, pas de suppression) mais il n'exige AUCUN contrôle vert (constaté le 16/11/2026) : une PR pourrait être fusionnée sans que le banc ait fini, donc la coche `banc-sequentiel` se lit à la main avant toute fusion. Toute livraison passe par une PR, ouverte en brouillon ; seul Aurélien fusionne.
1. `node -c` sur les fichiers JS touchés.
2. **`npm test` vert.** Ajoute/inverse les tests dans le **même commit** que le fix ; vérifie que la fixture déclenche vraiment le chemin visé (un test qui ne teste pas ce qu'il prétend est pire qu'aucun test).
3. **Ne plus incrémenter `CACHE_V2` à la main** (178, 28/10/2026) : le numéro est **estampé au déploiement** par `v2-atelier/outils/estamper-sw.js` (empreinte du contenu de la coquille, §4 bis). Le littéral du dépôt n'est que la valeur de repli (local, bancs, tests) : on ne le touche plus.
4. **Livre en PR — NE MERGE JAMAIS.** Aurélien vérifie sur **device** sur vraies données avant de merger. **Non optionnel** : un lot mergé sur CI verte seule a déjà laissé passer des bugs que les tests ne voyaient pas (facteur calorique volatile, e1RM affiché au lieu du PR).
5. **La PR s'ouvre EN BROUILLON, et ne passe « prête » qu'avec le message final** (règle du 01/10/2026, 49-U14). Deux PR ont été fusionnées avant leur dernier commit : une PR prête se lit comme « à fusionner ». Tant qu'un commit, un banc ou un écart reste à venir, elle reste en brouillon ; elle passe prête dans le même geste que le message final, et la vérification sur la prévisualisation fait foi avant la fusion.

---

## 4 bis. TOUT COMMIT QUI TOUCHE AU SERVICE WORKER v2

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

---

## 4 ter. UN SEUL COACH, UN SEUL CÂBLAGE (v2)

> **Règle permanente** (29/09/2026). Le détail vit dans
> [MOTEUR §9.13 bis](v2-atelier/specs/MOTEUR-PROGRESSION-V2.md) — ne le recopie pas ici.

- **Toute nouvelle règle du coach se branche sur `planDeSeance`** (`v2/js/plan.js`) et passe les invariants de `verifierPlan` (la liste des numéros vit dans l'en-tête de REGISTRE-INVARIANTS.md, jamais recopiée ici ; I272 depuis « Les chutes », MOTEUR §9.2 ter : le plancher de la dernière série ; I168 est celui de la reprise d'une séance, MOTEUR §9.49). **Aucun écran ne calcule une décision du coach** : il lit le plan. Le registre des invariants (numéro, résumé, fonction qui le vérifie, section MOTEUR, date ; numéros réservés, retirés et trous) vit dans [`v2-atelier/specs/REGISTRE-INVARIANTS.md`](v2-atelier/specs/REGISTRE-INVARIANTS.md), avec le texte d'origine. **Le prochain numéro libre (I284 au 09/12/2026 ; I273 pris (le mauvais jour) ; I290 à I299 réservés aux grilles modulables, I290 pris) se vérifie sur `main` ET sur les PR ouvertes** avant d'en prendre un ; les définitions sont dans MOTEUR, §9.13 bis et la section de chaque règle.
- **Le seuil de l'escalier suit le rythme de l'exercice** (09/12/2026, décisions 162 et 185, MOTEUR §14 delta, I283) : UNE fonction, `Moteur.seuilDeStagnation` (N = max(4, ⌈fenêtre ÷ écart habituel de l'exercice⌉, la fenêtre suivant l'ancienneté depuis le 15/12/2026 : 21 jours jusqu'à 3 ans, 28 jours de 3 à 5 ans, 42 jours au-delà, `Moteur.FENETRES_DE_STAGNATION` ; débutant et sans rythme : 4 ; le réglage ne le module pas ; jamais à la baisse au cours d'un épisode) ; le compteur le porte (`compteur.pas`, `Moteur.pasDuCompteur`) et chaque lecteur du « 4 » (phrase, marches à n × N, repli, alléger, carte de la semaine allégée, observations) le lit ; `PAS_ESCALIER` (4) n'est que le plancher. Vérifié par `Plan.verifierSeuilDeStagnation` et `tests/unit/v2-escalier-21-jours.test.js`.
- **Les reculs supposent 1 en réserve, et la question suit la grosse série** (14/12/2026, décision d'Aurélien, MOTEUR « Delta du 14/12/2026 — la réserve supposée des reculs ») : une grosse série faite sans effort noté se suppose à `Moteur.RESERVE_SUPPOSEE_DES_RECULS` (1) pour les reculs seulement (la population protégée garde 2) ; des reculs à faire posent « Il t'en restait combien ? » sur la grosse série (motif `recul`, sauf exercice en silence, `THReserve.enSilence`, dans les 4 questions de I45). Test : `tests/unit/v2-recul-reserve-supposee.test.js`.
- **Les reculs suivent la mesure d'un recul déjà fait** (14/12/2026, décision d'Aurélien, MOTEUR « Delta du 14/12/2026 — les reculs suivent la mesure », I82) : un recul fait, d'effort noté, sous ce que la table prévoyait (visée + 2) est une seconde mesure du max du jour ; les reculs qui restent en partent (`Moteur.reculSurLeMaxDuJour(… maxMesure, chargePrecedente)`), jamais de hausse, au plus 7,5 % de moins que ce recul (`RECUL_PAS_MAX_EN_SEANCE`) ; une ligne faite garde sa charge ; effort non noté : rien ne change. Test : `tests/unit/v2-recul-mesure-en-seance.test.js`.
- **La décharge garde 60 % des séries, reculs compris** (02/12/2026, décision 134, MOTEUR §9.28 et §14.4, I19 amendé, aucun numéro de plus) : la base est `seriesRoutine` + `reculsRoutine` (figé avec lui) ; `Plan.lignesARetirer` garde la grosse série puis les PREMIERS reculs ; le recul gardé reste celui d'une semaine normale, son pari porte `allegee: true`. Vérifié par `tests/unit/v2-decharge-garde-reculs.test.js`. **Depuis le 14/12/2026** (MOTEUR « Delta du 14/12/2026 — la décharge… »), une barre principale en semaine allégée, PLANIFIÉE ou proposée par l'app (T02 Q9 A, 17/12/2026 : UNE règle pour les barres), baisse sa charge de 10 % (au cran, un cran au moins) et garde ses reps, les autres gardent leur charge et perdent 2 reps, jamais les deux ; `Moteur.consigneAllegee(…, barre, pas)` ; test `tests/unit/v2-decharge-moins-10.test.js`.
- **La décharge se décide aussi en cours de route** (17/12/2026, décision d'Aurélien, T02 Q8 A, MOTEUR « Delta du 17/12/2026 — Décharger cette semaine ») : un lien discret de l'accueil Séances écrit le MÊME pari de semaine allégée que la carte du coach (7 jours, d'origine `manuelle`), sans raison demandée ; mêmes règles, aucun invariant de plus ; « Annuler » écrit un pari d'annulation (`fondement.annule`) que `Moteur.cartesDesParis` retire pour tous les lecteurs. État du geste : `Moteur.dechargeAMain`. Tests : `tests/unit/v2-decharge-a-main.test.js`, `v2-decharge-a-main-rendu.test.js`.
- **Un mauvais jour ne déplace pas la charge de travail** (17/12/2026, décision d'Aurélien, MOTEUR « Delta du 17/12/2026 — le mauvais jour : le raté de peu », I273) : une séance qui tient la charge de la consigne reçue à une rep de la visée, dans la zone, puis finit plus léger, compte pour ce qu'elle a TENU (UNE relecture, `marquerLesRatesDePeu` dans `Moteur.consignePour` ; la consigne suivante porte `fondement.rateDePeu`) ; débutant, protégés, « Me ménager », vrai raté, séance volontairement légère : inchangés ; une 2e séance pareille confirme la baisse ; le compteur ne la juge pas. Test : `tests/unit/v2-rate-de-peu.test.js`.
- **La décharge prévue se choisit** (15/12/2026, décision d'Aurélien, MOTEUR « Delta du 15/12/2026 — la carte de la décharge prévue ») : au début de la semaine de décharge, une carte « Décharge » / « Continuer » (`Moteur.invitationDeDecharge`, `plan.invitationDecharge`) ; le choix s'écrit dans `cartes_semaine` (`decharge_<bloc>`), le défaut suit la personne (`dechargeParDefaut` : Continuer pour Muscle sous 3 ans) ; UNE lecture, `Moteur.blocsLusPourLaDecharge`, lue par le plan, le compteur et la bibliothèque. Test : `tests/unit/v2-decharge-prevue-carte.test.js`.
- **Le fil de semaines ne retombe jamais** (17/12/2026, décision d'Aurélien, JEU-V1 §2 amendé, décision 80) : UNE notion, `semaines.actives` (les semaines où une séance a commencé) ; une semaine vide met le fil en pause, il ne descend jamais, ne se dit pas, n'a plus ni gel, ni « meilleure série », ni « d'affilée » ; les paliers `serie-N` la lisent. Test : `tests/unit/v2-jeu.test.js`.
- **« J'ai mal » est retiré** (11/12 et 12/12/2026, MOTEUR deltas du 15 et du 16/12/2026) : ni bouton, ni feuille, ni carte de reprise, ni phrase du kiné, ni douleur récente ; une ancienne série `sets.douleur` reste neutre comme « Sans coach cette fois » (jamais un fait). Seule reste la ligne fixe d'urgence. Reste à retirer : le chemin des notes de séance (`notes-ia.js`, `Seance.marquerDouleur`). Test : `tests/unit/v2-j-ai-mal.test.js`.
- **La zone à ménager n'a plus aucun code** (18/12/2026, suite de la décision du 11/12, MOTEUR « Delta du 18/12/2026 — le code mort de la zone à ménager ») : le générateur ne lit plus `menager` (ni `CHARGE_ZONE`, ni `DOUX`, ni le paramètre de `choisir`), ses lignes n'ont plus de champ `menage`, `exemptsDuRaccourci`, `zonesQueChargeLExercice`, `zonesQuiEcartentLaMarche`, `phrasesDeLApercu().zones`, l'option `ecartee` de `Modele.marcheSuivante` et la clause `zoneMenagee` de `degressivePossible` n'existent plus ; I102 et I304 sont RETIRÉS (numéros jamais réutilisés). Ne PAS confondre avec « Me ménager » (`prudence(o).menager`, `menagerDeEntrees`, `versLourdInterdit`, `menager_prudent`), qui reste. La colonne `profiles.zones_a_menager` reste en base, ignorée.
- **La recherche de charge du débutant** (18/12/2026, décision d'Aurélien, MOTEUR « Delta du 18/12/2026 — la recherche de charge du débutant ») : le calage du débutant monte par sauts d'environ 25 % (`Moteur.CALAGE_SAUT_RECHERCHE`, `sautDeRecherche`, convention [K]) quand la réserve est « 3 ou + » ; `unCran` ne vaut plus que ENTRE les séances ; les chauffes du calage restent UNE règle (`Moteur.chauffesDuCalage`). Tests : `v2-calage-premiere-seance`, `v2-prudence-de-montee-191`.
- **Les séries plus légères se proposent, jamais préécrites** (18/12/2026, décision d'Aurélien, MOTEUR « Delta du 18/12/2026 — les séries plus légères se proposent ») : `generateur.js` n'écrit plus aucun recul (Les deux et l'entretien de Force en séries égales de la zone Lourd) ; `grosseParDefaut` est faux pour tous. Un recul n'existe que si la personne l'a accepté : « Séries plus légères » dans le menu ⋯ d'une barre de l'éditeur de routine (`Moteur.propositionDeReculs`, fiche `reculs`, `Routines.passerEnReculs`), la reco du coach selon le profil sur la feuille. **Règle d'Aurélien pour tout choix de coaching** : l'écran montre la reco du coach selon le profil de la personne. Tests : `tests/unit/v2-generateur-force.test.js`, `tests/unit/v2-reculs-proposes.test.js`.
- **Monter l'effort au fil du bloc est une OPTION, jamais le défaut** (18/12/2026, décision d'Aurélien, MOTEUR « Delta du 18/12/2026 — monter l'effort au fil du bloc ») : la réserve visée reste constante (`PRUDENCE.reserve`) ; sur carte acceptée (`effort_<bloc>` dans `cartes_semaine`), UNE fonction, `Moteur.decalageDEffort`, ajoute 0 à 2 crans (4 semaines de travail : +2, +1, +1, 0) aux lignes de travail Mix et Hypertrophie (jamais Lourd, séries longues, test), que `reserveVisee` lit (`o.decalage`) ; le plan passe le même décalage à chaque appel (`plan.decalage`, `monteeDesEntrees`) et la consigne compare la réserve notée à la visée de la séance LUE (`monteeEnCours`). Seulement la fiche `effortAuFilDuBloc` (Muscle, Les deux) et jamais une population protégée (débutant, 65 ans et plus, Forme). Test : `tests/unit/v2-effort-au-fil-du-bloc.test.js`.
- **Le coach IA ne reçoit que de l'entraînement** (16/12/2026, décision d'Aurélien, MOTEUR « Delta du 16/12/2026 — le coach IA… ») : liste blanche dans `sujetSensible` (copie prouvée identique dans `controle.js`), détresse = phrase fixe avec le 3114, troubles alimentaires et hors sujet = « je ne suis pas qualifié pour répondre à ça » ; `refusLocal` est lu par le chat, « Pourquoi » et la fonction, avant tout envoi. Aucun numéro d'écoute pour les troubles alimentaires. Test : `tests/unit/v2-coach-liste-blanche.test.js`.
- **« J'ai mal » est retiré** (11/12 et 12/12/2026, MOTEUR deltas du 15 et du 16/12/2026) : ni bouton, ni feuille, ni carte de reprise, ni phrase du kiné, ni douleur récente ; une ancienne série `sets.douleur` reste neutre comme « Sans coach cette fois » (jamais un fait). Seule reste la ligne fixe d'urgence. Les notes de séance ne proposent plus de douleur (`notes-ia.js` : trois genres), `Seance.marquerDouleur`/`retirerDouleur`/`occurrenceDouloureuse` n'existent plus, la série de plus ne s'arrête plus pour une « zone à ménager ». Test : `tests/unit/v2-j-ai-mal.test.js`.
- **Forme : un rowing à chaque séance** (09/12/2026, décision 167, MOTEUR §9.36 delta) : dans `generateur.js`, `forme()` place un `forme_tirage` (3 × 10) à CHAQUE séance ; `forme_tirage_vertical` reste aux séances A et C, avant lui. Rapport horizontal 1,0 (seuil de la carte d'équilibre : 0,60). Aucun invariant. Test : `tests/unit/v2-forme-rowing-chaque-seance.test.js`.
- **Forme : la poulie d'abord** (02/12/2026, Q5, MOTEUR §9.36 delta) : dans `generateur.js`, `forme_tirage_vertical` liste le tirage à la poulie avant les tractions, à toute ancienneté ; le tri par historique les rend à qui en a fait. Aucune règle, aucun invariant.
- **Le coach dit ce qu'il n'a pas lu** (27/11/2026, MOTEUR §9.54, I280) : quand la consigne repart d'une séance plus ancienne que la dernière de l'exercice, le « Pourquoi ? » le dit (« Ta séance du 26 janv. (sans coach) n'est pas lue. »). UNE fonction, `Moteur.seancesNonLues` (clé `nonLues` de `consigneDExercice`), UNE phrase, `Moteur.pourquoiNonLues`, câblées par `planDeSeance` ; vérifié par `Plan.verifierNonLues`. Aucune consigne ne change ; la colonne PRÉC. reste « la dernière fois ».
- **La dégressive à la barre** (02/12/2026, déc. 102 et 123, MOTEUR §9.15.3 delta, VOIX, I292, I144 amendé) : UNE fonction, `Moteur.regleDeLaDegressive` (vide, « N en réserve » ou « jusqu'au bout » ; la case la plus prudente gagne), lue par `planDeSeance` et recalculée par `Plan.verifierDegressiveDeLaBarre`. À la barre (`plancherDeBarre(cleDePlancherDe(…)) !== null`, le roumain compris) le coach ne remplit pas la ligne : UNE phrase, deux gestes, aucune annonce ; « Me pousser » la remplit à la réserve du plancher (1, 2 au soulevé), sauf personne protégée ; la personne protégée et « Me ménager » lisent « 2 en réserve » et ne reçoivent aucune dégressive proposée ; ailleurs « jusqu'au bout », jamais « jusqu'à l'échec ». Le détail est dans MOTEUR.
- **La reprise à 65 ans et plus** (01/12/2026, Q3 des grilles modulables, MOTEUR §9.9 delta, I290) : à 65 ans et plus connus, la reprise est longue au-delà de 28 jours (CONVENTION prudente, comme les 84 jours) ET de 2 fois l'écart habituel de l'exercice ; sans rythme, 28 jours ; les autres ne changent pas ; le réglage n'y joue pas. UN prédicat, `Moteur.repriseApres` (seuils dans `PRUDENCE.repriseAgeJours` / `repriseAgeFacteur`), lu par `repriseDe` et par `coupureDansLaFatigue` ; l'âge passe par `options.plus65` (`optionsDeConsigne`) et, pour `faits.reprisesAvantLeTest`, gelé au début de la semaine de mesure. Vérifié par `tests/unit/v2-reprise-65-ans.test.js`.
- **« Me ménager » protège, pour la sécurité seulement** (01/12/2026, déc. 103 et 124, MOTEUR §9.8 delta, CADRAGE §2 terdecies amendé, I291) : un champ À PART, `prudence(o).menager` (jamais `populationProtegee`, qui ne le lit pas ; le rythme ne change pas), lu par UNE fonction chacun : `Moteur.versLourdInterdit` (jamais « Passer à 3-5 reps », la carte de bord comprise) et `Moteur.degressivePossible` (aucune dégressive proposée). Le plafond de saut à +10 % n'est plus propre à « Me ménager » : il vaut pour TOUS depuis le 12/12/2026 (voir la puce suivante). La réserve (2, la ligne de test à 1) et le dépassement d'un cran existaient déjà. Vérifié par `Plan.verifierMenager` et `tests/unit/v2-menager-protege.test.js`.
- **La réserve visée ne dépend plus du réglage** (14/12/2026, décision d'Aurélien, MOTEUR « Delta du 14/12/2026 ») : UN bloc, `PRUDENCE.reserve` (Lourd et Mix 2, Hypertrophie et Séries longues 1, écart de la ligne de test 1 en Lourd et en Mix seulement, plafond 3), lu par `reserveVisee` ; le plancher 2 des populations protégées et les planchers de barre restent ; depuis le 19/12/2026 le bloc porte aussi `ecartSignal`, `parSeance`, `deRoutine` et `calageUnCran` (MOTEUR « Delta du 19/12/2026 »), et la table ressenti→réserve n'a qu'une lecture, `Palier.reserveDeSerie` ; « le recul de 5 % au cran » est UNE part, `RECUL_PART`. Aucun autre fichier n'écrit un nombre de réserve (`tests/unit/v2-reserve-une-source.test.js`) ; la réaction au raté lit la garde de la ligne (`gardeLigne`). Test : `tests/unit/v2-reserve-unique.test.js`.
- **Quatre zones de reps** (13/12/2026, décision d'Aurélien, MOTEUR « Delta du 13/12/2026 ») : `ZONES` = lourd 3-5 · mix 6-8 · hypertrophie 9-12 · séries longues 13-20 ; `RANGEMENT` et `COUPURES_DE_REPS` se confondent ; la clé `volume` d'avant se lit `hypertrophie` (`ALIAS_DE_ZONE`), sans réécrire la base ; le soulevé et le roumain à 8 reps sont en Mix. Ne jamais recopier ces bornes ailleurs. Tests : `v2-coupures-de-reps`, `v2-report-de-zone`.
- **Un seul plafond de saut : +10 % pour tous** (12/12/2026, décision d'Aurélien après revue : l'ACSM 2009 donne +2 à 10 % ; les 15 % n'avaient aucune source, MOTEUR §9.1.2 delta) : `PRUDENCE.plafondDeSaut` (0,10) est lu partout (dépassement, calage, I71, I73) ; il n'y a plus de plafond à part pour le débutant, l'âge ou « Me ménager », donc plus de phrase « Le saut reste limité ». Le débutant garde « un cran à la fois » (décision 142). Tests : `v2-depassement-186`, `v2-prudence-de-montee-191`, `v2-menager-protege`.
- **Le stabilisateur ne compte pas au volume** (13/12/2026, décision d'Aurélien après la relecture des conventions, MOTEUR « Delta du 13/12/2026 — conventions ») : `Semaine.sommeDesSeries` écarte les muscles stabilisateurs (`POIDS_STABILISATEUR_VOLUME` = 0 ; Henselmans : sous 40 % du stimulus, 0) ; le ¼ de `POIDS_DES_MUSCLES` reste lu par le jeu (`musclesPonderes`) et par l'AFFICHAGE des abdominaux (`volumeParMuscle(…, { affichage: true })`, le bonhomme et le relevé par zones). Plages par muscle (`construction-par-cibles.js`) : deltoïde latéral haut 20, fessiers plancher 6, ischios haut 14 (RP, séries directes). Tests : `v2-poids-des-muscles`, `v2-somme-des-series-217`, `v2-cibles-muscle`.
- **Huit groupes, une seule table** (17/12/2026, décision d'Aurélien : « tout doit être le même fil ») : `Semaine.ZONES` = quadriceps (+ adducteurs), fessiers et ischios (+ abducteurs), mollets, dos, pectoraux, épaules, bras, abdos ; chaque groupe porte son `etage` (haut, bas, ou `null` pour le tronc : générateur et équilibres le lisent). La table est lue par le radar de Volume (un octogone, `Periode.ORDRE`), les priorités (`Profil.musclesPrioritaires`), les plafonds de séries par groupe (un groupe prioritaire a ses +2), « Ton parcours », les équilibres, le bilan ET LE JEU (`Jeu.ORDRE_DES_MUSCLES` = ces huit groupes + le cardio ; plafond 87 500, K 8,75 ; ses niveaux et succès `muscle-<groupe>` se recalculent, rien n'est stocké). Il n'existe plus de zone « Jambes » : une priorité « jambes » stockée avait été convertie en « quadriceps » en base (SQL du 18/12/2026) et `Profil.prioritesDe` ne l'étend plus. **La répartition de tes séries** (`Semaine.repartitionParGroupe`, bilan de l'année) : seuls les muscles PRINCIPAUX comptent, une série se partage entre les groupes de ses principaux (1 ÷ leur nombre), les abdos gardent leur ¼ ; c'est une PART, jamais un volume. Le volume par muscle (`volumeParMuscle`, secondaires à ½) et le comptage de la semaine ne changent pas. Tests : `v2-bilans`, `v2-periode`, `v2-priorites-plafond-163` ; les écarts du fichier de cas de 60-6 sont dans `fixtures/ecart-8-groupes-60-6.json`.
- **Une seule charge effective** (12/12/2026, décision d'Aurélien, REGLES-DE-COMPTAGE §4 delta) : UNE fonction, `Modele.chargeEffective` (`coef_pdc` de la fiche × poids du jour + lest − aide ; tractions et dips 100 %, pompes 64 % : conventions lues dans `exercises.coef_pdc`), lue par `Bilan.volumeDetail` pour le récap, le détail et les bilans ; le poids du jour vient de `Poids.poidsALaDate` (14 jours). Sans poids connu, la série n'est pas comptée ET l'écran le dit (`Modele.phraseNonComptees`). Aucun autre fichier ne multiplie une charge par des reps pour un tonnage. Test : `tests/unit/v2-charge-effective.test.js`.
- **Le recul raté et le jour sans** (20/11/2026, MOTEUR §9.39 (6), §9.28 et §9.42 bis, I255) : un zéro à ou sous la charge de travail ouvre UN jour sans, neutre pour la suite ; un recul « manquée » garde son type et reste hors volume et stagnation. Une seule fonction, `Moteur.consigneApresUnZero` (`jourSansDe`) ; vérifié par `Plan.verifierJourSans` ; le détail est dans MOTEUR. Depuis le 25/11/2026 (yo-yo du zéro) : le jeton n'est relevé que par une séance ordinaire réussie, jamais par le retour imposé, et une règle B le consomme.
- **Le générateur classe, il n'exclut pas** (02/12/2026, MOTEUR §9.37 bis, Q47) : les candidats d'historique se trient par ancienneté (`faits.recentsDesExercices`, les 4 dernières semaines d'abord) dans `choisirBrut` ; un exercice déjà fait n'est JAMAIS retiré (60-1, `faisable`). Sans jour déclaré, la phrase hybride est un conseil, pas une promesse (Q46, §9.37).
- **Une seule façon de classer une erreur d'envoi** (02/12/2026, lot D2, MOTEUR « Delta du 02/12/2026 ») : UNE fonction, `Attente.classerLErreur(e, contexte)` (`refus` · `panne` · `session`), sur le CODE PostgreSQL / PostgREST (le statut HTTP n'arrive pas à la file) ; les codes passagers (`57014`, `40001`…) sont une panne, jamais un refus ; une session expirée attend la reconnexion ; un code inconnu est compté et refusé au 8e essai (`PLAFOND_INCONNUS`). Le social, le profil et le groupe la lisent et gardent chacun leur suite ; aucun minuteur nouveau. Test : `tests/unit/v2-file-classement.test.js`.
- **« C'est mon maximum » resserre les chauffes du programme du coach** (18/12/2026, T02 Q40, MOTEUR « Delta du 18/12/2026 ») : dans `Moteur.propositionDeChauffes`, branche `tempsMax` (`Moteur.disaitSonMaximumDeTemps`, `entrees.tempsReponse`) : 1er exercice du muscle = montée complète (une marche à ≥ 9 reps), ensuite la règle « peu de temps » à ≤ 8 reps, rien à ≥ 9 reps ni au poids du corps ; seulement la raison `programme` ; la demande lit la même table (I185). Reste : la durée affichée sans les chauffes. Test : `tests/unit/v2-chauffes-une-montee.test.js`.
- **Une consigne de geste, seulement là où une étude l'a testée** (19/12/2026, X07, Q57 B, carte du 16/12 « A ») : `Modele.consigneDeGeste(index, slug)` lit une table de données par `mouvement` et `equipement` (jamais par slug) : squat à la barre « Envoie la barre vers le plafond. », soulevé de terre à la barre « Pousse le sol pour décoller la barre. », chacun avec sa source dite en clair (« Source faible… »), sous les étapes de l'onglet « Comment faire » (`rendreCommentExo`) ; jamais en séance, jamais une partie du corps, rien pour un mouvement sans étude (couché, rowing, dips, tractions…). Un mouvement s'ajoute à la table seulement avec une source pour CE mouvement. Test : `tests/unit/v2-consigne-de-geste.test.js`.
- **Un seul « repos court »** (02/12/2026, Q39, MOTEUR §9.27 bis delta) : UNE fonction, `Moteur.reposCourt(reel, cible, grand)` (sur un gros mouvement, moins de 120 s quel que soit le réglage ; sinon moins de 75 % de la cible, ou de 120 s sans cible), lue par la ligne du repos d'un gros mouvement qui stagne (I76) et par la réaction sous un raté (cas A) ; aucun autre seuil de repos « court » ne s'écrit ailleurs. Test : `tests/unit/v2-repos-court-q39.test.js`.
- **La mobilité dit son silence** (02/12/2026, MOTEUR §9.31 delta, I98) : refuser 3 fois la mobilité la met en silence 4 semaines, DIT une fois (« Je ne te propose plus la mobilité pendant 4 semaines. », `Moteur.phraseDuSilenceDeLaMobilite`) avec « Annuler » ; elle revient seule ensuite. C'est la mémoire des chauffes (`Plan.refuserChauffes`, `miseEnSilence`, `Moteur.chauffesEnSilence`), au seuil de 3 (`Moteur.seuilDeSilence`) : ne jamais en écrire une seconde, plus de « définitif sans un mot ».
- **Un seul repos conseillé** (20/11/2026, MOTEUR §9.52, I256 à I266) : UNE fonction, `Moteur.reposConseilleDeBase` (sous `GARDEES`), calcule le repos de la molette ; le plan l'expose (`x.reposConseille`), l'écran le lit et n'écrit jamais. **Depuis le 02/12/2026 (décision 126, I259 amendé)** le conseil arme le minuteur dans UN seul cas : quand AUCUN repos n'est réglé (`Plan.reposApres`, `Plan.reposEstConseille` ; la barre dit « conseillé », « Passer » l'arrête pour l'exercice) ; un repos réglé, même à 0, garde son comportement. Les durées passent par `Modele.secondes` / `mmss`. Le détail est dans MOTEUR.
- **Un gros cran ne se teste qu'une fois à 65 ans et plus ou en « Me ménager »** (02/12/2026, décisions 105 et 125, MOTEUR §9.7 bis delta, I293) : UNE fonction, `Moteur.essaisDuGrosCran` (1 essai pour cette population au-delà de 10 %, 2 pour tous les autres, le débutant et Forme compris) ; raté, la consigne TIENT (`progression` jusqu'au haut + 6, aucun retest d'office, la carte des leviers tout de suite, I68 amendé) ; « Retenter » en est le dernier levier, un geste de la séance (`gros_retente`, annulable, `Plan.retenteDe`) qui pose UNE série au cran, une fois par épisode, sans toucher la routine. Vérifié par `Plan.verifierGrosCran` (avec les entrées) et `tests/unit/v2-gros-cran-un-essai.test.js`.
- **Une seule montée de chauffe** (20/11/2026, MOTEUR §9.15, §9.15.5, §9.17 et §9.41 delta, I244 à I250) : UNE fonction, `Moteur.monteeDeChauffe` (sous `GARDEES`), calcule toute montée (routine, coach, proposition, « + Chauffe », « peu de temps »). `routine_exercises.chauffes_du_coach` est une colonne FACULTATIVE (migration Claude.ai). Vérifiée par `verifierLaMontee` (`plan.js`) et `tests/unit/v2-chauffes-une-montee.test.js` ; le détail est dans MOTEUR.
- **Une série à 0 rep, une seule réaction** (19/11/2026, MOTEUR §9.39 et §9.42 bis, I236 et I237) : toute série validée à 0 rep avec une charge > 0 (`Modele.estZeroDeTravail`) a SA réaction Z1 / Z2 (`Moteur.reactionAuZero`), la même partout ; aucune fourchette ni « garde » sous un 0 rep. Le détail est dans MOTEUR.
- **« Parler au coach »** (11/12/2026, ECRAN-SAISIE §3.10 quinquies) : le chat comprend une phrase, il n'écrit rien. Tri LOCAL d'abord (`Parler.trier`, `sujetSensible` : santé, alimentation, corps ne partent JAMAIS ; la liste est la MÊME que « Pourquoi » et sa copie de `assistant.js` est prouvée identique), puis la fonction `demander-coach` en mode `comprendre` (outil forcé, clés prises dans les listes du Profil construites par `Parler.listesPourLeModele`, jamais recopiées ; sortie revérifiée côté fonction et côté app). La puce ouvre une feuille EXISTANTE pré-remplie (`pre`, un brouillon : rien ne s'écrit avant « Valider »). Colonne `profiles.coach_parler_accord_a`, facultative. Tests : `v2-parler-controle`, `v2-parler`, banc `saisie-avis` (`[PAC]`), `mutations-parler.json`.
- **Winter Arc, un contrat facultatif** (12/12/2026, BILANS-V2 delta § 4 bis) : `profiles.winter_arc` (jsonb NULL, facultative ; NULL = pas de défi) s'écrit par `poserProfil` seulement ; UNE fonction de fenêtre, `faits.meilleureSerieDeTravail`, lue par le départ (mois d'avant `debut`, mouvement sans série omis) et par l'arrivée (`debut` au 31/12) ; la carte de Progression et l'écran `winter` de « Ton année » (avant la plaque, seulement si un mouvement a monté) LISENT, des faits sans reproche ni assiduité ; « Abandonner » = `null`. Test : `tests/unit/v2-winter-arc.test.js`.
- **L'ordre de « Remplacer »** (18/12/2026, X08, MOTEUR « Delta du 18/12/2026 — l'ordre de « Remplacer » ») : UNE fonction, `Seance.exercicesProposes` ; d'abord ce que la personne a déjà mis à la place au moins 2 fois (`faits.remplacementsDe`), puis les exercices faits (le plus récent d'abord ; le muscle étiré ne passe plus devant), puis les jamais faits (matériel, muscle étiré, nom) ; rien n'est retiré, aucune règle d'objectif ; `gestes[].rang` et `lignes` s'écrivent avec le choix. Test : `tests/unit/v2-ordre-de-remplacer.test.js`. **La ligne « pourquoi »** (18/12/2026) : sous un remplaçant mis au moins 2 fois à la place, « Tu l'as mis N fois à la place » (`Seance.phraseDeLHabitude`, `foisChoisi`), puis « Dernière fois… » ; aucune autre phrase.
- **La phrase des premiers gains** (18/12/2026, T02 Q1, décision d'Aurélien, ECRAN-SAISIE delta du 18/12) : au récap de la première séance d'un débutant, une fois, « tes gains de force viennent en grande partie du système nerveux » (`Profil.phraseDesPremiersGains`, `faits.recapDeLaSeance(...).premiere`) ; aucune colonne, aucune promesse. Test : `tests/unit/v2-premiers-gains.test.js`.
- **La marche de plus du débutant** (17/12/2026, décision d'Aurélien, MOTEUR « Delta du 17/12/2026 — la marche de plus du débutant ») : la carte « Changer un accessoire » (`Generateur.variationsDuBloc`) s'ouvre au débutant sans bloc, par fenêtre de 28 jours (`Generateur.fenetreDuDebutant`), après 8 semaines de suite (stagnation ou non), pour une seule marche de l'échelle du matériel et jamais une poussée du pectoral aux haltères. Depuis le soir du 17/12/2026 : du tirage vertical, la marche est la première marche de l'échelle des tractions (assistée, machine d'abord) et trois « Plus tard » sur un exercice font taire la carte pour lui. Test : `tests/unit/v2-variation-bloc.test.js`.
- **Le widget d'accueil lit un aperçu, jamais l'app** (17/12/2026, ECRAN-PROFIL delta « widget d'écran d'accueil ») : l'aperçu de la prochaine séance (`widget_apercu.payload`) est le plan de `planDeSeance` sur `laSeanceDAujourdhui`, calculé dans l'état isolé du rejeu (`calculerLApercuDuWidget`), mis en mots par `THWidget.apercu` (la mesure de l'exercice décide : jamais « 0 kg »). L'app l'écrit à « Terminer » et à l'ouverture au-delà de 6 h, SEULEMENT si un lien existe (un `update`). Le lien est un jeton de 32 octets dont seule l'empreinte SHA-256 est stockée, affiché une fois ; le pont est `functions/api/widget.js` (racine du dépôt, pas `v2/`). Test : `tests/unit/v2-widget.test.js`.
- **« Passer en cycles » suit le niveau** (17/12/2026, Q13 B, MOTEUR « Delta du 17/12/2026 — Passer en cycles ») : `Generateur.carteCycles` est fausse tant que `debutant` (`Profil.estDebutant`) ; l'écran du changement de niveau ne cite la carte que pour les spécialités à cycles (`Profil.lignesDeCeQuiChange(de, vers, objectif)`). Test : `tests/unit/v2-carte-cycles.test.js`.
- **La reco du coach sur un choix** (18/12/2026, décision d'Aurélien, MOTEUR « Delta du 18/12/2026 — la reco du coach sur chaque choix ») : UNE source pure, `THReco` (`reco.js`) ; données dans la fiche de spécialité (`reco.seances`), sources dans `Moteur.SOURCES` (`reco.*`) ; `rendu.js` pose la note « Conseillé pour toi » (`noteDeReco`) ; sans source lue, aucune reco ; un désaccord ne bloque pas et ne reproche rien. Tout nouveau choix de coaching passe par là. Test : `tests/unit/v2-reco-du-coach.test.js`.
- **La garde d'architecture** : `tests/unit/v2-architecture.test.js` lit le source de
  `v2/js/` et `v2/index.html`. Une fonction de calcul du coach (liste `GARDEES`) ne
  s'appelle que depuis son module, `plan.js`, ou un fichier inscrit pour elle dans
  `AUTORISATIONS` **avec sa raison** (depuis 181, une autorisation peut être **par fonction appelante** : un objet `{ fonction: raison }` à la place de la raison, comme pour `consigneDExercice` ; les dégels de consigne d'`app.js` sont listés et un septième échoue). L'élargir est un geste conscient, dans une PR
  qui le justifie — jamais un contournement silencieux. Une entrée sans appel fait
  aussi échouer le test : la liste dit ce qui est. **Depuis le 17/10/2026 (124, audit 06 #5)**, toute
  fonction de `moteur.js` lue hors du moteur et du plan doit être inscrite — dans `GARDEES` (une décision
  du coach) ou au registre `NOTIONS` (un fait, un format, avec ses lecteurs) : sinon la garde échoue.
- **Un seul formateur** (MOTEUR §9.51 quater, I197 à I201) : un poids, un volume, un pourcentage, un jour, une durée s'écrivent par UNE fonction de `v2/js/modele.js` (`kgTexte`, `kgListe`, `tonnesTexte`, `pourcentTexte`, `jourDit`, `quantieme` — « 1er » seulement le 1er du mois —, `dureeEnMinutes`) ; jamais un suffixe « kg » ou « t », un `Math.round(x * 10) / 10` d'affichage ni un `getDate()` suivi d'un mois écrits à la main (garde NOTIONS `interditAilleurs`, exceptions motivées). ⚠️ Arrondi d'affichage ≠ arrondi de calcul : ces fonctions rendent du texte, aucune ne touche un calcul. Dette notée : les phrases du coach de `moteur.js` (« 33 % », « kg. ») et leurs fixtures de simulateur, les pluriels (F-16), les zones (F-06).
- **« Ton corps » dans le bilan** (17/12/2026, décision d'Aurélien, ECRAN-PROFIL delta du 17/12) : facultatif, rien par défaut. Le réglage est `profiles.bilan_corps` (`Profil.bilanCorpsDe`, jamais lu ailleurs) ; UNE fonction de faits, `faits.corpsDeLAnnee` ; deux écrans seulement si choisis ET s'il y a de quoi dire (poids : courbe des moyennes mensuelles, ≥ 2 mois ; mensurations : silhouette, zones mesurées ≥ 2 fois), `annee.js` (`ecransDuCorps`) écrit les mots, aucun jugement ni couleur de gain, jamais de photo. Test : `tests/unit/v2-carnet-bilan-corps.test.js`.
- **Ton année en 3D** (11/12/2026, BILANS-V1 delta « séquence servie », BILANS-V2 §8 et §9) : `annee.js` assemble `ecran.donnees` (rien ne se calcule dans un écran), `bilan3d.js` les monte en `iframe.srcdoc` (scripts et feuilles externes, CSP sans `unsafe-inline`), chargé à la demande ; `faits.medaillesDeLAnnee` CHOISIT seulement les trois médailles du premier plan sur `medaillesParNiveau` (aucun second calcul) ; la photo par écran passe par `Annee.partager`. **La photo et la vidéo montrent l'écran tel qu'on le voit** (17/12/2026, retour d'Aurélien) : l'écran rend LUI-MÊME son texte (`THBilanEcran.texteEnImage` : son DOM, ses feuilles et la police embarquée, par un SVG `foreignObject`, animations coupées) et son canevas 3D fondu comme à l'écran (`masque`) ; l'hôte les pose sur le fond, l'écran entier visible, sans jamais refaire un texte (texte illisible : le 3D seul). **La vidéo** (un clip par écran, jamais tout le bilan) : sous « Partager », Image / Vidéo ; elle dure la durée propre de l'écran plus 1,2 s (12 s au plus), l'écran répond à `cadre` (un `ImageBitmap` transféré) et, tant que `texteDebut` n'est pas suivi de `texteFin`, renvoie son texte rafraîchi (`texte`, 6 par seconde au plus) ; l'hôte (`bilan3d.js`) enregistre (MediaRecorder, 720 × 1280, MP4 sinon WebM) ; ni l'ouverture, ni un écran sans 3D, ni le mouvement réduit. Test : `tests/unit/v2-bilan-video.test.js`. Le service worker et `SHELL` ne bougent pas ; le lecteur 2D reste le repli. Test : `tests/unit/v2-bilan-annee-3d.test.js`.
- **Ta semaine et tes équilibres** (188-1, MOTEUR §9.27) : `v2/js/equilibres.js` (`THEquilibres`) est pur ; l'écran lit l'analyse et ne calcule rien. Les gestes d'une séance s'écrivent par `Seance.noterGeste`, jamais ailleurs ; les réponses aux cartes par la file (`poserProfil`). Aucune cause n'est devinée, aucune règle ne fixe un nombre de séries ; une proposition passe par le chemin des routines et s'annule.
- **La routine apprend de tes gestes** (16/11/2026, MOTEUR §9.27 quater, I208 à I213 et I217 à I219) : dans `equilibres.js`, UN décompte (`gestesRecurrents` ← `gesteDeLExercice`, `decompteDuGroupe` ; registre `NOTIONS`), au même rôle (`Routines.roleDansLaRoutine`) sur toutes les routines ; l'écriture sur un geste est relue par `Equilibres.verifierRetrait`, « Annuler » rend tout. Vérifié par `Equilibres.verifierGestes`, jamais par `verifierPlan`. Le détail est dans MOTEUR.
- **Où va un exercice ajouté par une carte** (09/12/2026, décision 165, MOTEUR §9.27 Placement, I289) : UNE fonction, `Equilibres.ajoutPropose` ; jamais une routine qui porte déjà l'exercice ou un frère (`Modele.freresDe`) ; à égalité du côté, du muscle et de la fréquence, la plus COURTE après l'ajout (`Moteur.dureeEstimee`, estimation fiable seulement) ; la carte dit « +N min » (`Modele.dureeEnMinutes`) ou rien. Vérifié par `tests/unit/v2-placement-routine-courte.test.js`.
- **« Le coach te dit » sur l'accueil** (16/11/2026, MOTEUR §9.27 Placement, I214 et I215) : UNE carte, choisie par `Equilibres.carteDeLAccueil` (le même objet que dans « Ton parcours »). Vérifié par `Equilibres.verifierCarteDeLAccueil` et `tests/unit/v2-coach-accueil.test.js`. Le détail est dans MOTEUR.
- **Un seul mois** (PR B de « un seul max et un seul mois », 15/11/2026, MOTEUR §9.51 ter, I178 et I194 à I196) : « il y a / dans N mois » est une DATE et ne se calcule que par `v2/js/periode.js` (`THPeriode`) ; une DURÉE reste en jours et se nomme (`THPeriode.JOURS_DE`). **Garde** (`v2-architecture.test.js`) : aucun `setMonth`, `setFullYear` ni `getMonth() ± k` (k ≥ 2), aucune durée de mois ou d'année littérale hors de `periode.js`. `periode.js` se charge AVANT `moteur.js` (`index.html`, bancs, tests). Le détail est dans MOTEUR.
- **« Sans coach cette fois » par exercice** (MOTEUR §9.41 ter, I202 et I203) : la marque `sans_coach` est DISTINCTE de la douleur ; `Seance.occurrenceSansCoach` est LE prédicat du silence et de la neutralité, `Seance.marquerSansCoach` la pose, aucune lecture directe de `.sans_coach` hors `seance.js` (garde d'architecture, `NOTIONS`). La colonne `sets.sans_coach` est facultative tant que la migration (Claude.ai) n'est pas passée. **La réponse « Sans coach cette fois » de la carte de reprise (§9.20) pose cette même marque, jamais `douleur`.**
- **65 ans et plus en Force : la semaine est bornée** (14/12/2026, décision d'Aurélien) : `Generateur.joursDeForce` plafonne la semaine à 3 séances (moins d'un an, 3 × 5 sur les barres) ou 4 (plus d'expérience, le programme d'un adulte, grosse série gardée) quand `plus65 === true` ; âge inconnu, aucun effet ; le plafond de 4 est une convention [K]. La phrase : `Generateur.phraseDuPlus65`. Test : `tests/unit/v2-generateur-force.test.js`.
- **Forme : les jours en plus répartissent le même travail** (14/12/2026, décision d'Aurélien du 11/12 « au-delà de 3, des séances plus courtes » ; [K]) : à 4 à 6 jours, `Generateur.gabaritDeForme` garde le choix et répartit le travail des 3 séances (mêmes mouvements, mêmes séries, jamais deux fois le même mouvement dans une séance) sur N séances (`repartirLaForme`) ; dose d'équilibre des 65+ inchangée ; phrase `Generateur.phraseDeLaSemaineDeForme` (« Tu en as choisi N : je répartis le même travail sur des séances plus courtes. Ton choix est gardé. »). Test : `tests/unit/v2-forme-sante.test.js`.
- **Force à 5-6 jours : les jours en plus sont des accessoires réglés sur la semaine** (14/12/2026, recherche + contradicteur dans `recherche/FORCE-5-6-JOURS-*`) : aucun lift de plus qu'à 4 jours (à volume égal la fréquence change peu la force, Ralston 2018 [S]) ; le jour 5 est à dominante tirage (`HAUT_DU_CORPS_FORCE`), le jour 6 = ischios, mollets, tronc, sans presse ni hip thrust (`BAS_DU_CORPS_FORCE`) ; convention [K]. Les deux ne change pas. Test : `tests/unit/v2-generateur-force.test.js`.
- **Calisthénie à 5 et 6 séances** (14/12/2026, décision d'Aurélien sur la maquette de nuit ; recherche/calisthenie-modeles/R-MODELES-5-6-SEANCES.md ; tout [K], aucun programme publié) : `Generateur.seancesDeCalisthenie` (jusqu'à 4 : le corps entier d'avant ; 5 : Haut A · Bas A · Haut B · Bas B · Volume haut, deux jours de figure (séances 1 et 3) ; 6 : les 5 plus une séance légère FACULTATIVE sans figure) ; moins d'un an, 65 ans et plus et « Me ménager » restent à 4 séances au plus, et le coach le dit (`phraseDeLaSemaineDeCalisthenie`). Volumes indicatifs, environ 8 à 12 séries par groupe. Test : `tests/unit/v2-calisthenie-generateur.test.js`.
- **La voie tôt et les jours avec la durée** (15/12/2026, décision d'Aurélien, QUESTIONNAIRE §8.zzz) : avec des séances et sans routine, « Ton programme » suit « Ce que je sais » (`Questionnaire.voieTot`) ; le parcours complet n'a plus d'écran 8b, les jours se posent sur l'écran du temps (`Questionnaire.joursAuTemps`, faux seulement pour « Garder ce que je fais », qui saute aussi les priorités mais garde la salle). Tests : `v2-questionnaire`, `v2-moins-combien`.
- **Le départ des pompes** (02/12/2026, Q45, QUESTIONNAIRE §8 delta) : `Generateur.departDeCalisthenie` part des pompes dès 8 d'affilée (`POMPES_SEUIL_GENOUX` = 7, une convention) ; les tractions et les dips ne changent pas. Aucun invariant.
- **Essayer la marche** (16/11/2026, MOTEUR §9.17 bis delta, I49 réécrit, I220 à I223) : en reps, « Essayer <marche> » REMPLACE les séries restantes (`Seance.essayerMarche`), « Annuler » les remet ; la routine ne change qu'en fin de séance, marche tenue (`Moteur.marcheTenue`), sur « Oui ». Le détail est dans MOTEUR.
- **Le plancher d'un gros cran d'isolation** (02/12/2026, MOTEUR §9.7 bis) : `isolation` traverse `consigneDExercice` jusqu'à `consigneApresAFond` (la liste d'options l'écartait : plancher 6 au lieu de 8 en Hypertrophie) ; une seule fonction, `plancherDuGros`. Test : `tests/unit/v2-gros-cran-isolation-exercice.test.js`.
- **La tête d'un exercice : 3 + 1** (21/11/2026, chantier « Simplifier » pilote, ECRAN-SAISIE §7 quinvicies quater, MOTEUR §9.53, I269 à I271) : l'en-tête d'un exercice porte au plus trois éléments et UNE carte de décision à la fois (`x.file`, `Plan.tetesDuPlan`) ; la ligne grise est la forme COURTE écrite par le moteur (`Moteur.grisCourt`), jamais coupée par `rendu.js`. Aucune décision du coach ne change. Vérifié par `Plan.verifierTete`, `tests/unit/v2-simplifier-3plus1.test.js` et `tests/banc/tete-3plus1.js`.
- **Le bonhomme des muscles** (218, maquette-bonhomme-v2) : `v2/js/silhouettes.js` (`THSilhouettes`) est un module de DONNÉES (tracés
  homme/femme, avant/arrière, MIT © 2022 ELABBASSI Hicham — crédit et licence dans Profil › À propos › Crédits, `mentions.js`) et la lecture
  d'un volume par partie dessinée. Il ne compte rien : la carte vit en haut de « Volume par muscle » (220) et suit la semaine affichée : son volume est `faits.semaineDe(…).muscles` (→
  `Semaine.volumeParMuscle` → la somme unique `Semaine.sommeDesSeries`). Épaules = 3 deltoïdes, Dos = haut du dos + grand dorsal, abducteurs
  sans tracé (liste seulement) ; une teinte (`--teinte`), aucun seuil ; le sexe du dessin est une préférence d'appareil (`th-silhouette`).

- **Le superset par tours** (261, ECRAN-SAISIE §7 quinvicies ter) : en séance, un superset s'affiche en blocs CHAUFFE / SEUL / TOUR n ; l'ordre se calcule dans `v2/js/tours.js` (`THTours.ordonner`, pur, aucune décision du coach), `rendu.js` le pose. Une série garde sa place (le tour = son rang dans SON exercice) ; le bloc SEUL ne naît que de séries d'un même exercice faites d'affilée en tête de `validee_a`. Aucune mise en avant de la série qui arrive, aucun rail vert. Le mode programme (éditeur) garde `{ entrelacer: true }`.
- **L'état du compte ne se vide qu'à un endroit** (P0, 28/11/2026, synthèse vague 3 §1.1) : `viderEtatDuCompte(pour)` dans `app.js` (`'memoire'`, `'session'`, `'changement'`, `'quitter'`), appelée par `garantirProprietaire`, `deconnecter`, `sessionTerminee` (le SDK) et `arreterLEntree` ; la mémoire par UNE liste (`oublierLaMemoireDuCompte`, `localVide`), avant toute attente du disque ; les clés d'appareil du compte par `Quitter.effacerReglagesDuCompte` (effacement par défaut, sauf `CLES_DE_L_APPAREIL` et `PREFIXES_PAR_COMPTE`) ; les magasins du cache PARCOURUS (`Cache.nomsDesMagasins`), jamais listés. Un propriétaire du cache illisible ARRÊTE l'entrée (sauf base tenue par un autre onglet, 117). Une variable d'état ou une clé `th-v2…` nouvelle s'inscrit là. Tests : `tests/unit/v2-comptes-etanches.test.js`.
- **`app.js` ne se découpe pas** (diagnostic H1, 04/11/2026) ; toute nouvelle grosse fonctionnalité naît dans son propre module pur (`faits.js`, `equilibres.js`), `app.js` câble.
- **Le module des faits** (58-1) : l'assemblage des faits (séances et séries, records d'une séance,
  d'un mois, du jour, le dernier record, la semaine affichée, les exercices faits) vit dans
  `v2/js/faits.js`, avec ses mémos ; les écrans — et le jeu — le **lisent**, aucun autre fichier ne
  déclare un de ces faits (garde « un fait ne se déclare que dans `faits.js` », registre `NOTIONS`).
  **Les mémos suivent une Édition** (D4, 02/12/2026, MOTEUR §9 delta) : leur clé est `cleDuCorpus(c)`, la RÉFÉRENCE de `c.seances` et `c.series` (+ longueurs). Ces tableaux se RÉASSIGNENT toujours, jamais de `push` ni `splice` en place : une Édition à comptes égaux invalide les mémos, sans Édition ils servent. Pas de compteur de version.
- **Les paris de Décharge ne se comptent pas** (« Les mots disent vrai » PR 3 bis, MOTEUR §9.46) : le compte « le coach en a tenu N sur M » passe par `Bilan.compteLe` (un pari `allegee` n'est pas une vérification), à la lecture seulement ; `faits.parisRatesALaSuite` les lit toujours. Un lecteur du compte qui filtre à sa façon est un doublon.
- **La guilde ne publie pas l'assiduité sans l'avoir demandée** (02/12/2026, décision 112, SOCIAL §6.4 delta) : `seances` et `prevues` de `guilde_scores` ne partent que si le défi de la semaine est « Chacun fait ses séances prévues » ; sinon `0` et `0` (colonnes `NOT NULL`). UNE fonction, `Social.scoresPourLeDefi`, appelée aux deux publications d'`app.js` ; `faits.scoresDeGuilde` ne change pas.
- **Une série récente trop courte ne pose aucune charge** (02/12/2026, déc. 140 / Q22, QUESTIONNAIRE-COACH-V2 §3 bis delta, MOTEUR §9.21) : au questionnaire, une série tapée sous la visée de la place (140 × 3 pour 6 à 8 reps) ne pose aucune `charge_cible_kg` et le calage s'ouvre (I72) ; à la visée ou au-dessus, le départ d'avant. UNE fonction, `departRecentDe(slug, visee)` (`app.js`, lue par `deduiteDuProgramme`) ; aucune colonne, la série tapée n'est écrite nulle part. Vérifié par `tests/unit/v2-serie-recente-courte.test.js`.
- **Les paris en coulisse** (29/11/2026, MOTEUR §9.55) : « le coach en a tenu N sur M » ne vit QU'À UN endroit, Profil › À propos › « À propos de ton coach » (`faits.parisDuCoach` → `Bilan.compterParis` → `Bilan.compteLe`, un seul compte depuis le début, jamais par période) ; le récap de fin de séance, la story du mois et de l'année et le bloc de Progression n'en portent plus. L'écran lit, ne calcule rien ; `predictions` reste immuable, rien n'est écrit.
- **Le journal des records** (58-2, MOTEUR §9.23, table `records`) : il ne calcule rien — ses lignes
  sortent de `faits.js` (`journalDuJour`, `journalDeLaSeance`) et il se **lit** par `recordsDuJournal`.
  Il ne s'**écrit** que par la file (`poserJournal` → `executer` → `THDonnees.ajouterRecords`, un ajout
  `ON CONFLICT DO NOTHING`, jamais un upsert qui modifie : `records_immuable`) ; la garde « un seul
  écrivain » (`v2-architecture.test.js`) refuse tout autre chemin.
- **Une seule médaille, un seul niveau** (11/12/2026, décisions d'Aurélien, MOTEUR §9.23 delta) : UNE règle, `Modele.recordsBattus` (une médaille au plus par exercice et par séance, le niveau le plus haut : or = charge au-dessus de toutes les séances d'avant ; argent = poids jamais soulevé qui bat la table cumulée N = 1 à 20, ou +3 reps à un poids déjà fait ; bronze = +1 ou +2 reps), UN niveau, `Modele.niveauDesRecords` (dérivé des colonnes du journal : type, `valeur` − `ancien`, aucune colonne `niveau`) ; le récap, le détail, la fiche, les bilans, le jeu, la guilde et le fil le LISENT. Ne jamais poser un niveau à la main ni recopier un seuil (garde `NOTIONS`). **La règle se lit sur TOUT l'historique** (12/12/2026 : « on ne modifie jamais les données, on change leur lecture » ; le journal `records` reste intact, aucune écriture) : `recordsBattus` ne connaît aucune date et un NOMBRE de médailles se lit par elle (`faits.recordsDeLaSeance`), jamais au journal. `DATE_BASCULE_DU_JEU` (2026-12-11) et `avantLaBasculeDuJeu` ne servent plus QU'AUX POINTS du jeu (l'acquis : 20 XP pour une ligne du journal d'avant), à la phrase d'une ligne de journal d'avant et au filtre des `volume_seance` du journal. Tests : `tests/unit/v2-medailles-or-argent-bronze.test.js`.
- **Les coupures de reps** (PR A, MOTEUR §9.51 quinquies) : une série se DÉCRIT par ses reps par `Modele.bandeDeReps` / `libelleDeBande` / `estSerieLourde` (`COUPURES_DE_REPS` : ≤ 5 · 6 à 8 · 9 à 12 · 13+), jamais par un littéral recopié (garde `NOTIONS`, exceptions nommées : plan (PR B) et bilans (PR C) retirées, faits à retirer en PR D) ; la prescription (`ZONES`, `RANGEMENT`) ne la lit pas, `v2-coupures-de-reps.test.js` les relie. Le profil de reps du bilan lit les quatre bandes (§9.51 sexies : « Surtout muscle, 9 à 12 reps. »).
- **La garde de développement** (C6, `THPlan.creerGarde`) vérifie chaque plan que
  l'app calcule, hors production : `localhost`, les aperçus `*.pages.dev`, ou
  `?garde=1`. Le banc de saisie vérifie les invariants après chaque geste.

---

## 4 quater. VÉRIFIER VITE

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
  `tests/banc/profil-creation.js`, 60-2b), tous en même temps :
  `node tests/banc/tout.js`. Le banc de séance y tourne en parallèle
  (6 groupes, ~5 min au lieu de ~50) ; `--sequentiel` rejoue la référence historique.
- **Depuis le 24/10/2026 (158), le séquentiel de fin de chantier tourne sur GitHub à chaque PR** (`.github/workflows/bancs.yml` : jobs `banc-complet` = `tout.js`, et `banc-sequentiel`). On lit la coche du job `banc-sequentiel` au lieu de le relancer sur la machine (il reste possible en local) ; sortie et `seq.json` en artefact (7 jours). La règle « un banc à la fois » reste pour la machine.
- **CI sans gaspillage (27/11/2026)** : (1) le passage d'une PR à « prête » ne relance plus les bancs : le code ne change pas, la coche du dernier push fait foi ; (2) `npm test` ne se joue qu'une fois sur GitHub, dans le job `unit` (`tout.js --sans-npm-test`, posé seulement par `bancs.yml` ; en local `tout.js` le joue toujours) ; (3) les bancs de PR jouent sur une **horloge fixe** (`BANC_HORLOGE`, un mercredi 10 h) et **`.github/workflows/bancs-nuit.yml`** joue chaque nuit, sur `main`, l'heure réelle (séquentiel et complet) et chaque frontière de date (minuit à Paris, minuit UTC, 1er du mois, dimanche → lundi, les deux changements d'heure) : **un rouge de nuit se traite le matin, comme un rouge de PR** ; (4) tout banc qui date ses séances passe par `tests/banc/horloge.js` (`tests/unit/ci-bancs-workflows.test.js`). On change la façon de lancer, jamais ce qui est vérifié.
- **Avant toute fusion d'une PR qui touche `v2/` ou un banc : le job `banc-sequentiel` de GitHub vert sur son dernier commit (la coche de la PR) ; une PR de banc : trois exécutions vertes de suite, obtenues par le bouton « Run workflow » du workflow Bancs (passages = 3), sur la branche** (24/10/2026, 161 ; bouton : 27/11/2026). Le banc ne tient plus de poignée d'élément entre deux gestes (`vive`, localisateurs), `serieMontee` attend l'ÉCRITURE de la série, et une section qui plante est suivie d'un état propre (`remettreAPropre`).
- **Attendre un banc en local** : `pgrep -f` avec le motif dans la ligne de commande se reconnaît lui-même ; attendre par nom de processus (`pgrep -x node`, `pgrep -x chrome`), comme `/home/claude/nuit/156-attendre.sh`.
- **Et, à la fin de chaque CHANTIER, un banc séquentiel complet** sur l'état
  commité : `node tests/banc/seance-rapide.js --sequentiel` (~50 min).
  `tout.js` ne lance que le parallèle : le séquentiel était cassé depuis la
  PR 6 de la consolidation (`plan.js` chargé sans `modele.js` en 7 sexdecies)
  sans que personne le voie. Règle du 02/10/2026 (49-U20).
  **Une section qui plante n'arrête plus le séquentiel** (07/10/2026) : il joue
  le banc par le découpeur, chaque section protégée (`sectionResistante`) ;
  une exception devient un contrôle en échec « [exception] … », la section
  suivante joue, et le résumé liste **tous** les échecs à la fin.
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
  spec, description de PR) ou de tests unitaires seuls. Il reste obligatoire
  dès qu'un fichier servi (`v2/`) ou un banc change.
- **Changer les groupes ou les chaînes** se prouve : `--sequentiel --rapport seq.json`
  une fois (~50 min), puis `node tests/banc/seance-rapide.js --contre seq.json` —
  mêmes contrôles, un par un.
- **Une section ajoutée au banc** qui lit l'état laissé par une autre s'inscrit
  dans une chaîne (`tests/banc/seance-chaines.json`) : sinon, en parallèle ou
  seule, elle ne rend pas ses contrôles. Le lanceur vérifie à chaque exécution
  que chaque section a été jouée, une fois.

---

## 5. AURÉLIEN, LES COMPTES ET CE QU'IL ATTEND (résumé de l'ancien §15-§16)

- **Aurélien = `aurel_br`, `user_id 6e2936e7…`.** Autres comptes réels : Léa (`9ed88c34…`),
  Jordan (`0f1a1bf5…`), Alexis (`430d35d6…`), Mélodie (`ea326c88…`). Toute action sur leurs données passe par
  **Claude.ai** (§2) ; ses données de référence se lisent dans la base, pas ici.
- Il délègue l'architecture et le coaching (« c'est toi le coach ») **mais** attend une **recommandation claire, avec
  son raisonnement**, pas des questions ouvertes. Il valide maquettes et specs avant l'implémentation.
- **Un chantier à la fois. Pas de prompt ni de PR non demandés. On ne fusionne jamais à sa place** : il vérifie sur
  son téléphone, sur la prévisualisation de la PR, avant de fusionner.
