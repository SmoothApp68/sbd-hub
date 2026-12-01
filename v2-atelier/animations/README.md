# Atelier des animations 3D — outils de revue

L'app joue 481 fichiers d'animation (`v2/mouvements/*.json` : 475 slugs du `CATALOGUE` de `v2/js/mouvement.js`
et 6 versions `<slug>--<version>.json`), sur un corps commun (`v2/mouvements/corps-glb.json`). La fabrique qui
les a produits est perdue ; ces outils servent à les **faire relire**, sans rien changer dans `v2/`.

Tout ce qui sort de ces outils (PNG, mesures) va **hors du dépôt**, dans `/home/claude/anim/` (trop lourd).
Les outils, eux, se commitent (leçon 0 : ce qui n'est pas poussé n'existe pas).

## Les outils (`outils/`)

| Outil | Ce qu'il fait | Commande |
|---|---|---|
| `capturer.js` | Rend UNE animation **avec le vrai code de l'app** (`mouvement.js` + three.js de `v2/vendor/`), navigateur ouvert par `Garde.lancer`, fichiers servis par le serveur de banc (`v2-atelier/banc/serveur-pages.js`) : aucun réseau extérieur. Instants : départ, 25 %, milieu, 75 %, fin (+ le pire, si on donne un temps). Angles : profil, face, trois-quarts. 380 px de large et 2× (760 px). Sortie : PNG. | `node v2-atelier/animations/outils/capturer.js squat_barre --pire 1.54 [--sortie dossier] [--angles profil,face,troisQuarts] [--echelles 1,2] [--catalogue muscles.json]` |
| `planche.js` | Une **planche** par exercice : une image, 5 instants × 2 angles (profil, face), légendée avec le slug, le nom et les muscles affichés ; une 6ᵉ colonne « Pire » (cadre orange) si `--mesures` signale un seuil dépassé dans la boucle. Plusieurs ouvriers dans un seul navigateur ; passes reprenables. | `node v2-atelier/animations/outils/planche.js --mesures /home/claude/anim/mesures.json --paralleles 2 --budget 24 --reprendre` (ou `--slugs a,b`, `--lot /home/claude/anim/familles.json:0`) |
| `mesures.js` | Lit les JSON (aucun rendu) : les angles articulaires **par image** (hanche, genou, cheville, coude, épaule, poignet, rachis), les seuils de la leçon 7 dépassés, les articulations disjointes. | `node v2-atelier/animations/outils/mesures.js [--sortie /home/claude/anim/mesures.json] [--slugs a,b] [--sans-images]` ; `--calibrer` montre la calibration du poignet |
| `familles.js` | Les animations en 4 lots équilibrés pour 4 relecteurs (jambes/hanches ; poussées ; tirages ; abdos-gainage-figures-mobilité-isolation), les plus faites en tête. | `node v2-atelier/animations/outils/familles.js [/home/claude/anim/familles.json]` |

