# Lot C1 — corrections de priorité 1 et 2 des animations (01/12/2026)

Branche `anim-corrections-1` (depuis `origin/anim-outils`), 7 commits poussés, pas de PR. Seuls les 18 JSON du périmètre
ont changé dans `v2/` ; ni `v2/js` ni `corps-glb.json`.

Les scripts sont dans le dépôt, sous `v2-atelier/animations/corrections-C1/` : `outil.js`, `charniere.js`, puis un script
par famille. Chacun importe le JSON de l'app, le décompose dans le modèle articulé de la fabrique, le repose avec l'IK de la
fabrique (`ik.deuxOs`, prise du poseur), puis le réécrit par `importer.exporter`.

Dans chaque JSON corrigé :
- `controles` est remplacé par les contrôles de la nouvelle fabrique ;
- `bilan.correction_C1` dit ce qui a changé, avec les angles [avant, après] au Départ et à la Fin ;
- les autres clés du bilan datent d'avant la correction. Aucune ne porte `poignet_flexion_deg` ni `poignet_inclinaison_deg`, donc la calibration de `mesures.js` ne bouge pas.

Les captures sont dans `/home/claude/anim/C1/captures/` :
- `avant/` et `apres/` : planches de `planche.js`, 5 instants × profil et face ;
- `zoom/` : avant | après en 2×, recadré sur la zone corrigée.

Le journal de `fabriquer.js` est dans `fabriquer.log`.

