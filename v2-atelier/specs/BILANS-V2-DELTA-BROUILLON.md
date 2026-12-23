# BROUILLON — Delta de spec BILANS-V2 (l'année et le mois)

> **v6 (11/12, 14 h) — LA SÉQUENCE 3D DE L'ANNÉE EST VALIDÉE PAR AURÉLIEN (« je valide tout »)** : les écrans, leur ordre et leur rendu tels que dans l'artefact « Ton année 2026 — avec tes vraies données » (dc514f24). Le §8 ci-dessous PRIME sur les §2.x là où ils diffèrent. Le mois, la saison et les ⚑ restants (§3-§4) ne sont pas touchés par cette validation.
>
> **Avant : EN ATTENTE DE VALIDATION PAR AURÉLIEN.** Écrit dans la nuit du 11/12/2026 dans l'hypothèse où il suit les
> recommandations de `bilans/PROPOSITION-BILANS-2026-12-11.md`. Rien n'est décidé tant qu'il ne l'a pas dit.
> Points qui reviennent sur ses décisions, marqués ⚑ : « À la salle » (15/10), la ligne « En 2025 : N t » sous les
> tonnes (10/12), la saison (14-15/10), les séries de travail du bloc du mois (F8, 16/10). Un ⚑ refusé = section à reprendre.
> Une fois validé, ce delta entre dans `v2-atelier/specs/BILANS-V1.md` (section datée) par la PR de Claude Code.
> Version 5 du brouillon : après deux tours de table « code et doctrine » et « pratiquant » (noms et lignes vérifiés dans le dépôt, main 290720a).

Décisions reprises telles quelles : `claude/A-VENIR-BILAN-DE-L-ANNEE.md` (tonnes, charge la plus lourde et ses
variantes, médailles ; ouverture le 1er janvier ; pas de coach ; pas de cardio).

## 0. Principes
- Un seul moteur (`THBilans.bilanDePeriode`, pur), une seule entrée (`faits.bilanDePeriode`, `faits.js:2030`), un seul
  lecteur (`annee.js`). Câbler, jamais dupliquer.
- Jamais : l'assiduité (séances, jours, heures, séries de semaines, nombre de séries sur une période), la durée d'une
  absence, une comparaison à une autre personne ou à la période d'avant en volume, le coach, la santé, le poids de corps.
- Un fait, jamais un « bravo ». Un écran sans donnée ne paraît pas ; jamais « tu n'as pas progressé ».

## 1. Deux briques communes

### 1.1 `ordreDeLaPeriode(c, periode)` — l'ordre des exercices d'une période (`faits.js`)
Les écrans validés disent « l'ordre de *Tes exercices* calculé sur l'année ». `exercicesDeProgression` (`faits.js:438`)
ne convient pas tel quel : fenêtre glissante `o.semaines`, admission `mesure === 'charge_reps'` seulement (l. 464),
coupe à `combien - 1`, `o.avance` en dernière ligne. Donc :
- **extraire** de `exercicesDeProgression` le tri des exercices fréquents (nombre de séances qui les portent, à égalité
  le plus récent ; barre d'abord) dans une fonction interne partagée, appelée par les deux — aucun changement de
  résultat pour Progression (test existant inchangé) ;
- `ordreDeLaPeriode` : fenêtre = `[periode.debut, periode.fin]` ; ordre = priorités du profil (celles qui sont des
  exercices) → barres les plus faites → autres `charge_reps` les plus faits → exercices `mesure = 'reps'` sans charge
  ajoutée ni assistance (poids du corps) ; pas de coupe ; pas de seuil de points (le seuil de séries est celui de chaque écran) ;
- appelée dans `faits.bilanDePeriode`, passée au moteur dans l'entrée (`e.ordre`), mémorisée avec le bilan ;
- les priorités arrivent par `autres` : l'appelant (`app.js:2402-2404`, qui ne passe aujourd'hui que `pesees`) ajoute
  `priorites: Profil.prioritesDe(profil)` (motif déjà utilisé `faits.js:1954`, `1962`) ; la clé de mémo (`faits.js:2033`)
  les inclut ; on ne garde que les clés présentes au catalogue ;
