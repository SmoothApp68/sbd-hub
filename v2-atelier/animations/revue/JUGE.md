# Juge à froid — revues R1 à R4 des animations 3D (01/12/2026)

Lecture seule. Planches regardées pour les 31 « a_corriger », les 15 exercices les plus faits et 12 « optimal » tirés au
hasard (graine 20261201, 3 par lot). Captures 2× refaites (copie de `origin/anim-atelier-capture` dans
`/home/claude/anim/juge-revue/copie`, sorties dans `juge-revue/cap/`) sur 13 exercices : les 10 corrections majeures
+ `souleve_de_terre_barre`, `souleve_de_terre_prise_arrache_barre`, `squat_barre`. Base : 3 SELECT (textes, muscles,
liste des valeurs de muscles). Détail machine : `JUGE.json`.

## 1. Les 31 « a_corriger » : tous confirmés à l'image, 2 consignes refaites

Tous les défauts sont réels et visibles à 380 px (sauf `releve_genoux_assis`, à peine visible : priorité 5).

| Prio | Slugs | Verdict du juge | Source vérifiée en ligne |
|---|---|---|---|
| 1 | 5 développés militaires (barre, debout, assis, Smith, élastique) | Confirmé (2×) : coudes derrière la barre, bras collés au buste au départ. Consigne R2 juste. | StrongLifts : coudes presque sous la barre de profil, avant-bras verticaux |
| 1 | **`souleve_de_terre_barre` (manqué)** | Jugé « optimal » par R1. En réalité : hanche 130° et genou 74° au départ, buste couché sur les cuisses, pli du ventre visible en 2×. | Stronger by Science : hanche ~100-110°, genou ~50-60° |
| 2 | 4 dips triceps | Confirmé : buste à 34° en bas, autant que le dips torse. | Fitness Volt : triceps = buste surtout droit ; torse = penché |
| 2 | SdT haltère, kettlebell, barre hex | Confirmé (2×) : départs ou bas de squat (genou 94 à 107°). | SBS (barre hex à 2-6° du conventionnel), Muscle & Strength, StrongFirst, NASM |
| 2 | `extension_triceps_haltere` | Confirmé (2×) : haltère horizontal tenu par la poignée. | weighttraining.guide : vertical, mains en cœur sous le disque |
| 3 | `souleve_de_terre_deficit_barre` | Défaut confirmé ; **consigne amendée** : la cible « ≤ 130° » posée au plafond ne juge rien (leçon 2). Il faut viser ≤ 125° en relevant la poitrine, sans descendre le genou sous 80°. | powerliftingtechnique.com : en déficit, les hanches partent plus bas et le genou plie plus |
| 3 | `souleve_de_terre_prise_arrache_barre` | Défaut confirmé (2×) ; **consigne R1 rejetée** : relever les hanches en ferait un départ jambes tendues. Il faut garder les hanches juste au-dessus de la parallèle et relever la poitrine. | Garage Gym Reviews : hanches juste au-dessus de la parallèle, poitrine haute |
| 3 | SdT sumo haltère ; crunch poulie ; mollets barre / Smith | Confirmés (crunch et mollets en 2×). | StrongFirst, ExRx, ACE |
| 4 | SdT sumo kettlebell | Confirmé, mais l'écart est modéré : relever de ~5 cm, sans aller au-delà (le sumo garde des cuisses presque horizontales). | NASM + texte de la base |
| 4 | 5 rowings / tirages machine | Confirmé (2×) : levier gauche penché de 10°, côté droit vertical. | JSON |
| 4 | Pompes contre le mur, tirage poitrine bras tendus (élastique), étirements mollet et soléaire | Confirmé : la vue Face ne montre que le mur ou la porte. Je préfère une vue de trois quarts avant, `[70, 10]`, à `[-90, 6]` (une Face qui montre le dos) ou à `[140, 10]` (à vérifier). | planches |
| 4 | `dips_negatif` | Confirmé : la Fin montre la mi-descente. | planche |
| 5 | `releve_genoux_assis` | Défaut réel mais à peine visible ; correction à faible coût. | QUT, amplitudes de cheville |

## 2. Contrôle des « optimal »

