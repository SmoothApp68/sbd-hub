# La fabrique des animations 3D — conception (lot « fabrique », 01/12/2026)

> L'ancienne fabrique (Node : corps posé par des cibles, IK, « communs » par famille, assembleur, contrôles) a été perdue :
> elle ne vivait que sur une machine jetable (leçon 0). Celle-ci vit **dans le dépôt**, sous `v2-atelier/animations/fabrique/`,
> et ne touche jamais `v2/` : elle **lit** `v2/mouvements/*.json` et `v2/js/mouvement.js`, elle **écrit** dans un dossier de
> sortie (par défaut `os.tmpdir()`), jamais dans l'app. Copier un JSON fabriqué dans `v2/mouvements/` reste un geste d'un autre lot.

## 1. Le format « trainhub-mouvement/8 » (relu dans `v2/js/mouvement.js` et sur les 481 JSON)

Relevé sur les 481 fichiers (`squat_barre`, `developpe_couche_barre`, `curl_biceps_haltere`, `tractions`, `rowing_poulie_assis`,
`pompes`, `presse_a_cuisses`, `hip_thrust_barre`, `tapis_roulant`, `extension_triceps_corde` lus en détail) :

- **Écriture** : `JSON.stringify(objet)` sans espace ni retour final. Vérifié : `JSON.stringify(JSON.parse(texte)) === texte`
  sur les 481 fichiers. Quaternions à 4 décimales, translations à 2 décimales (aucune valeur n'en porte plus).
- **Clés toujours présentes** (481/481), dans cet ordre d'écriture le plus souvent : `format` (`"trainhub-mouvement/8"`),
  `cle` (slug), `nom`, `main` (`"B"` barre, `"D"` doigts, `"O"` ouverte : le maillage de main dessiné), `os`, `boucle`, `images`,
  `depart`, `fin`, `pistes`, `materiel`, `effacer` (groupes de muscles non dessinés), `sousTitre`, `points` (consignes),
  `bilan` (mesures libres), `camera` (`{cible:[x,y,z], dist, auto?}`).
- **Clés facultatives** : `controles` (479 ; `[{nom, valeur, min?, max?}]`), `derogations` (68 ; `[{controle, jusqua_cm, raison}]`),
  `vues` (196 ; `{nom:[azimut, élévation]}` qui complète `profil/face/dos/troisQuarts`), `vueInitiale` (379), `hauteurVue` (181,
  défaut 320), `mainG`/`mainD` (`"P"` : main d'appui à plat, par côté), `cote` (`"droit"|"gauche"` : un seul bras coloré),
  `versions`/`versionOuverture`/`version` (12 fichiers, dont les variantes `slug--variante.json` hors CATALOGUE).
  L'ordre des clés varie d'un fichier à l'autre (ex. `camera` avant ou après `bilan`) : l'import le **garde**.
- **`os`** : la même liste de 30 os, dans le même ordre, dans les 481 fichiers :
  `tronc thorax tete cou_mi cuisse_d tibia_d pied_d bras_d avbp_d avbd_d hanche_mi_d genou_mi_d cheville_mi_d epaule_mi_d coude_mi_d
  main_d` (+ les mêmes en `_g`) `omoplate_d omoplate_g`.
- **Une pose** = pour chaque os de `os`, `[qx, qy, qz, qw, tx, ty, tz]` : la transformation rigide de l'os **dans le repère du
  corps** (cm ; x devant, y haut, z côté droit). Le squelette du glTF est **plat** (les 30 os sont enfants directs du nœud `corps`,
  sans TRS) : `mouvement.js` compose ces 7 nombres directement dans `bone.matrix` (`poserOs`). Un sommet au repos `v` (après la
  matrice de liaison, qui n'est que la déquantification) va en `q·v + t`.
- **`boucle`** : `{dur (s), N (images), instants:{nom:{p, t}}, depart, fin, etapes:[{de, a, t0, t1}], annonces:[{de, a, texte, instant?}]}`.
  `images` a `N` poses, l'image k est à `t = k·dur/N` ; la lecture interpole (slerp + lerp) entre images voisines, en boucle.
  `depart` et `fin` sont les poses figées des boutons « Départ » et « Fin ».
- **`pistes`** : `{nom:{images:[N], depart, fin}}` ; une valeur est un nombre (angle d'une pièce, 78), un `[x, y]` (146) ou un
  `[x, y, z]` (162). Une pièce de `materiel` les suit par `suit:{piste}` (translation) ou `suit:{angle:{piste, pivot, axe, zero}}`.
- **`materiel`** : `sol`, `repere`, `barre`, `barreFixe`, `banc`, `haltere`, `kettlebell`, `poulie`, `machine` (pièces), `lien`,
  `tapis` ; développé par `Commun.developper` (le même code que l'app : la fabrique **l'importe** de `v2/js/mouvement.js`, jamais
  une copie). Une prise est un solide `prise: true` ; un haltère `suit:{os:'main_d'}` porte `position`/`quaternion` = la prise au repos.

Ce que l'app ne lit pas (`controles`, `derogations`, `bilan`) est la trace de la fabrique : elle les réécrit.

## 2. Le corps et le squelette, lus dans `v2/mouvements/corps-glb.json`

- Le fichier est `{b64}` : un GLB (glTF 2.0, `KHR_mesh_quantization`). `extras` : `os` (30), `muscles` (22 groupes), `unite: cm`,
  `repere: "x devant, y haut, z côté droit"`. Sept maillages à peau : `muscles` (22 984 sommets, attribut `_MUSCLE`),
  `noyau` (10 180), `mains_B`, `mains_D`, `mains_O`, `mains_P_g`, `mains_P_d`. Le lecteur Node (`corps.js`) décode les accesseurs
  (entiers normalisés compris) et rend chaque sommet au repos en cm, ses 4 os et poids, et ses triangles.
- **Le `noyau` est fait de 10 volumes FERMÉS** (chaque arête servie deux fois ; 13 arêtes à 4 faces) : tête · tronc · bras+coude
  (×2) · avant-bras distal (×2) · cuisse+jambe (×2) · pied (×2). **Mais ce n'est pas le corps** (corrigé en construisant, 01/12) :
  à la taille, le tronc du noyau n'a que 8 cm d'épaisseur, derrière les abdominaux. Le corps visible est la RÉUNION des solides
  (22 groupes de muscles, chacun fermé à ses rares trous près, et le noyau), avec des vides et des fentes entre eux. La mesure de
  profondeur se fait donc sur un **corps plein reconstruit** (§4, `voxels.js`).
- **Les articulations ne sont pas dans le glTF** (aucune translation de nœud). Elles se déduisent des 481 animations : pour deux os
  A et B qui partagent une articulation, le centre c vérifie `T_A(c) = T_B(c)` à chaque image ; on le résout aux moindres carrés
  sur 8 968 poses. Résidus moyens 0,003 à 0,03 cm, max ≤ 0,06 cm (cheville : max 5,1 cm, un pied détaché dans 1 fichier à
  signaler). La table vit dans `squelette.js`, et `deduire-squelette.js` la recalcule (un test vérifie qu'elle n'a pas dérivé) :

  | articulation | parent → enfant | centre au repos (cm) |
  |---|---|---|
  | rachis (pli unique) | tronc → thorax | (−3,00 ; 105,99 ; 0) |
  | cou | thorax → tete | (−4,47 ; 144,50 ; 0) |
  | sterno-claviculaire | thorax → omoplate | (2,50 ; 139,81 ; ±2,00) |
  | épaule | omoplate → bras | (−2,67 ; 138,22 ; ±16,82) |
  | coude | bras → avbp | (−3,94 ; 109,90 ; ±21,61) |
  | prono-supination | avbp → avbd | rotation pure autour de l'axe coude → poignet |
  | poignet | avbd → main | (1,40 ; 85,59 ; ±26,46) |
  | hanche | tronc → cuisse | (−0,53 ; 85,95 ; ±8,43) |
  | genou | cuisse → tibia | (−3,23 ; 44,99 ; ±7,83) |
  | cheville | tibia → pied | (−4,49 ; 7,06 ; ±8,14) |

- **Les os « _mi »** (peau des plis) : `cou_mi`, `hanche_mi`, `genou_mi`, `cheville_mi`, `epaule_mi`, `coude_mi` = **slerp à ½**
  entre le parent et l'enfant (vérifié : écart ≤ 0,02° une fois les quaternions renormalisés), translatés pour garder le centre
  de l'articulation fixe. `epaule_mi` est entre `omoplate` et `bras` (pas `thorax`).
- **L'avant-bras en deux os** : `avbp` = le bras plié au coude SANS torsion (torsion d'avbp autour de l'axe de l'avant-bras :
  0,00 ± 0,005 du total) ; `avbd` = `avbp` × une rotation pure autour de l'axe coude → poignet (résidu 0,03°) : c'est la
  prono-supination.
- **Le modèle articulé** (`pose.js`) : une pose = la transformation du `tronc` + une rotation locale par articulation (10 par côté
  et le rachis, le cou) ; la cinématique directe rend les 30 os, `_mi` compris. C'est la seule façon de produire une pose :
  aucun os n'est posé à la main, aucune `_mi` n'est écrite ailleurs.

### Ajouter un os `rachis_mi` (lot 17, « le rachis plie en plusieurs points ») — étude, rien n'est fait dans ce lot

Aujourd'hui le rachis n'a qu'un pli (tronc → thorax, centre y = 106). Un second pli exige trois choses, et l'app casse si l'une manque :
1. **Le corps** : un 31ᵉ os dans `corps-glb.json` (joints des 6 peaux, matrices de liaison, `extras.os`) et une repondération
   des sommets du tronc entre `tronc`, `rachis_mi` et `thorax` — c'est un fichier de `v2/` (interdit ici) et le seul chantier lourd.
2. **Les 481 JSON** : `mouvement.js` fait `ordre = ex.os.map(n => os[n])` et ne pose que les os listés. **Leçon 8** : un os qu'une
   animation ne liste pas garde la pose de l'animation précédente. Un corps à 31 os avec d'anciens JSON à 30 os laisserait donc
   `rachis_mi` figé dans la pose du dernier exercice vu. Il faut soit réécrire les 481 JSON avec `rachis_mi` (l'IMPORT le permet :
   `rachis_mi` = la part basse du pli, cf. sources du lot 17 : flexion 0,65 / inclinaison 0,48 / rotation 0,5 aux lombaires),
   soit que l'app remette au repos tout os non listé (un changement de `mouvement.js`, avec sa preuve octet pour octet sur les
   autres lecteurs, leçon 4).
3. **Un seul geste** : corps et JSON dans la même PR ; un JSON à 31 os servi avec l'ancien corps planterait (`os[n]` indéfini).

Recommandation : ne pas ajouter l'os avant que la fabrique refasse les priorités (leçon 9) ; faire le jour venu corps + 481 JSON
(passés par l'import) + remise au repos des os non listés dans `mouvement.js`, en une PR, avec la vérification sur téléphone.
La fabrique porte déjà le pli en deux parts dans son modèle (`rachis: {bas, haut}`), écrit aujourd'hui en un seul pli.

## 3. L'architecture (`v2-atelier/animations/fabrique/`)

| fichier | rôle |
|---|---|
| `corps.js` | lit `corps-glb.json` : sommets au repos, os et poids, triangles, groupes de muscles, morceaux du noyau |
| `prolonger-grand-dorsal.js` | passé une fois, le 26/12/2026 : ajoute au corps le bas du grand dorsal, qui manquait |
| `squelette.js` / `deduire-squelette.js` | la table des articulations (§2) et sa déduction depuis les JSON |
| `pose.js` | modèle articulé ↔ 30 os : cinématique directe, `_mi`, décomposition d'une pose existante (import) |
| `ik.js` | IK analytique à 2 os (bras : épaule-coude-poignet ; jambe : hanche-genou-cheville) avec un pôle (où va le coude/genou) |
| `poseur.js` | pose un corps par CIBLES : bassin, pli du rachis, tête, omoplates, mains (position + orientation de prise), pieds |
| `assembleur.js` | une RECETTE → le JSON format 8 : poses clés, étapes, courbe d'aisance, images, pistes, matériel, caméra, contrôles |
| `peau.js` | la peau posée (skinning linéaire), le même calcul que three.js |
| `voxels.js` | le corps PLEIN au repos (voxels de 0,5 cm par région, champ de profondeur signé) : le juge des contacts (§4) |
| `controles.js` | les juges (§4), chacun avec un test qui plante son défaut ; le témoin de la leçon 1 |
| `communs.js` | le vocabulaire des recettes : angles anatomiques, miroir gauche/droite, prises des mains, étapes |
| `cadrage.js` | la caméra : `Commun.chercherCamera` de l'app sur les points extrêmes de la peau posée et du matériel |
| `comparer.js` | l'écart image par image, en angles, entre deux animations |
| `importer.js` | un JSON existant → un objet de travail (métadonnées intactes + poses articulées) ; `exporter` le réécrit |
| `recettes/*.js` | une recette par animation refabriquée (squat_barre, developpe_couche_barre, curl_biceps_haltere) |
| `fabriquer.js` | la commande : `node v2-atelier/animations/fabrique/fabriquer.js <slug>` ou `--tous` |

- **Recette** : `{cle, nom, main, dur, N, etapes, poses: {depart: cibles, fin: cibles}, materiel, pistes?, meta}`. Une pose clé
  est un jeu de cibles ; une image intermédiaire = les cibles interpolées à `p = aisance(u)` puis REPOSÉES (IK à chaque image),
  comme l'ancienne fabrique (vérifié sur `squat_barre` : les images intermédiaires ne sont pas des slerp de `depart`/`fin`, l'écart
  monte à 16° au milieu de la descente — la barre suit une ligne, le corps suit la barre).
- **Les « communs » par famille de geste** (squat, développé, curl…) sont des fonctions de recette, sans état ; un défaut d'un
  commun se corrige par une OPTION (leçon 4), avec la preuve que les autres recettes rendent un JSON octet pour octet identique.
- **Vues et caméra** : `Commun.chercherCamera` de l'app (mêmes marges, réserve 0,003) sur la peau posée (tous les sommets) +
  `Commun.pointsCadre` du matériel, aux 12 instants de `Commun.instants12`.

## 4. Les contrôles et leurs seuils

Un contrôle rend `{nom, valeur, min?, max?, ok}` et s'écrit dans `controles`. **Aucune dérogation ≥ 3 cm** (leçon 2) ; une
dérogation dit sa raison et sa contre-mesure.

| contrôle | mesure | seuil | source |
|---|---|---|---|
| `bras_dans_corps_cm` | profondeur max d'un sommet du bras (muscles + noyau + main dessinée) dans le corps plein, tous os hors du bras | ≤ 0,5 | leçons 1-2 |
| `jambe_dans_jambe_cm` | profondeur max d'une jambe dans les os de l'autre | ≤ 0,5 | leçons 1-2 |
| `materiel_sous_la_peau_cm` | profondeur max d'un point de solide `collision` dans le corps plein (hors prise à moins de 12 cm d'une main, hors objet porté par un os) | ≤ 0,5 | leçon 2 |
| `hanche_flexion_max_deg` | angle de la cuisse dans le plan sagittal du bassin (os `tronc`) | ≤ 130 (≤ 125 exercice repris) | leçon 7 (juge de l'audit, 27/11) |
| `cheville_dorsiflexion_*_max_deg` | angle tibia / pied, au-delà du repos ; « en charge » si le pied est à moins de 1,5 cm du sol | ≤ 55 en charge, ≤ 30 sans appui | leçon 7 |
| `coude_flexion_max_deg` | angle bras / avant-bras | ≤ 152 | leçon 7 |
| `poignet_inclinaison_deg` | radiale / cubitale | ≤ 25 / ≤ 35 | leçon 7 |
| (clavicule) | élévation de l'omoplate bras levé | ~10° n'est PAS un défaut | McClure 2001 (leçon 7) |
| `pli_coude_cm` / `pli_genou_cm` | profondeur de l'avant-bras distal dans l'os du bras ; de la jambe et du pied dans l'os de la cuisse | ≤ 0,5, **à confirmer** : mesuré et montré, jamais un échec | le mollet touche la cuisse en squat profond (2 cm sur squat_barre ; 10 % des 481 au-delà de 1,1 cm) |
| `sol_min_cm` | sommet le plus bas de la peau dessinée | ≥ −0,5 | seuil des JSON existants (`pieds_sol_cm` min −0,5) |
| `prise_ecart_max_cm` | distance du point de prise de la main (`communs.PRISES`, relevé sur l'app) à l'axe du solide tenu, pour les prises que la recette déclare | ≤ 1,5 | seuil des JSON existants (`mains_barre` 1,45) |
| `saut_os_max_deg` / `saut_os_max_cm` | écart d'une image au MILIEU de ses deux voisines (différence seconde : une remontée rapide n'est pas un saut), en rotation et au centre de l'os, boucle comprise | ≤ 25° / ≤ 8 cm | relevé sur les 481 : max 17,2° et 6,7 cm (§7) |
| `articulations_disjointes_cm` | résidu du modèle articulé (un os qui quitte son articulation) | ≤ 0,2 | ≤ 0,06 sur les fichiers sains |
| `materiel_mou_sous_la_peau_cm` | matériel `mou` (coussin, banc) dans le corps | ≤ 1,0, **à confirmer** : mesuré et montré, jamais un échec | le dos s'enfonce dans le coussin (10 % des 481 au-delà de 1,3 cm) |

**Le témoin (leçon 1) est un test, pas une option** : pour chaque mesure de profondeur, on enfonce exprès un membre de
2, 4, 6, 8 et 10 cm dans le corps ; la profondeur lue doit croître et rester à ±0,5 cm de l'enfoncement planté au-delà de 3 cm.
Chaque contrôle a un test jest qui plante un défaut (bras dans le tronc, pied sous le sol, coude à 160°, main à 3 cm de la barre,
saut de 40° entre deux images) et prouve qu'il est attrapé.

**La mesure — le corps plein (`voxels.js`)**, après deux essais abandonnés (le noyau seul n'est pas le corps ; une « peau
extérieure » choisie par lancer de rayons fuit par les fentes entre muscles) :
1. chaque solide (composante connexe des muscles, morceau du noyau) est rempli par parité, en voxels de 0,5 cm, et rangé dans
   sa RÉGION (tronc, tête, membre supérieur ×2, membre inférieur ×2) ;
2. chaque région est FERMÉE à part (dilatation, remplissage du dehors, érosion ; le tronc tranche par tranche horizontale avec
   un rayon de 5 cm, car il est ouvert au cou, aux épaules et aux hanches) : les vides et les fentes deviennent du corps
   (tronc 29,8 L, profondeur max 11,3 cm), sans souder un bras au tronc ;
3. chaque voxel appartient à l'os dominant du sommet le plus proche ; un champ de distance SIGNÉ (transformée de distance
   exacte, Felzenszwalb & Huttenlocher 2012), lu par interpolation trilinéaire, donne la profondeur au mm ;
4. un point posé p est DANS l'os b si T_b⁻¹(p) tombe dans le corps à un voxel de b : aucune normale, aucune face intérieure.
   Les sommets à moins de 12 cm du centre de l'épaule (de la hanche) ne jugent pas un contact : c'est la peau de la jonction
   (deltoïde sur l'omoplate, aine), qui glisse sur le tronc quand le membre bouge. Les sommets déjà dedans au repos non plus.

Le témoin (test) : un point planté de 2 à 10 cm vers le voxel le plus profond du tronc est lu à ±0,5 cm, au repos comme dans
le corps penché du bas du squat ; un bras enfoncé de 0 à 10 cm dans le flanc : la lecture croît (0 → plus de 5 cm).

## 5. L'IMPORT : un JSON existant comme point de départ d'une variante

`importer(json)` rend `{meta, poses: {depart, fin, images[]}, pistes, materiel}` où `meta` garde **toutes** les clés et leur
ordre, et chaque pose est décomposée en modèle articulé (racine + rotations locales). Deux allers-retours sont testés :
1. **brut** : `exporter(importer(texte))` sans modification = le même texte, octet pour octet (les poses brutes sont gardées) ;
2. **articulé** : les poses repassées par le modèle articulé (cinématique directe) puis réécrites : l'écart numérique est mesuré
   et documenté (§7), il vient des arrondis du fichier (4 et 2 décimales) et du centre déduit des articulations.

Une variante = `importer` + une modification des rotations locales ou des cibles (ex. « prise large » : mains écartées, IK refait) +
`assembleur` ; ce qui n'est pas modifié reste au mot près.

## 6. Ce que la conception a déjà relevé (à traiter dans d'autres lots)

- **45 fichiers portent une dérogation `bras_corps` à 3 cm** et 3 à 2,98 cm : exactement le plafond de la mesure par normale
  (leçon 2 : « jamais de dérogation ≥ 3 cm »). La mesure par volume dira si ce sont de vrais contacts.
- Un fichier porte un pied détaché de la cheville (résidu 5,1 cm sur le centre de la cheville) : à identifier par la fabrique.

## 7. Résultats (tenu à jour par le lot)

État au 01/12/2026 (branche `anim-fabrique`). Tests : `npx jest tests/unit/anim-` (import, fabrique, contrôles, commande) ;
`npm test` complet vert (499 suites).

**(a) Allers-retours.** Brut : 481/481 fichiers réécrits octet pour octet. Articulé (chaque pose repasse par le modèle) :
≤ 0,023° et ≤ 0,05 cm par os sur 477 fichiers — l'écart vient des arrondis du fichier (4 et 2 décimales), ~22 % des nombres
changent d'une unité sur leur dernière décimale. Hors de ça : 4 fichiers dont un pied est détaché de la cheville
(rowing_elastique 5,1 cm, gainage_tape_epaule 3,1, poirier et poirier_contre_mur 2,6) ; le modèle les recolle.

**(b) Trois animations refabriquées de zéro**, comparées image par image (angle de chaque rotation locale) :
| animation | pire écart | où, et pourquoi |
|---|---|---|
| squat_barre | 4,8° | genou en milieu de descente : l'aisance n'est pas exactement celle de l'ancienne fabrique ; bras ≤ 1° |
| developpe_couche_barre | 9,9° | constant sur l'avant-bras : l'app met une torsion dans le poignet (main / avant-bras), la fabrique la porte par l'avant-bras (le poignet n'a pas de rotation propre) |
| curl_biceps_haltere | 14,8° | l'ancienne animation fait tourner le bras de 10° en 2 images au début de la montée ; la fabrique interpole sans saut. Poses figées ≤ 1° |

**(c-d) `fabriquer.js --tous` sur les 481 JSON de l'app** (≈ 5 s par animation, 40 min en tout) : 85 en échec.
| contrôle | échecs | ce que ça dit |
|---|---|---|
| hanche_flexion_max_deg | 19 | squats et soulevés : jusqu'à 143° (le bassin et les lombaires ne font qu'un os : la flexion lombaire est comptée à la hanche) — leçon 7 |
| bras_dans_corps_cm | 19 | shrugs, kettlebells, swings, tirage entre les jambes : 1,8 à 3 cm. **14 des 49 dérogations `bras_corps` (posées au plafond de 3 cm de l'ancienne mesure) sont de vrais contacts** ; les 35 autres passent |
| poignet_inclinaison_radiale | 26 | jusqu'à 44° (flexion_laterale_cou_disque, squat_overhead, arraché) |
| cheville sans appui | 12 | burpee, step-up, relevé de genoux assis (jusqu'à 79°) |
| articulations_disjointes_cm | 5 | les 4 pieds détachés + extension_mollets_hack_squat_machine (0,23 cm) |
| coude, pli du coude, poignet cubital, jambe dans jambe, cheville en charge, matériel | 5, 4, 3, 2, 1, 1 | hip_thrust_poids_corps (coude 164°, poignet 67°), squat_avant (main sur le bras), abdos_ciseaux |
Seuils À CONFIRMER, montrés sans échouer : pli du genou (90 au-delà de 0,5 cm), dos dans un coussin (79 au-delà de 1 cm).
Recettes : curl et développé passent tout ; squat_barre échoue à la hanche (143°), comme l'animation de l'app.

**Ce qui manque encore** : les recettes des autres familles (soulevé, militaire, tractions, rowing — leçon 9) ; la vérification
à l'image (leçon 5 : un rendu des vues, aucun contrôle ne la remplace) ; un `rachis_mi` (§2) pour dire la hanche juste ; des
sources pour les seuils « à confirmer » ; l'assembleur n'écrit pas encore de `bilan` (vide) ; les animations à `versions`
(variantes `slug--x.json`) ne se fabriquent pas encore.