- étendre le registre des lecteurs (`tests/unit/v2-architecture.test.js:1312`).
Test : sans priorité, une barre faite sur 11 séances passe devant un haltère fait sur 40 ; des tractions au poids du
corps viennent après tout exercice chargé.

### 1.2 L'échelle d'objets (`bilans.js`) — remplace `ELEPHANT_KG` pour l'année ET le mois
Masses (sources entre parenthèses ; les huit premières : décision du 10/12) : cheval de selle 0,5 t · citadine hybride
1,1 t · hippopotame 1,5 t · éléphant d'Afrique mâle 6 t · autocar de tourisme à vide 13 t · tramway à vide 40 t ·
locomotive diesel 70 t · Boeing 747 à vide 180 t · **nouveaux** : rame de TGV Duplex 380 t (Wikipédia, fiche TGV Duplex) ·
Airbus A380 au décollage, à pleine charge 575 t (Airbus, *A380 Facts and Figures*, 2022) · fusée Ariane 5 au décollage
780 t (CNES, page Ariane 5).
Pourquoi les nouveaux : le plafond actuel (1 800 t) laisse sans objet le compte d'Aurélien (2 548 t en 2026, 3 001 t
en 2025).
Règle (inchangée) : objets dont 4 × masse ≤ total ≤ 10 × masse ; tirage stable par compte et par période (hachage
`user_id` + clé de période) ; sous 2 t pas d'objet. **Trous** de la règle (constatés : 15–24 t et 130–160 t, et au-delà
de 7 800 t) : on prend l'objet dont le nombre d'exemplaires sort le moins de 4–10 (en rapport : 20 t → « ≈ 3 éléphants »
plutôt que « ≈ 13 hippopotames ») ; à égalité, le tirage stable ; jamais moins de 2 exemplaires.
Format rendu : `tonnes.objet = { cle, n, masse, singulier, pluriel, legende }`, `n` = total ÷ masse arrondi à l'unité.
Phrase : « ≈ {n} {pluriel} » (n ≥ 2), le « ≈ » faisant partie de la phrase rendue par le moteur ; elle remplace
`avant: '≈ '` (`annee.js:109`) et « À peu près » (`annee.js:219`). Légende en gris « {legende} ≈ {masse} » (« un cheval
de selle ≈ 0,5 t ») : seulement sous les tonnes de la story de l'année (écran validé le 10/12) ; ni au mois, ni sur les plaques.
Pluriels : chevaux · citadines · hippopotames · éléphants · autocars · tramways · locomotives · Boeing 747 · rames de
TGV · Airbus A380 · fusées Ariane 5. Le mois et l'année lisent la même phrase. `Bilan.comparaison`
(`bilan.js:240`, récap de séance) **ne change pas**.
À retirer avec `ELEPHANT_KG` (`bilans.js:49`) : le champ `tonnes.elephants`/`objet` créé `bilans.js:318-319` devient
`tonnes.objet = { nom, masse, n }` ; ses lecteurs `annee.js:109-110` (mois) et `annee.js:218-220` (année, plaque) lisent
le nouveau champ. Une seule échelle dans les bilans.

## 2. L'année — 7 écrans, dans cet ordre

| clé | Écran | Source | Absent si |
|---|---|---|---|
| `ouverture` | « 2026 » / « Ton année sous la barre. » ; ≤ 2 s ; un toucher passe | — | sous le plancher |
| `tonnes` | validé 10/12, objet §1.2 ; variante `reps` §2.1 | `Bilan.volumeKg` | < 2 t sans variante reps |
| `muscle` | §2.2 | `Semaine.volumeParMuscle` (séries pondérées, la règle du volume) | muscle n° 1 < 10 séries |
| `avance` | §2.3 | `gainsDe` + `comparaisonDe` | §2.3 |
| `charge` | validé 10/12 (barre, machine, poids du corps), exercice = 1er de `ordreDeLaPeriode` avec ≥ 10 séries de travail | `recordsDeLExercice` (`modele.js:2956`) | rien qui passe |
| `medailles` | validé 11/12 | `recordsDeLaSeance` (`faits.js:582`) bouclé sur les séances de l'année : **une médaille = une série médaillée** ; calcul mémorisé avec le bilan | 0 |
| `plaque` | §2.4 | les écrans présents | jamais |