Les bancs prennent le verrou commun (`tests/banc/verrou.js`) : une capture attend qu'aucun autre banc ne tourne
(`--sans-verrou` pour l'écarter). Chromium : `CHROME_BIN`, sinon le plus récent de `/opt/pw-browsers/`.

### Détails qui comptent

- **Instants** (`capturer.instants`) : « Départ » et « Fin » sont les poses des boutons de l'app (`A.depart`, `A.fin`) ;
  25 / 50 / 75 % se prennent sur le trajet de `boucle.instants[boucle.depart].t` à `boucle.instants[boucle.fin].t`
  (en avançant dans la boucle) ; si les deux tombent au même temps, sur la boucle entière.
- **Une page neuve par animation** : le corps est partagé entre les cartes et un os non posé garde la pose d'avant
  (leçon 8) ; chaque capture montre l'animation comme à la première ouverture d'une fiche.
- **Rendu** à devicePixelRatio 1 : un PNG « 1× » fait exactement 380 px ; le « 2× » est le même cadrage rendu
  à 760 px. (Sur téléphone, l'app plafonne son pixelRatio à 1,5.)
- **Muscles** : ceux que colore l'app viennent de la table `exercises` (Supabase), qui n'est pas dans le dépôt et
  ne se lit pas d'ici. Sans `--catalogue`, les primaires sont relues dans `sousTitre` du JSON par les libellés de
  l'app (`Commun.LIBELLES`) et la planche écrit « Muscles (sous-titre du JSON) » : **secondaires et stabilisateurs
  manquent alors**. `--catalogue` prend `{ slug: { primaires, secondaires, stabilisateurs } }` (export préparé côté Claude.ai).
- **Angles de `mesures.js`** : les centres articulaires ne sont écrits nulle part ; ils se retrouvent par moindres
  carrés (le point que deux os voisins portent au même endroit à chaque image ; résidu ≈ 0,01 cm). Hanche = 180° −
  angle (axe haut du tronc, cuisse), la définition la plus proche des 137 valeurs de hanche des bilans (écart moyen 7°) ;
  poignet calibré sur 55 bilans (« < 0 = extension ») et, pour la main d'appui à plat « P », ramené de 90° (16 bilans
  de pompes, écart 1,6°) ; inclinaison > 0 = radiale. Cheville « en appui » = centre de la cheville à moins de 12 cm
  du sol (un pied sur un plateau de presse compte « sans appui » : à relire à l'image). Le détail est en tête du fichier.
- Une mesure ne juge rien seule (leçons 1, 2, 5) : un seuil dépassé est **une image à regarder**, pas un verdict.

## Le format d'une animation, tel que `v2/js/mouvement.js` le lit

Format `trainhub-mouvement/8` (champ `format`). Unités : cm et degrés ; repère du corps : **x vers l'avant, y vers
le haut, z vers la droite** (z > 0 = côté droit).

| Champ | Lu par | Sens |
|---|---|---|
| `cle`, `nom` | `retenirVersion`, `aria-label`, `alt` | le slug et le nom affiché |
| `os` | `charger`, `poserOs` | la liste des os posés (30 : `tronc`, `thorax`, `tete`, `cou_mi`, `cuisse_d`, `tibia_d`, `pied_d`, `bras_d`, `avbp_d`, `avbd_d`, `*_mi_*`, `main_d`, … `_g`, `omoplate_d/g`). Dans le corps, tous les os sont à plat sous `corps`, à l'identité au repos : une valeur est la transformation de l'os dans le repère du corps. |
| `images` | `instant` | `N` images de la boucle ; `images[i][k]` = `[qx, qy, qz, qw, tx, ty, tz]` de l'os `os[k]` ; entre deux images : slerp des quaternions, interpolation linéaire des positions |
| `depart`, `fin` | `instant` (modes `'depart'` / `'fin'`) | une image chacune (même forme), les poses des boutons « Départ » et « Fin » (et du mouvement réduit : « Fin ») |
| `boucle` | `instant`, `annoncer`, `changer` | `dur` (s), `N` (images), `instants` (`{ nom: { p, t } }`), `depart` / `fin` (noms d'instants), `etapes`, `annonces` (`{ de, a, texte, instant }` : le sous-titre parlé pendant `[de, a]`) |
| `pistes` | `instant`, `Commun.placer` | `{ nom: { images: [...], depart, fin } }` : des valeurs animées (une position `[x, y, z]` ou un nombre, un angle) que le matériel suit |
| `materiel` | `Commun.developper` | la liste des objets : `sol`, `repere` (la ligne pointillée orange, `x`), `barre` (`longueur`, `milieu`, `disques {rayon, z, epaisseur}`), `barreFixe`, `banc` (`haut`, `x0`, `x1`, `forme` plat/incliné/vertical, `angle`, `dossier`), `haltere`, `kettlebell`, `poulie` (`ancre`, `colonne`, `poignee {forme simple/barre/v/corde, mains, axe, brin}`), `machine` (`pieces` qui suivent un os, une piste ou un `angle` animé), `lien` (élastique entre deux points), `tapis` ; chacun peut `suit: { piste }`, `{ os }`, `{ angle }`, `{ mains }` et porter `position`, `rotation` / `quaternion` ; un type inconnu fait échouer le montage |
| `main` | `charger` | la main dessinée : `'B'` (barre), `'D'`, `'O'` (haltère tenu à deux mains) |
| `mainG`, `mainD` | `mainsPlates` | `'P'` : la main d'appui à plat de ce côté (v10) |
| `effacer` | `masquer` | les muscles du corps à ne pas dessiner (noms de groupes du corps, ex. `avant_bras`) |
| `cote` | `colorer` | `'droit'` / `'gauche'` : un exercice à un bras ne colore que ce côté (sauf abdominaux et bas du dos) |
| `camera` | `charger` | `{ cible: [x, y, z], dist }` ; absente : cadrage automatique (`cadrageAuto`, 12 instants, mêmes marges que la fabrique) |
| `vues`, `vueInitiale` | `Commun.vuesDe`, `carte` | angles nommés `{ nom: [azimut, élévation] }` qui complètent / remplacent `profil [0,6]`, `face [90,6]`, `dos [-90,6]`, `troisQuarts [45,6]` ; la vue d'ouverture (défaut `profil`) |
| `hauteurVue` | `Commun.hauteurDe` | hauteur de la vue pour 356 px de large (défaut 320) |
| `versions`, `version`, `versionOuverture` | `versionsDe`, `h.version` | v9 : `[{ id, libelle, fichier }]` ; ≥ 2 versions → la rangée « Version » ; le choix est retenu sur l'appareil (`th-mouvement-version-<cle>`) |
| `sousTitre`, `points`, `controles`, `bilan`, `derogations` | **non lus** par l'app | traces de la fabrique : le sous-titre (muscles en clair), les consignes, ses contrôles, ses mesures et ses dérogations. `bilan` sert de référence à la calibration de `mesures.js`. |

Le JSON ne porte **aucun muscle** (garde : `tests/unit/v2-mouvement.test.js`) : les muscles colorés viennent du catalogue
de l'app, passés à `THMouvement.monter(…, { muscles: { primaires, secondaires, stabilisateurs } })`.
