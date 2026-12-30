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

> **Un ajout = un fichier neuf, jamais la fin d'un fichier commun** (24/12/2026 : deux PR qui écrivaient à la fin du même fichier se
> mettaient en conflit à chaque fusion, et rejouaient tous les contrôles). Le delta de spec va dans
> [`v2-atelier/specs/deltas/`](v2-atelier/specs/deltas/README.md) (`AAAA-MM-JJ-sujet.md`) ; la règle permanente que toute session doit
> connaître va dans [`.claude/rules/`](.claude/rules/README.md) (`sujet.md`), chargée quand on ouvre les fichiers qu'elle vise.
> **L'index de ces fiches est lu à chaque session : avant de toucher un sujet, ouvre la sienne.** On ne modifie CLAUDE.md et les specs que pour CORRIGER ce qui y est écrit, sur place. Garde : `tests/unit/un-fichier-par-sujet.test.js`.

> **`v2-atelier/specs/CADRAGE-V2.md` prime sur toutes les autres specs en cas de contradiction.**

⚠️ **La documentation du v1 (§5 à §18 d'avant le 21/10/2026 : stack, algorithmes, données, scope de lancement,
historique) vit dans [`archive/v1/CLAUDE-V1-ARCHIVE.md`](archive/v1/CLAUDE-V1-ARCHIVE.md)**, avec le code v1
(`archive/v1/app/`), ses tests (`archive/v1/tests/`) et ses rapports (`archive/v1/audit-reports/`, `archive/v1/docs/`).
Rien de tout cela ne pilote plus quoi que ce soit : tout ce qui reste dans ce fichier s'applique.
Les commentaires du code qui citent « CLAUDE.md §7 », « §9 » ou « §11 » visent ces sections, gardées sous leur
numéro dans l'archive.

---

## 1. IDENTITÉ