**Plancher.** Écrans de contenu : `tonnes`, `muscle`, `avance`, `charge`, `medailles`. Moins de 3 : la story se réduit
à la plaque seule (un seul écran, toujours partageable) ; le moteur rend `bilan.sousPlancher = true`. L'annonce du
1er janvier a lieu quand même (elle ouvre la plaque).

**Retirés de l'année** : ⚑ `salle`, `mois`, `reps` (sauf §2.1), `profil`, `exercice`, `seance`, `barres`, `jeu`
(retirer aussi le calcul `jeu` d'`ouvrirBilan`, `app.js:2415`). `tempsALaSalle` et `e.salle` : retirés avec ⚑ `salle`.

⚑ **Ligne « En 2025 » sous les tonnes : supprimée.** Vérifié sur les comptes réels : 2025 → 2026, l'un passe de
1 222 t à 668 t, une autre de 310 t à 143 t ; la ligne aurait dit leur baisse d'activité. « En 2025 » reste sur
l'écran `charge`, même en baisse, sans mention dorée (règle du 10/12) : record ancré au 31/12/2025 par
`recordsDeLExercice(seances, '2026-01-01', optionsDeRecord(exo))` — ancre au 1er janvier, car le filtre est strict
(`x < t`, `modele.js:2942`) et la date se lit à minuit UTC (`instantRecord`, `modele.js:2744`) : le 31/12 compte. La
fenêtre d'une machine est celle de `plancherDuMateriel` (12 mois ; `douzeMois` est le drapeau rendu, pas une option).

### 2.1 Variante `reps` des tonnes
Bascule si **reps au poids du corps > reps chargées** sur la période, quel que soit le total de tonnes (un peu de lest ne
fait pas basculer un pratiquant de calisthénie vers « ≈ 2 chevaux »). Séries de travail seulement, toutes mesures en reps
(`THModele.seMesureEnReps`). Classement **série par série** (le lest se lit sur la série) :
- `reps.poidsDuCorps` = reps des séries de travail sans charge (`charge_kg` nul ou 0) d'un exercice dont la charge est
  `aucune` ou `ajoutee` (une traction sans lest compte ici, une traction à +10 kg non) ;
- `reps.chargees` = reps des séries de travail avec `charge_kg > 0`, hors exercices `assistance` ;
- les séries d'un exercice `assistance` (élastique ou machine d'aide) ou `elastique` (élastique en résistance,
  `profil.js:2244`) ne comptent dans aucun des deux ;
- toute autre valeur de `charge` du catalogue (`absolue`, `machine`…) suit la seule règle `charge_kg > 0` → `chargees`.
Les deux champs s'ajoutent à `reps.reps` (`bilans.js:370-374`, inchangé). Bascule : `reps.poidsDuCorps > reps.chargees`. « Tu as enchaîné » / « 6 840 » / « reps, séries de travail ». Geste : le
compteur à main de la salle ; la barre de traction vibre derrière. Les figures tenues n'y comptent pas (leurs records
sont dans les médailles).