**Limite commune (à lire d'abord).** Les cibles chiffrées de JUGE.json ne tiennent pas toutes ensemble sur ce corps, avec
ses longueurs de membres :
- **Développé militaire.** Coude à 135-140° et épaule à 35-40° mettent la barre à 5-7 cm devant les épaules. On ne peut pas avoir en même temps « barre posée » et « avant-bras vertical ».
- **Soulevés de terre.** Avec la barre au sol, les bras tendus et les épaules au-dessus de la barre, la flexion de hanche (bassin et cuisse) reste vers 120-125° quelle que soit la hauteur des hanches. Elle ne baisse qu'en aplatissant le bas du dos : le bassin et les lombaires ne font qu'un os (CONCEPTION §2).

J'ai donc tenu la technique de la source, telle qu'elle se voit à l'image, et approché les nombres autant que possible. Les
écarts sont dits slug par slug ci-dessous.

## Priorité 1

### 5 développés militaires (barre, debout, élastique, assis, Smith) — LIVRÉS, fabriquer.js code 0 (les 5)
- **Consigne.** Coudes sous la barre au départ, avant-bras verticaux de profil, épaule de ~0° à 35-40°, coude de ~150° à 135-140°, barre sur l'avant des épaules ; Fin inchangée.
- **Méthode.** La barre du bas se décale, puis le décalage s'éteint en montant : smoothstep sur 0-60 % de la hauteur. Les bras sont reposés par la prise IK, avec un pivot du coude et une extension du poignet visée.

| Slug | Barre au bas | Poignet | Coude | Épaule | Avant-bras de profil |
|---|---|---|---|---|---|
| barre, debout, élastique | +5 cm | 50° | 152 → 141,5 | −0,3 → 28,2 | 9,1° (coude derrière) → −3,2° (coude légèrement devant) |
| assis | −2 cm en x, +6 cm en y | 40° | 149,4 → 138,6 | 8,2 → 30,1 | 6,3 → −1,4 |
| Smith (barre sur le rail) | +6 cm | 40° | 149,4 → 135,5 | 8,2 → 31,1 | 6,3 → 1,0 |

Fin identique (0,0°). Écart barre-peau au départ : ~2,5 cm debout, ~0,8 cm assis.
- **Écart à la consigne.** L'épaule reste à 28-31° au lieu de 35-40°, parce qu'au-delà la barre quitte les épaules (table de recherche en annexe A). La barre monte de 5-6 cm au départ.
- **Captures.** `zoom/developpe_militaire_*.png` (Départ, profil et face).
- **Tour de table.**
  - Coach : coudes devant la barre, avant-bras verticaux de profil et de face, barre sous le menton : c'est le rack de StrongLifts.
  - Kiné : un poignet en extension à 40-50° sous une barre est courant et sans contrainte radiale ou cubitale (contrôles OK). Le coude à 141° reste sous 152.
  - Contradicteur : « 28° ≠ 35-40° ». C'est accepté et dit. Viser 35° décollerait la barre de 5 cm, ce qui est la faute de la leçon 3. La barre plus haute raccourcit l'amplitude de 3-5 cm, sans effet visible.
  - **Verdict : livré.**

### souleve_de_terre_barre — LIVRÉ, code 0
- **Consigne.** Hanches +5 cm, genou 74 → ~60°, hanche 130 → 110-115°, dos plat, épaules juste devant la barre, ventre hors des cuisses ; Fin inchangée.
- **Fait.** Hanches +4 cm, ligne hanches → épaules 4° plus penchée, pli du rachis fléchi de 14° (le bas du dos s'aplatit, le bassin se redresse). Les bras restent aussi tendus que l'origine, par une bissection sur la hauteur du bassin.

| Départ | Avant | Après |
|---|---|---|
| Genou | 73,7° | 65,1° |
| Hanche (bassin et cuisse) | 130,2° | 120,4° |
| Buste | 60,4° | 64,8° |
| Coude | 6,5° | 2,8° |
| Épaules devant la barre | 3 cm | 4,1 cm |
| Écart barre-tibia | 0,8 cm | 1,6 cm |

Barre, pieds et Fin inchangés.
- **Écart.** Lu en amplitude (SBS donne une amplitude, pas un angle absolu : vérifié sur la page), la hanche passe de 121° à 111° de course pour une cible de ~100-110°. Le genou passe de 66° à 57° de course, dans la cible de 50-60°. En absolu, il manque 5-10° à la hanche ; plus de pli du rachis rendrait le dos rond.
- **Captures.** `zoom/souleve_de_terre_barre.png` : de profil, le ventre se décolle un peu des cuisses et les hanches sont plus hautes. L'effet est modeste à 380 px.
- **Tour de table.**
  - Coach : départ plus « tirage » qu'accroupi ; le dos garde son angle jusqu'aux genoux (i15 : 55°).
  - Kiné : 14° au pli lombaire sous un dos visuellement plat correspond à la mise à plat de la lordose ; acceptable.
  - Contradicteur : « la hanche reste à 120°, au-dessus de 110-115 ». C'est vrai et dit. **À vérifier par Aurélien sur téléphone**, avec la limite commune.
  - **Verdict : livré avec réserve.**

## Priorité 2

### 4 dips triceps (barres, élastique, assisté, lestés) — LIVRÉS, code 0 (les 4)
- **Consigne.** Buste ≤ 15° de 50 % à la Fin, coudes en arrière (épaule ~45° d'extension, coude ~90°), jambes sous le corps ; dips_torse reste penché.
- **Méthode.** Le buste se redresse en proportion de son inclinaison d'origine, autour du milieu des épaules. Les épaules reculent de 6 cm et montent de 4 cm, en proportion du pli du coude d'origine. Les cuisses sont refléchies pour garder chaque genou à son x. Les mains ne bougent pas, à 0,02 cm près, et les bras passent par l'IK.
- **Matériel qui suit le corps :**
  - pistes `genou_*` de l'élastique ;
  - hauteur du plateau de l'assisté, qui suit les genoux ;
  - disque du lesté, qui suit le bassin.

| Fin | Avant | Après |
|---|---|---|
| Buste | 31,4° | 13° |
| Coude | 92,4° | 90,3° |
| Extension d'épaule | 43,5° | 49,7° |
| Hanche (barres) | 28,5° | 18,5° |
| Poignet, inclinaison cubitale | — | ≤ 17° |

Départ inchangé, sauf les lestés : 1,4 → 0,6° de buste.
- **Écart.** Avec un buste droit, coude à 90° et avant-bras presque vertical, l'extension d'épaule ne peut pas descendre à 45°. Les épaules finissent 4 cm plus haut que l'origine : la descente est un peu moins profonde, ce qui est normal en version triceps.
- **Captures.** `zoom/dips_triceps*.png`, et `/tmp/torse/dips_torse/fin-profil-1x.png` pour la comparaison avec le torse (copie hors dépôt, à refaire au besoin).
- **Tour de table.**
  - Coach : buste droit, coudes en arrière, se distingue nettement de dips_torse (~30°) de profil.
  - Kiné : 50° d'extension d'épaule, dans l'amplitude usuelle (≤ 60°).
  - Contradicteur : « le premier essai, avec les mains reposées sur l'axe de la barre, donnait 36° d'inclinaison radiale ». D'où la méthode des mains fixes. Autre point du contradicteur : le disque du lesté pend un peu plus en arrière, ce qui est plausible.
  - **Verdict : livrés.**

### souleve_de_terre_haltere — LIVRÉ, code 0
- **Consigne.** Bas (Fin) : genou 95 → 65-70°, hanches en arrière et ~10 cm au-dessus des genoux, buste ~45°, haltères à mi-tibia ; départ inchangé.
- **Fait.** Bassin reculé de 14 cm et monté de 6 cm, buste +16°. Les bras pendent avec leur forme d'origine.

| Fin | Avant | Après |
|---|---|---|
| Genou | 95,4° | 67,4° |
| Buste | 38,9° | 54,9° |
| Hanches au-dessus des genoux | 11 cm | 15 cm |
| Poignée | 32 cm du sol | 28 cm (mi-tibia), 3 cm devant la verticale du milieu du pied |
| Hanche | 114,5° | 125,5° (≤ 130) |

- **Écart.** Buste 55° au lieu de ~45° : à 45°, les haltères tombaient 14 cm derrière les talons (premier essai rejeté à l'image et en chiffres).
- **Tour de table.**
  - Coach : vraie charnière.
  - Contradicteur : « le buste plus penché que la consigne ». Choisi pour que la charge reste au-dessus du milieu du pied, ce que dit aussi le texte de la base.
  - **Verdict : livré.**

### souleve_de_terre_barre_hex — LIVRÉ, code 0
- **Consigne.** Genou 107 → 75-80°, hanches ~10 cm au-dessus des genoux, hanche ≤ 115°, buste 40-45° ; poignées et Fin inchangées.
- **Fait.** Bassin reculé de 14 cm et relevé (bissection, bras tendus), buste +14°, pli du rachis 10°.

| Départ | Avant | Après |
|---|---|---|
| Genou | 106,8° | 80,7° |
| Hanche | 125,5° | 125,6° (inchangée) |
| Buste | 39,9° | 49,9° |
| Hanches au-dessus des genoux | 4 cm | 7 cm |

- **Écart.** Hanche et buste hors de la consigne, pour la limite commune. Le « bas de squat » est corrigé, mais la hanche ne baisse pas.
- **Tour de table.**
  - Contradicteur : la hex reste moins droite que dans les photos de la source.
  - **Verdict : livré avec réserve. À revoir avec Aurélien.**

### souleve_terre_kettlebell — LIVRÉ, fabriquer.js code 1 (contact d'avant C1, voir la dérogation)
- **Consigne.** Départ (bas) : genou 94 → ~70-75°, hanches au-dessus des genoux, hanche ≤ 115°, dos plat ; Fin inchangée.
- **Fait.** Bassin reculé de 10 cm et relevé, pli du rachis 10°.

| Départ | Avant | Après |
|---|---|---|
| Genou | 94,6° | 75,3° |
| Hanche | 122,8° | 120,7° |
| Hanches au-dessus des genoux | 13,5 cm | ~16 cm |

Kettlebell au sol, Fin inchangée.
- **Échec restant : `bras_dans_corps_cm` = 1,87.** Images 26 à 35 : le haut de la boucle, que la consigne ne touche pas. L'original échoue à l'identique (image 26).
- **Dérogation.** Celle d'origine (`bras_corps` à 3 cm, au plafond de la leçon 2) est remplacée par `bras_dans_corps_cm` jusqu'à 1,9 cm, avec sa raison. Un pivot du coude de 10 à 30° ne descend pas sous 1,4 cm.
- **Verdict : livré.** Le contact du haut reste à traiter dans un autre lot (écart des mains sur l'anse).

### extension_triceps_haltere — LIVRÉ, code 0
- **Consigne.** Haltère vertical dans l'axe des avant-bras, mains en cœur sous le disque du haut ; trajectoire inchangée.
- **Fait.**
  - Main ouverte `O`. Les paumes regardent vers le haut, sous le disque du haut, 6 cm de part et d'autre de l'axe. L'angle des doigts est cherché image par image pour le poignet le moins incliné.
  - Haltère debout : les mêmes trois pièces mises en axe y, avec la même piste `haltere` qui porte maintenant son centre, 8,5 cm sous les paumes.
  - Les poignets restent sur leur trajectoire d'origine.

| | Avant | Après |
|---|---|---|
| Coude au départ | 7,8° | 12,7° |
| Coude à la Fin | 141° | 142,9° |
| Épaule | 168° | 166-167° |

Le contact de la main à la Fin (0,63 cm dans l'original) disparaît.
- **Essais rejetés à l'image :**
  - la prise relevée sur pull_over donnait un haltère au-dessus des mains ;
  - l'haltère collé à l'axe de l'avant-bras le mettait à l'envers en bas ;
  - des doigts tournés vers l'avant donnaient des sauts de 60° entre deux images.
- **Écart.** En bas, derrière la nuque, l'haltère pend vertical au lieu d'être exactement dans l'axe des avant-bras inclinés : c'est la gravité, comme sur la photo de la source.
- **Tour de table.**
  - Coach : conforme à weighttraining.guide.
  - Contradicteur : le losange des mains reste schématique avec le maillage O.
  - **Verdict : livré. Regarder en 2×.**

## En plus : les 4 pieds détachés — LIVRÉS
Chaque pose repasse par le modèle articulé de la fabrique, ce qui recolle les pieds (`pieds.js`). Pieds déplacés de :
- rowing_elastique : 5,14 cm ;
- gainage_tape_epaule : 3,09 cm ;
- poirier et poirier_contre_mur : 2,54 cm.

Aucune rotation n'est changée. `articulations_disjointes_cm` passe sur les 4.
- **poirier, poirier_contre_mur : code 0.**
- **rowing_elastique : code 1.** `poignet_inclinaison_radiale` vaut 25,0 pour un maximum de 25. C'est d'avant C1 et hors du périmètre.
- **gainage_tape_epaule : code 1.** `bras_dans_corps` vaut 1,32 (main P gauche, image 112). C'est d'avant C1 et hors du périmètre.

## Vérifications
- **fabriquer.js** : code 0 sur 15 des 18 fichiers. Code 1 sur les 3 autres, chaque fois pour un contrôle d'avant C1 et hors des zones corrigées : kettlebell, rowing_elastique, gainage_tape_epaule.
- **Recoller les pieds a fait bouger deux choses hors de `v2/`** (commit 3045b3e5) :
  - La déduction du centre de la cheville passe de (−4,49 ; 7,06 ; 8,14) à (−4,46 ; 7,07 ; 8,15) : ce sont les pieds détachés qui la tiraient. `squelette.js` suit (0,035 cm).
  - `anim-import.test.js` : la liste `PIEDS_DETACHES` est vidée.
  - `anim-commande.test.js` : rowing_elastique y échoue maintenant sur son poignet (25,0 pour 25) et non plus sur le pied.
  - Résidus articulaires sur les 481 fichiers après ce changement : aucun nouveau au-delà de 0,2 cm. extension_mollets_hack_squat_machine reste à 0,22, comme avant C1.
- **npm test : vert** sur l'état poussé 3045b3e5 (501 suites, 12 928 tests, `npm-test.log`). Au premier passage, avant la mise à jour, les 3 tests ci-dessus échouaient.

## Annexe A — table militaire debout (extension du poignet 55°, barre x = 2,13)

| Barre y | Coude | Épaule | Écart barre-peau |
|---|---|---|---|
| +2 | 141,2 | 19,9 | 1,2 cm |
| +4 | 140,2 | 25,7 | 2,4 cm |
| +6 | 139,6 | 28,2 | 2,1 cm |

Il faut x +5 à +7 pour atteindre 30-33° d'épaule, avec un écart de 5-7 cm.