**TrainBase** = nom **produit** (depuis le 18/12/2026 ; l'app s'appelait TrainHub : le nom ne subsiste que dans des identifiants internes gardés exprès — caches `trainhub-v2…`, base locale `trainhub-photos-…`, format `trainhub-mouvement/8` —, jamais dans un texte lu ; garde `tests/unit/v2-nom-de-l-app.test.js`). **SBD Hub** = nom du **repo** (`SmoothApp68/sbd-hub`, **public** — constaté le 16/11/2026 par `gh api` ; la visibilité est une décision d'Aurélien, jamais la tienne ; aucune clé secrète n'y est écrite, les prénoms, identifiants et séances datées des testeurs en ont été retirés le 23/12/2026, l'historique git les garde : ne jamais y ajouter de donnée personnelle). Ne pas les opposer.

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

0. **Ne jamais pousser sur `main`.** Un ruleset GitHub « protect main » est actif (PR obligatoire, pas de force-push, pas de suppression) et, depuis le 23/12/2026, il exige les coches `banc-seance` et `unit` vertes (`.claude/rules/bancs-au-passage-a-prete.md`). Toute livraison passe par une PR, ouverte en brouillon ; qui fusionne, et quand : point 4.
1. `node -c` sur les fichiers JS touchés.
2. **`npm test` vert.** Ajoute/inverse les tests dans le **même commit** que le fix ; vérifie que la fixture déclenche vraiment le chemin visé (un test qui ne teste pas ce qu'il prétend est pire qu'aucun test).
3. **Ne plus incrémenter `CACHE_V2` à la main** (178, 28/10/2026) : le numéro est **estampé au déploiement** par `v2-atelier/outils/estamper-sw.js` (empreinte du contenu de la coquille, §4 bis). Le littéral du dépôt n'est que la valeur de repli (local, bancs, tests) : on ne le touche plus.
4. **Claude fusionne lui-même** (accord durable d'Aurélien du 12/12/2026, redit le 30/12/2026 ; remplace « ne merge jamais »), en squash, une PR à la fois, quand les deux sont là pour le DERNIER commit : `unit` et `banc-seance` vertes, et l'accord écrit de la relecture (le fil « Relire tout le code et la sécurité »). Un commit de plus : l'accord est à redemander. Sans l'un des deux, on ne fusionne pas.
   **Puis il vérifie en ligne**, à l'écran, avec le compte de test. **Non optionnel** : un lot mergé sur CI verte seule a déjà laissé passer des bugs que les tests ne voyaient pas (facteur calorique volatile, e1RM affiché au lieu du PR). Le téléphone d'Aurélien reste le dernier juge : ce qu'il y voit se corrige.
5. **La PR s'ouvre EN BROUILLON, et ne passe « prête » qu'avec le message final** (règle du 01/10/2026, 49-U14). Deux PR ont été fusionnées avant leur dernier commit : une PR prête se lit comme « à fusionner ». Tant qu'un commit ou un écart reste à venir, elle reste en brouillon ; le passage à « prête » lance les bancs (23/12/2026), la fusion suit le point 4.

---

## 4 bis. TOUT COMMIT QUI TOUCHE AU SERVICE WORKER v2

Un service worker cassé ne se voit pas en CI : il casse l'app installée, réseau présent. **Lis [`.claude/rules/service-worker.md`](.claude/rules/service-worker.md)
avant d'y toucher** : quatre vérifications (la 1 et la 3 obligatoires), `CACHE_V2` jamais incrémenté à la main, et aucun `await` sans issue dans `fetch`.

---

## 4 ter. UN SEUL COACH, UN SEUL CÂBLAGE (v2)

> **Règle permanente** (29/09/2026). Le détail vit dans
> [MOTEUR §9.13 bis](v2-atelier/specs/MOTEUR-PROGRESSION-V2.md) — ne le recopie pas ici.

- **Toute nouvelle règle du coach se branche sur `planDeSeance`** (`v2/js/plan.js`) et passe les invariants de `verifierPlan` (la liste des numéros vit dans l'en-tête de REGISTRE-INVARIANTS.md, jamais recopiée ici ; I272 depuis « Les chutes », MOTEUR §9.2 ter : le plancher de la dernière série ; I168 est celui de la reprise d'une séance, MOTEUR §9.49). **Aucun écran ne calcule une décision du coach** : il lit le plan. Le registre des invariants (numéro, résumé, fonction qui le vérifie, section MOTEUR, date ; numéros réservés, retirés et trous) vit dans [`v2-atelier/specs/REGISTRE-INVARIANTS.md`](v2-atelier/specs/REGISTRE-INVARIANTS.md), avec le texte d'origine. **Le prochain numéro libre (I284 au 09/12/2026 ; I273 pris (le mauvais jour) ; I290 à I299 réservés aux grilles modulables, I290 pris) se vérifie sur `main` ET sur les PR ouvertes** avant d'en prendre un ; les définitions sont dans MOTEUR, §9.13 bis et la section de chaque règle.
- **La garde d'architecture** : `tests/unit/v2-architecture.test.js` lit le source de
  `v2/js/` et `v2/index.html`. Une fonction de calcul du coach (liste `GARDEES`) ne
  s'appelle que depuis son module, `plan.js`, ou un fichier inscrit pour elle dans
  `AUTORISATIONS` **avec sa raison** (depuis 181, une autorisation peut être **par fonction appelante** : un objet `{ fonction: raison }` à la place de la raison, comme pour `consigneDExercice` ; les dégels de consigne d'`app.js` sont listés et un septième échoue). L'élargir est un geste conscient, dans une PR
  qui le justifie — jamais un contournement silencieux. Une entrée sans appel fait
  aussi échouer le test : la liste dit ce qui est. **Depuis le 17/10/2026 (124, audit 06 #5)**, toute
  fonction de `moteur.js` lue hors du moteur et du plan doit être inscrite — dans `GARDEES` (une décision
  du coach) ou au registre `NOTIONS` (un fait, un format, avec ses lecteurs) : sinon la garde échoue.
- **`app.js` ne se découpe pas** (diagnostic H1, 04/11/2026) ; toute nouvelle grosse fonctionnalité naît dans son propre module pur (`faits.js`, `equilibres.js`), `app.js` câble.
- **Le module des faits** (58-1) : l'assemblage des faits (séances et séries, records d'une séance,
  d'un mois, du jour, le dernier record, la semaine affichée, les exercices faits) vit dans
  `v2/js/faits.js`, avec ses mémos ; les écrans — et le jeu — le **lisent**, aucun autre fichier ne
  déclare un de ces faits (garde « un fait ne se déclare que dans `faits.js` », registre `NOTIONS`).
  **Les mémos suivent une Édition** (D4, 02/12/2026, MOTEUR §9 delta) : leur clé est `cleDuCorpus(c)`, la RÉFÉRENCE de `c.seances` et `c.series` (+ longueurs). Ces tableaux se RÉASSIGNENT toujours, jamais de `push` ni `splice` en place : une Édition à comptes égaux invalide les mémos, sans Édition ils servent. Pas de compteur de version.
- **La garde de développement** (C6, `THPlan.creerGarde`) vérifie chaque plan que
  l'app calcule, hors production : `localhost`, les aperçus `*.pages.dev`, ou
  `?garde=1`. Le banc de saisie vérifie les invariants après chaque geste.

Les règles de chaque sujet (charge, décharge, réserve, générateur, bilans, social…) sont dans `.claude/rules/`, une fiche par sujet.

---

## 4 quater. VÉRIFIER VITE

- **Les tests se lancent toujours sur l'état commité.** Pendant le travail : les tests ciblés (`npx jest tests/unit/…`) et le banc réduit aux sections concernées.
- **Aucun test ne parle à la vraie base** ; un seul banc à la fois en local.
- Avant toute fusion d'une PR qui touche `v2/` ou un banc : les coches de GitHub vertes sur son dernier commit ; une PR de banc : la même coche, un seul passage, qui rejoue ce qu'elle change (`.claude/rules/bancs-un-seul-passage.md`).
- Lancer un banc, une mutation, lire la CI, ajouter une section : [`.claude/rules/verifier-vite.md`](.claude/rules/verifier-vite.md).

---

## 5. AURÉLIEN, LES COMPTES ET CE QU'IL ATTEND (résumé de l'ancien §15-§16)

- **Aurélien = `aurel_br`.** D'autres personnes réelles utilisent l'app : leurs noms, identifiants et séances ne s'écrivent
  jamais ici (dépôt public) ; ils se lisent dans la base. Un cas tiré d'une vraie séance devient un cas de test avec un profil
  neutre (« profil A ») et des dates inventées. Toute action sur leurs données passe par
  **Claude.ai** (§2) ; ses données de référence se lisent dans la base, pas ici.
- Il délègue l'architecture et le coaching (« c'est toi le coach ») **mais** attend une **recommandation claire, avec
  son raisonnement**, pas des questions ouvertes. Il valide maquettes et specs avant l'implémentation.
- **Un chantier à la fois. Pas de prompt ni de PR non demandés.** Claude fusionne et vérifie en ligne (§4, point 4) ; ce
  n'est jamais à Aurélien de le faire à sa place. Une maquette et un changement de la base attendent toujours son oui.