### 2.2 `muscle`
Nom en gros, les deux suivants en petit et en gris, **aucun nombre**, rien d'autre ne s'éclaire. Mannequin en plâtre
neutre (non genré) sur fond acier, sans miroir ; il prend la pose de compétition qui montre ce muscle, la caméra tourne
lentement et se pose sur l'angle où l'or se lit le mieux, seul ce muscle prend du relief (or) :
side chest de trois-quarts : `pectoraux`, `deltoide_anterieur` · double biceps de face : `biceps`, `avant_bras`,
`abdominaux`, `deltoide_lateral` · de face, une jambe avancée : `quadriceps`, `adducteurs` · rear lat spread de dos :
`grand_dorsal`, `haut_du_dos`, `trapezes`, `deltoide_posterieur` · double biceps de dos, une jambe sur la pointe :
`fessiers`, `ischio_jambiers`, `mollets`, `abducteurs`, `bas_du_dos` · side triceps : `triceps` · tout autre : double
biceps de face. Cadrage serré (mi-cuisse) pour pectoraux et dorsal, plein pied pour les autres.
Test : chaque valeur distincte de `exercises.muscles_primaires` a une pose (18 aujourd'hui).

### 2.3 `avance`
- Filtre : `gainsDe` (`bilans.js:229`), **même filtre** (meilleure charge à reps égales, `MIN_SEANCES` de chaque côté,
  seuil de `aRepsEgales`, haltère = la paire, lestés compris). Ajout sans effet sur le filtre : chaque gain porte le
  jour de la meilleure série de chaque côté (`jourDe`, `jourA`). `ceQuiAvance` et Progression inchangés.
- Choix : parmi les `gains`, le premier dans `e.ordre` (§1.1), jamais le plus grand rapport ; si aucun gain n'est dans
  l'ordre, le plus grand rapport. On saute l'exercice de `charge` ; s'il est le seul gain, pas d'écran.
- Libellés selon `comparaisonDe` : `precedente` → « En 2025 : 70 kg × 8 » puis « 90 kg × 8 » ; `debut_fin` → les dates
  réelles (« le 14 mars : 70 kg × 8 », « le 2 déc. : 90 kg × 8 ») ; `aucune` → pas d'écran.
- Geste : une page de carnet ; la ligne d'avant au crayon, barrée ; la ligne d'après à l'encre, les kilos entourés.

### 2.4 `plaque`
Disque de 20 kg en fonte au bout d'une barre ; la caméra tourne ; inscriptions moulées sous une lumière rasante ; le
dernier plan fixe est l'image partagée (1080 × 1920, sur l'appareil). Trois faits au plus : (1) tonnes et objet, ou
reps ; (2) la charge de `charge` si barre, haltères ou lestée (« Tractions lestées : +40 kg »), ou le meilleur
enchaînement ; machine ou poulie → le muscle de l'année ; (3) le nombre de médailles. À défaut d'un fait : le muscle.
Test de lisibilité à 1080 px : « Soulevé de terre », « Développé militaire (haltères) » sur une ligne.

## 3. Le mois — 3 écrans de contenu au plus, sans 3D
Lecteur et écriture actuels (`ecransDePeriode`, `annee.js:91`), allégés.

| clé | Écran | Changement |
|---|---|---|
| `records` | « Tes records de novembre » : 3 premiers, « Et N autres », « Tous les records du mois » | en tête ; sinon inchangé (`faits.recordsDuMois`, `faits.js:609`) |
| `charge` | nouveau, en 2D : l'exercice en titre, « Au squat, en novembre » / « 145 kg » / « ta charge la plus lourde, sur une série de travail » | exercice = 1er de `ordreDeLaPeriode(mois)` avec ≥ 3 séries de travail ; variantes de l'année : machine « Au chest press (machine) » ; lesté « Aux dips lestés » / « +20 kg » ; poids du corps « Aux tractions » / « 14 » / « ton meilleur enchaînement » ; **aucune comparaison**, aucune mention dorée |
| `tonnes` | « Tu as soulevé en novembre » | ⚑ plus de `note` d'écart (`b.tonnes.ecart`, `versus.par`, « Comme en … ») ; objet §1.2 ; variante reps §2.1 |
| `plaque` | « Partager mon mois » | cases : tonnes + objet (ou reps), charge, records (nombre) ; sous la grille, les 3 premiers records ; la silhouette garde sa forme, sans chiffre ; retirés : « N séries de travail », « Plus gros progrès », « Muscle du mois : N séries » |

Retirés du mois : ⚑ `salle`, `semaines`, `muscle`, `exercice`, `avance`.
**Plancher du mois** : écrans de contenu = `records`, `charge`, `tonnes` (ou reps). Aucun → `bilan.sousPlancher = true` :
ni story, ni annonce (comme un mois vide, `bilan.vide`, `bilans.js:314`) ; le bloc de Progression reste. Ainsi la plaque
a toujours au moins une case.