- **Top 15** : 12 sont justes ; `developpe_militaire_barre` était déjà à corriger ; `squat_barre` est classé mineur, et seul
  le nom de son JSON est retenu ; **`souleve_de_terre_barre` est un défaut manqué** (voir plus haut). `hip_thrust_barre`
  (genou à 82° en haut), `pompes`, `rowing_haltere` et `developpe_couche_haltere` ont été relus : ils sont justes.
- **Les 12 tirés au hasard** : tous justes (`squat_haltere`, `squat_avant_kettlebell`, `squat_machine_smith`,
  `developpe_decline_machine_smith`, `developpe_couche_prise_neutre_haltere`, `developpe_couche_planches`,
  `oiseau_haltere`, `rowing_poulie_assis_prise_large`, `tractions_prise_mixte` (la main droite est bien en supination,
  vérifié dans le JSON), `planche_laterale` (coude à 97° : appui sur l'avant-bras, conforme au texte),
  `descente_excentrique_mollet`, `releve_de_genoux_suspendu`).
- **Taux** : 1 défaut manqué sur 27 « optimal » contrôlés. Il touche l'exercice n° 3 en usage, et la même famille que
  les 7 corrections de R1 (soulevés trop fléchis au départ). R1 a jugé le conventionnel au seuil (130° pile)
  au lieu de le comparer à une source : c'est exactement le piège de la leçon 2.

## 3. Textes et muscles

- **Textes** (3 à 6 lignes, sans ligne vide, au « tu ») :
  - `ecarte_machine` : texte de R2 retenu.
  - `extension_triceps_haltere` : une ligne ajoutée sur la prise verticale, qui suit la correction de l'animation.
  - `leg_extension_elastique` : « les mains sur les hanches », pour suivre l'animation, au lieu de redessiner les bras.
- **Muscles retenus** (valeurs du catalogue seulement) :
  - élévations frontales ×4 : triceps retiré des stabilisateurs. Coude tendu sous une charge pendante : ce sont les
    fléchisseurs qui tiennent, pas le triceps.
  - `tractions_scapulaires` : + `trapezes` en secondaire.
  - rowings à plat ventre ×3 : alignés sur les 30 autres rowings.
  - `elevation_y_incline_haltere` : `trapezes` en primaire. Réserve : dans l'app, `trapezes` compte surtout le haut
    (shrugs) ; c'est un choix de volume à trancher par Claude.ai.
  - curls inversés ×5 : `avant_bras` primaire, `biceps` secondaire (ExRx et weighttraining.guide : cible brachio-radial).
  - soulevés roumains haltère, kettlebell et élastique : `fessiers` passe en primaire, comme pour barre, Smith et
    déficit (incohérence relevée par R1 sans verdict).
- **Hors format** : `muscle_up_assiste` a `equipement = machine` alors que son nom et son texte parlent d'un élastique.
  Il faut passer à `elastique` ; le doublon avec `muscle_up_elastique` est à trancher par Claude.ai.

## 4. Mineurs qui méritent la correction (coût faible)

- Bouton Fin / Départ :
  - les 4 négatives (tractions et muscle-up) : harmonisées avec `dips_negatif`, qui était « a_corriger » chez R2 ;
  - `souleve_de_terre_avec_pause` ;
  - les 3 `fente_marchee`.
- Miroir des leviers des 2 versions `--prise_large` (même cause que les 5 machines).
- Vues masquées : `kickbacks_poulie`, `oiseau_machine`, `rowing_poulie_un_bras`, `tirage_vertical_elastique`.
- Ancre du câble de `extension_triceps_un_bras_poulie`.
- Nom du JSON de `squat_barre`.
- Les autres (poignets, chevilles en l'air, mains sur le disque, gilet) se voient en gros plan seulement : à laisser
  pour plus tard.

## Limites

- Je n'ai lu aucune source pour les vues masquées : ce sont des défauts d'affichage, constatés sur les planches.
- La trace sombre de `seal_row_barre` (R3) n'a pas été recapturée.
- `elevation_y_incline_haltere` repose sur la source de R3 (PMC2953285), que je n'ai pas relue.
- 5 instants par exercice : un défaut qui tombe entre deux instants peut échapper.