⚑ **Bloc du mois de Progression** (`blocMois`, `rendu.js:1725` ; texte `rendu.js:1731-1732` ; données `app.js:1748`) :
un mois sans tonnes ne dit plus « N séries de travail » (décision F8 du 16/10) mais « N reps » (`reps.poidsDuCorps`) ;
`series` sort de `app.js:1748` ; « Aucune série de travail » reste pour un mois sans série.

**Fait le 12/12/2026 (PR « Le mois allégé »)** : `records` · `charge` (`bilan.chargeMois`) · `tonnes` ou `reps` (`bilan.reps.mode`, `reps.poidsDuCorps` / `reps.chargees` du §2.1) · `plaque` ; `salle`, `semaines`, `muscle`, `exercice`, `avance` retirés du mois ; `bilan.sousPlancher` (records lus par `e.nRecords` ← `faits.recordsDuMois`) ; l'annonce du mois exige au moins 1 record (`annonceAutorisee`, décision d'Aurélien) ; bloc de Progression « N reps ». Tests : `v2-bilans-sans-assiduite`, `v2-saison-mois`, `v2-bilans-annonces` ; mutations : `tests/banc/mutations-bilan-mois.json`.

## 4. ⚑ La saison : retirée
À défaire (relevé dans le dépôt) :
- moteur : `periodeDeLaSaison`, `saisonDuJour`, `nomDeSaison`, `NOMS_DE_SAISON`, l'export `Bilans.SAISONS`
  (`bilans.js:523`) ; `comparaisonDe` garde sa branche « mois » ;
- lecteur : branches `saison` de `titreDe` (`annee.js:29`, `80`) et `ecransDePeriode` (`annee.js:92-170`) ;
- rendu : `blocSaison` (`rendu.js:1799`), `vue.saison` (`rendu.js:1695`, `2436`) ;
- app : `saisonDuSommaire`, l'annonce de saison dans `annoncesDuJour` et `annoncerLAnnee` (`app.js:2517`),
  `?bilan=AAAA-saison` dans `periodeDemandee` (`app.js:2456`), lectures de `Profil.phaseAuJour` (`app.js:2408`, `2427`) —
  seul lecteur : `phaseAuJour` peut sortir de `profil.js` ;
- tests à mettre à jour : `v2-saison-mois.test.js`, `v2-bilans-annonces.test.js`, `v2-bilans.test.js`,
  `v2-courbes-ecrans`, `v2-annee-ecrans` (l. 162), `v2-paris-en-coulisse`, `v2-bancs-delais`, `v2-architecture`
  (dont les entrées de `nomDeSaison` et `phaseAuJour`).
Les clés de saison déjà dans `profiles.bilans_annonces` restent et sont ignorées (aucune migration).

**Fait le 12/12/2026 (PR « Retirer la saison », décision d'Aurélien)** : retirés `periodeDeLaSaison`, `saisonDuJour`, `nomDeSaison`, `SAISONS` (`bilans.js`) et `bilan.semaines` (plus aucun lecteur) ; `ecransDePeriode`, `barresDesSemaines` et les branches `saison` de `titreDe` / `nommee` (`annee.js`) ; `blocSaison` (`rendu.js`) ; `saisonDuSommaire`, `titreDeSaison`, l'annonce de saison, `?bilan=AAAA-saison` (`app.js`) ; le genre `saison` de `Modele.libelleDePeriode` ; `Profil.phaseAuJour` (son seul lecteur était le nom de la saison ; `phaseDe` reste). Gardés : semaine, mois allégé, ligne « Blocs terminés », année. `?bilan=AAAA-saison` n'ouvre rien ; une clé de saison déjà au profil est ignorée et n'empêche aucune annonce. Tests : `v2-saison-mois` (mois + retrait), `v2-bilans-annonces`, `v2-courbes-ecrans`, `v2-annee-ecrans`, `v2-architecture`, `v2-bancs-delais` (plafond `saison-mois` 2 → 1) ; mutations : `tests/banc/mutations-saison-retiree.json`. Le défi « Winter Arc » à activer viendra dans une autre PR (`profiles.winter_arc` n'est pas touché).

## 4 bis. Winter Arc : un défi facultatif, un contrat (12/12/2026, décision d'Aurélien)
Sources : `bilans/saison/PROPOSITION-v2.md`, `RECHERCHE-WINTER-ARC.md`, `maquette-saison-v2.html` (onglets Activer, Ton contrat, Départ, Clôture).
- **Stockage** : `profiles.winter_arc jsonb NULL` (migration v2_159, Claude.ai) : `{ debut: 'AAAA-MM-JJ', mouvements: [slugs], phrase }` ; NULL = pas de défi. Colonne FACULTATIVE (`COLONNES_FACULTATIVES`). Bornes dans `Profil.winterArcValide` : 1 à 4 mouvements sans doublon, phrase de 140 caractères au plus. Écrite par la file du profil (`poserProfil`) et nulle part ailleurs ; **« Abandonner » = `null`, sans trace, sans reproche**. Rien n'est stocké pour le résultat : départ et arrivée se relisent dans les séances.
- **Carte de Progression** (`rendu.js` `blocWinterArc`, lue par l'écran) : `faits.etatDeWinterArc` — `proposer` du 1er au 31 décembre sans contrat de l'année, `actif` avec un contrat de l'année (et en janvier suivant), sinon rien. « Activer » ouvre la feuille de choix (`faits.choixDeWinterArc` : les priorités du profil qui sont des exercices, puis couché et soulevé, quatre cochés d'office au plus, puis les exercices faits sur 90 jours ; une phrase facultative écrite par la personne). Actif : le départ, la phrase, « Abandonner ».
- **UNE fonction de fenêtre** : `faits.meilleureSerieDeTravail(c, slug, de, a)` (la plus lourde série de travail ; à charge égale, le plus de reps ; au poids du corps, le plus de reps ; `null` sans série). Lue par le départ (`departDeWinterArc` : le mois calendaire qui précède `debut` ; un mouvement sans série est OMIS, jamais inventé) ET par l'arrivée (`clotureDeWinterArc`). Cousin laissé tel quel : `lourdeDe`, fermeture de `bilans.js` sur la période du bilan (elle ne lit pas le corpus).
- **Arrivée : de `debut` au 31 décembre** (tranché : « depuis l'activation », jamais le 1er décembre — une série du 3 décembre n'est pas le fruit d'un contrat activé le 10). Un exercice assisté ou à l'élastique ne se nomme pas (la charge y est une aide).
- **Clôture** : UN écran de « Ton année », `winter`, avant la plaque, seulement si un contrat de l'année existe ET qu'au moins un mouvement a monté (charge plus haute, ou plus de reps à charge égale ; au poids du corps, plus de reps ; des natures différentes ne se comparent pas). Départ → arrivée pour les seuls mouvements qui ont monté (`Modele.formatMesure`), puis la phrase de la personne ; aucun mot sur les autres, aucune baisse. Lecteur 3D : un document-écran sans WebGL (`bilan-winter.js`, `bilan/winter.css`, `sans3d`), hors coquille du service worker ; il ne compte pas pour le plancher des trois écrans de contenu (sous le plancher : `winter` puis la plaque). Lecteur 2D : le même objet. Partage : `Annee.partager`, inchangé.
- **Doctrine** : des faits (« 137,5 kg × 3 »), aucun reproche, aucune série de jours, aucune assiduité, aucun « bravo », aucun changement du coach, aucune comparaison. Tests : `tests/unit/v2-winter-arc.test.js`, mutations `tests/banc/mutations-winter-arc.json`.

## 5. Ce qui ne change pas
Ouverture le 1er janvier, mise en avant jusqu'à fin janvier, annonce mémorisée (`bilans_annonces`), une annonce par
jour (l'année avant le mois), partage sur l'appareil, `?bilan=2026` et `?bilan=2026-11`, le récap de séance.

## 6. Contrôles de la PR
- Invariant (test nommé `v2-bilans-sans-assiduite`) : aucun écran de l'année ni du mois ne contient un nombre de jours,
  d'heures, de séances ou de séries sur la période, ni « par rapport à » sous les tonnes.
- Cas : compte barre complet (7 écrans) ; machines ; calisthénie (variante reps) ; compte créé en mars (avance datée) ;
  compte à 2 écrans de contenu (plaque seule) ; total de 2 548 t (objet TGV ou A380) ; mois sans record ; mois vide.
- Mutations (3) : choix de l'avance au rapport → le test « ordre de l'avance » tombe ; bascule reps sans la 2e
  condition → le test « mixte squat + tractions » tombe ; écart de tonnes rétabli au mois → l'invariant tombe.
- Téléphone avant fusion : la story de l'année et un mois réel sur le compte d'Aurélien.

## 7. Hors de ce delta
La 3D des quatre nouveaux écrans de l'année (ouverture, muscle, avance, plaque) : maquettes à valider avant le code.
La revue de fin de bloc : chantier coach, plus tard.

**Fait le 13/12/2026 (PR « Blocs terminés »)** : la revue d'un bloc se lit en LIGNE dans Progression (« Blocs terminés — Hypertrophie, du 2 nov. au 6 déc. », visible seulement s'il existe un bloc `termine`), jamais en story ni en annonce ; carte en lecture seule, sans geste : titre daté, par exercice « première → dernière charge de travail » (`Moteur.bilanDuBloc`, hors décharge, `inchangé` sans jugement ; depuis le 23/12/2026 « Charges tenues sur N semaines. » une seule fois quand rien n'a changé dans tout le bloc, seulement ≥ 2 séances de travail dans la fenêtre : `SEANCES_MIN_BLOC_LU`), les paris tels que `carteFinDeBloc` les dit (MOTEUR §9.55 : le bilan de bloc les garde), puis « Records du bloc » (`faits.recordsDeLaFenetre` sur `Moteur.fenetreDuBloc`, médailles par `medaillesParNiveau`). `recordsDuMois` et `orsDeLaPeriode` s'appuient sur la même fenêtre. `bilanDuBloc` et `gainsDe` ne se mettent jamais sur un même écran. Tests : `v2-blocs-termines`, `v2-blocs-termines-ligne` ; mutations : `tests/banc/mutations-bilan-blocs.json`. Écart à la maquette : la maquette ne montre aucun pari (décision d'Aurélien du 12/12 : la phrase reste) ni les dates par exercice ni « Partager ».


## 8. Mises à jour du 11/12 (après validation de la séquence 3D) — priment sur le §2
Ordre de la séquence : `ouverture` · `tonnes` · `muscle` · `avance` · `medailles` · `charge` · `plaque`. Tout écran sans donnée ne paraît pas ; plancher inchangé (§2).
- **`ouverture`** : « 2026 » gravé dans une plaque d'acier brossé, reflet qui la traverse, sans 3D ; **3,2 s** (animation ralentie ×1,7, puis tenue), un toucher passe. (Remplace « ≤ 2 s ».)
- **`tonnes`** : scène de fin d'après-midi (heure dorée), caméra basse qui termine en plan d'ensemble : **tous** les objets visibles. Avions : formation en diagonale, l'avion de tête au premier plan. Le total s'affiche d'emblée et reste ; l'objet (§1.2) arrive objet par objet. Aucune ligne « En 2025 » (⚑ appliqué, comme la maquette validée).
- **`muscle`** : part des **séries de travail** (pas des tonnes), familles **triées de la plus à la moins travaillée** (jamais dans un ordre anatomique fixe) ; une pile de disques par famille, 1 disque = 1 % ; nom en gros, deux suivantes en petit avec leur pourcentage (« puis pectoraux 19 %, dos 16 % »). Remplace le mannequin et « aucun nombre » du §2.2 (jugé « nul » par Aurélien).
- **`avance`** : **une scène par type d'exercice**, au pas réel de la salle : haltères = rack de paires numérotées longé par la caméra ; barre = la barre chargée comme l'an dernier, puis les disques en plus (échange de disques plutôt qu'empilement, le moins de disques à la fin) ; machine/poulie = pile de plaques au pas déduit de l'historique ; lest = disques sur la ceinture. Les disques viennent de `profiles.ma_salle` (`barre_kg`, `disques_absents` — ex. Basic-Fit : pas de 25, 15, 1, 0,5, 0,25 → disques présents 20, 10, 5, 2,5, 1,25). Remplace la page de carnet du §2.3. Le filtre `gainsDe` et le choix de l'exercice (§2.3) ne changent pas.
- **`medailles`** : un **mur à étages** (porte-médailles mural ; une médaille accrochée = une médaille ; cadence qui accélère, le compteur suit). Une rangée de blocs par niveau, du haut vers le bas : **or, argent, bronze**, chacun titré (« Or 57 »). Quand le mur est plein : légende en bas (or = la charge la plus lourde sur l'exercice ; argent / bronze : définitions de la règle des records, voir ci-dessous), puis **trois médailles au premier plan** (une par niveau, avec exercice, charge × reps, date). Le choix des trois suit une règle à écrire une fois le niveau journalisé (`records.niveau`) : proposition = pour chaque niveau, la médaille au plus gros écart avec le record d'avant. ⚑ La règle des niveaux (or / argent / bronze) est en cours de validation dans le fil Records : **ne coder que ce qu'elle arrête** ; jusqu'alors, afficher les médailles sans niveau (un seul mur).
- **`charge`** : si l'exercice prioritaire n'a pas progressé sur l'année, **passer au suivant qui a progressé** (ordre de `ordreDeLaPeriode`) ; rien qui progresse → pas d'écran. « En 2025 : N kg » en gris, la mention dorée « La plus lourde de ta vie. » seulement si c'est vrai.
- **`plaque`** : TRAINHUB en haut, `@pseudo` en bas (plus de « 20 KG »). Trois faits (§2.4).
- **Chiffres** : arrêtés au jour du calcul (« au 11 déc. 2026 » sur l'écran), jamais « l'année » prétendue complète avant le 1er janvier.

## 9. Partager page par page
Principe : chaque écran est partageable seul, **en photo d'abord, en vidéo ensuite**. Câbler, jamais dupliquer : la photo passe par `THAnnee.partager(e, an, cle)` (`annee.js`, `IMG_L × IMG_H` = 1080 × 1920, `Blob` PNG, `navigator.share({files})`, sinon téléchargement) ; seul le fond change.
- **Photo (lot 1).** Le dernier plan fixe de l'écran 3D devient le fond du canevas 1080 × 1920, puis `dessiner` pose le texte par-dessus (palette, police, marque « TrainHub » et période en pied, comme aujourd'hui). La scène 3D est dans un document à part (iframe) : l'hôte envoie `postMessage({bilan:'photo'})`, l'écran dessine son plan final puis répond avec une `ImageBitmap` / un PNG ; ensuite l'hôte compose. `preserveDrawingBuffer` n'est PAS nécessaire si la capture se fait dans la même image que le rendu. Repli sans WebGL : l'image 2D actuelle.
- **Vidéo (lot 2, après la photo).** `MediaRecorder` sur un canevas 1080 × 1920 qui compose, image par image, la 3D et le texte (le texte est du DOM, absent du canevas 3D : il doit être dessiné dedans). Format : `video/mp4` si `MediaRecorder.isTypeSupported`, sinon `video/webm`. Durée = celle de l'écran. À tester sur l'Android d'Aurélien (le format accepté par les réseaux varie) avant d'annoncer quoi que ce soit.
- Jamais : un classement, une comparaison à quelqu'un, un chiffre d'assiduité sur l'image (§0). Le partage reste le choix de la personne.
- Test : un cas par écran de la photo (PNG 1080 × 1920 non vide, texte présent), un cas « sans WebGL », le nom du fichier (`trainhub-annee-2026-<ecran>.png`).
