# Le jeu — spec V1

> **Les ajouts depuis le 24/12/2026 sont dans [`deltas/`](deltas/)**, un fichier par sujet : `grep -l JEU-V1.md v2-atelier/specs/deltas/*.md`.

**Date :** 09/10/2026 · **Statut :** décidé par Aurélien les 06, 09 et 10/10 ; maquette `maquette-jeu-v5.html` ; mesures
`JEU-V1-MESURES-2026-10-09.md` (projet) ; référence `tests/unit/fixtures/jeu_ref.py` ; cas `tests/unit/fixtures/cas-jeu-v1.json`.
Remplace, pour la construction, `GAMIFICATION-V3.md` et sa révision du 09/10 (projet), qui restent la trace des choix.

## 1. Principes

1. **Un seul fil, sans boucle.** Les faits (`faits.js`) nourrissent le coach ET le jeu ; **le coach ne lit jamais le jeu**,
   et le jeu ne lit jamais le coach (ni plan, ni consigne, ni pari). Le coach ne parle jamais du jeu.
2. **Le jeu ne calcule pas de nouveau fait.** Il compte ce que les faits disent déjà : les séances, les séries de travail
   (`Modele.estTravail`), les muscles du catalogue et leur zone (`Semaine.zoneDuMuscle`, le regroupement du radar), le
   lundi d'une séance (`Semaine.bornesSemaine`, heure locale de l'appareil), les records du journal
   (`recordsDuJournal`, MOTEUR §9.23), les maximums des barres (`ceQueJeSais`), les exercices faits (`compterExercices`).
3. **Tout se recalcule** depuis l'historique. Sont stockés l'interrupteur (`profiles.jeu_actif`, v2_068, `NOT NULL DEFAULT true`), le titre choisi et ce qui se gagne une fois
   pour toutes : insolites, marches d'heures, titres à porter (24/12/2026, [delta](deltas/2026-12-24-succes-insolites.md)).
4. **Pur** : `etatDuJeu(entree)` ne lit ni l'horloge (le jour est passé : `aujourdhui`), ni le DOM, ni le réseau.
5. **L'XP ne vient que de l'entraînement réel.** Supprimer une séance de test la retire du jeu : c'est une correction. Un insolite gagné, lui, reste : il ne donne aucun point.
6. **Pas de rouge, pas de « dernier », pas de phrase sur l'assiduité.** Le fil de semaines ne retombe jamais, il se met en
   pause : une semaine vide ne se dit pas.

## 2. Les semaines actives : le fil qui monte

> **Amendé le 17/12/2026** (décision d'Aurélien, carte « Le fil monte, sans gels » ; décision 80 : « le fil ne se casse
> jamais »). Avant : une série d'affilée, des gels, une remise à 0 et une « meilleure série ». Tout cela est retiré : une
> seule notion, les semaines actives. Une semaine vide met le fil **en pause** ; il ne descend jamais et ne se dit pas.

- **Une semaine active** : au moins une séance terminée dont le début tombe dans la semaine (lundi 00:00 au dimanche 23:59,
  heure locale de l'appareil, `Semaine.bornesSemaine`, dates locales : passage à l'heure d'été ou d'hiver compris). Une
  séance sans série de travail compte aussi ; une séance sans début lisible est ignorée.
- **Le fil** = le nombre de semaines actives de toute la vie. Il ne compte pas les semaines vides, il ne les dit pas, il ne
  les rattrape pas. Plus de gel, plus de remise à 0, plus de « meilleure série » : ce n'étaient que des copies de ce nombre.
- Sortie : `actives`, rien d'autre. Les paliers `serie-N` (§5) se lisent sur ce même nombre ; un palier obtenu avant le
  17/12/2026 reste obtenu (le nombre de semaines actives ne descend jamais sous l'ancienne meilleure série).

## 3. Les muscles

- **Neuf entrées**, dans **l'ordre de `Semaine.ZONES`**, puis le cardio : Quadriceps, Fessiers et ischios, Mollets, Dos, Pectoraux, Épaules,
  Bras, Abdos, Cardio (clés `quadriceps`, `fessiers_ischios`, `mollets`, `dos`, `poitrine`, `epaules`, `bras`, `tronc`, `cardio`).
  Les huit premiers SONT les huit groupes de `Semaine.ZONES` (17/12/2026, « tout doit être le même fil » : une seule table,
  `Jeu.ORDRE_DES_MUSCLES` la lit) ; l'ancienne zone « Jambes » n'existe plus nulle part.
- **Une série de travail** donne, à **chaque** zone qu'elle touche, **1 point** si un muscle principal de l'exercice est
  dans la zone, sinon **½ point** si un muscle secondaire y est, sinon **¼ point** si un muscle stabilisateur y est (v2_069) — **une fois par zone**, la plus forte contribution, jamais
  additionnées (un squat donne 1 à Quadriceps et ½ à Fessiers et ischios, jamais deux fois au même groupe). Un muscle hors des huit groupes ne donne rien.
- **Cardio** : un exercice **de sortie** (`Modele.estExerciceSortie` : sans charge, mesuré en temps ou en distance-temps)
  **sans muscle principal** (`!Semaine.porteDuVolume`) donne **1 point par minute** de ses séries de travail
  (`duree_s ÷ 60`), et **rien aux zones**, même par ses muscles secondaires. Le pilates entre ici tant qu'il n'a pas de muscle au catalogue (8 séries en base au 09/10) : il en
  sortira tout seul le jour où il en aura un.
- **Pas de plafond de volume** en V1.
- **Niveau d'un muscle** = ⌊√(points ÷ 3)⌋, plafonné à **50** (7 500 points). **0** sous 3 points (« pas encore »).
  Le niveau n coûte 3 n² points ; `prochain` = points qu'il manque pour le niveau suivant (`null` à 50).

## 4. L'XP et le niveau global

- **XP** = **20** par série médaillée (lignes du journal, **une par série** quel que soit le nombre de types battus :
  on compte les `set_id` distincts ; depuis le 16/10/2026, D1, jamais une ligne `un_rm_estime` — la force estimée
  n'est plus un record, `recordsDuJournal` l'ignore) + **165** par semaine active + les **points de succès** (§5).
- **Réserve** = Σ min(points du muscle, 7 500) sur les neuf entrées + **0,5 × XP**.
- **Niveau** = ⌊√(réserve ÷ 8,75)⌋, plafonné à **100** (le plafond est 87 500 = 9 × 7 500 + 0,5 × 40 000).
- **Après 100** : **Ω** = ⌊(réserve − 87 500) ÷ 8 750⌋ (Ω0 = juste 100 ; un Ω de plus tous les 8 750 points), sur le
  profil seulement.
- `prochain` = réserve qu'il manque pour le niveau suivant (ou l'Ω suivant après 100).
- Le sens, à dire seulement quand le plafond joue : « 100 = l'investissement d'un pratiquant très assidu sur plusieurs
  années. Tous les muscles à 50, c'est le titre Complet. »

## 5. Les succès

Rareté → points : **commun** 10 · **rare** 25 · **exceptionnel** 50 · **majeur** 100. Chaque succès a un identifiant stable.

| Catégorie | Identifiant | Paliers (rareté) | Ce qui compte |
|---|---|---|---|
| Séances | `seances-N` | 10 c · 50 c · 100 r · 250 r · 500 e · 1 000 m | séances terminées |
| Semaines actives | `serie-N` | 4 c · 12 c · 26 r · 52 e · 104 m | **semaines actives** (§2) |
| Records | `records-N` | 10 c · 50 c · 100 r · 250 r · 500 e · 1 000 e · 2 500 m | séries médaillées (§4) |

> **Delta du 11/12/2026 (médailles), points réécrits le 23/12/2026.** Paliers `records` recalibrés ×0,4 : **4 c · 20 c · 40 r · 100 r · 200 e · 400 e · 1 000 m** (la règle par ligne du tableau
> fait moins de médailles ; les anciens seuils étaient plus hauts, donc un palier obtenu reste acquis). XP d'une série médaillée : **30** à partir de
> `DATE_BASCULE_DU_JEU` (2026-12-11, ex-`DATE_BASCULE_RECORDS` ; depuis le 12/12 elle ne sert plus qu'aux points : la règle des médailles se lit sur tout l'historique) ; avant, **20** (l'acquis ne baisse pas). Une médaille n'a plus de niveau ([delta](deltas/2026-12-23-une-seule-medaille.md)) ; `jeu_ref.py` ne rejoue que l'XP d'avant la bascule (20 par série médaillée).
| Randonnée | `rando-N` | 50 c · 100 r · 250 e · 500 m (km) | Σ `distance_m` des séries de travail de `randonnee` ÷ 1 000 |
| Grande sortie | `rando-sortie-20` | rare | une série de travail de `randonnee` de plus de 20 000 m |
| Caps de distance (153, 23/10/2026) | `course-5` c · `course-10` r · `course-semi` e (21 097 m) · `course-marathon` m (42 195 m) · `nage-1` c · `nage-2` r · `velo-50` c · `velo-100` r | une série de travail d'**au moins** cette distance : course (course à pied **et** tapis), natation, vélo (dehors). Libellés « Premier 10 km de course », « Premier 2 km de nage », « Première sortie de 100 km à vélo ». Le jeu reçoit la plus grande distance par sport de `faits.js` (`faitsDuJeu().distances`, sports de `SPORTS`) ; il ne lit pas les séries |
| Découverte | `decouverte-N` | 10 c · 25 c · 50 r · 100 e | exercices faits (`compterExercices().faits`) |
| Muscle | `muscle-<clé>-N` | 10 c · 20 c · 30 r · 40 e · 50 m | niveau du muscle (7 × 5 = 35) |
| Tous les muscles | `tous-N` | 10 c · 20 r · 30 e · 40 e · 50 m | le plus petit des sept niveaux |
| Cap rond | `cap-<slug>-K` | commun, chacun | pour chaque entrée de `maximums`, dans son ordre : charge ≥ K, K = 40, 60, 80… |

**Les barres** des caps ronds sont celles que `faitsDuJeu` demande à `ceQueJeSais`, une seule liste, dans `faits.js`
(`BARRES_DU_JEU`) : `developpe_couche_barre`, `squat_barre`, `souleve_de_terre_barre`, `developpe_militaire_barre`. Le
module du jeu ne la recopie pas : il traite les maximums qu'il reçoit.

**L'ordre de `succes.ids`** : les catégories séances, série, records, randonnée, découverte (chacune en paliers
croissants), puis `rando-sortie-20`, puis les caps de distance (153 : dans l'ordre du tableau), puis les muscles (dans l'ordre de §3, paliers croissants), puis `tous-N`, puis les
caps ronds.

**Les succès insolites et les secrets** (24/12/2026) : [delta](deltas/2026-12-24-succes-insolites.md). **Plus tard (hors V1)** : force au poids de corps (seuils par sexe à fixer), objectifs (Parcours et
Étapes). « Le sans-faute » est retiré (il lisait les paris du coach).

## 6. Titres et cadres

- **Titres** : tous les muscles ≥ 10 **Équilibré** (`equilibre`) · ≥ 20 **Polyvalent** (`polyvalent`) · ≥ 30 **Athlète**
  (`athlete`) · ≥ 40 **Accompli** (`accompli`) · ≥ 50 **Complet** (`complet`) ; **Collectionneur** (`collectionneur`) à
  50 succès. Un titre n'a pas de points (les points sont ceux du succès `tous-N`).
- **Titre affiché** : celui que la personne a choisi (`Insolites.titrePorte`, 24/12/2026, [delta](deltas/2026-12-24-succes-insolites.md)) ; sinon le plus haut des titres de muscles ; à défaut Collectionneur ; sinon aucun.
- **Cadres** : `vitrine` (10 succès) · `niveau` (un succès rare ou plus) · `or` (un succès exceptionnel ou plus) ·
  `grave` (le titre Athlète). **Cadre affiché** : le plus haut, dans l'ordre vitrine < niveau < or < gravé.
- Un titre de niveau ou un cadre se recalcule comme le reste : aucun n'est stocké. Un titre à porter, une fois gagné, reste.

## 7. Le plus proche

Pour l'accueil du jeu, `prochains` liste, pour chaque muscle sous 50, son niveau suivant, et pour chaque catégorie de §5
(séances, série, records, randonnée, découverte), son palier suivant : `{ type, cle, cible, reste, fait }` où `fait` est la
part déjà faite **du palier en cours** (de 0 à 1 : pour un muscle, entre le coût du niveau atteint et celui du suivant ;
pour une catégorie, entre le palier précédent — 0 au premier — et le suivant). `plusProche` = l'entrée dont `fait` est le
plus grand ; à égalité, l'ordre de la liste (les muscles d'abord, dans l'ordre de §3, puis les catégories dans l'ordre
ci-dessus). `reste` est toujours en
unités de la catégorie (points, séances, semaines, séries médaillées, km, exercices).

## 8. Ce que le module reçoit et rend

`THJeu.etatDuJeu(entree)` — `entree` est assemblée par `faitsDuJeu(c, aujourdhui)`, sur l'instance des faits
(`THFaits.creer()`) :

| Champ | Contenu |
|---|---|
| `aujourdhui` | une `Date` (le jour de l'ouverture, jamais l'horloge dans le module) |
| `seances` | `[{ id, debut }]`, les séances terminées |
| `series` | `[{ session_id, exercise_slug, type_serie, duree_s, distance_m }]`, **seulement celles des séances de `seances`** (le cache peut porter des séries d'une séance en cours) |
| `catalogue` | `{ slug: { charge, mesure, muscles_primaires, muscles_secondaires, muscles_stabilisateurs } }` (la troisième liste absente vaut vide) |
| `journal` | les lignes de `recordsDuJournal(c)` (seul `set_id` est lu) |
| `maximums` | `ceQueJeSais(c, aujourdhui, BARRES_DU_JEU).maximums` |
| `exercicesFaits` | `compterExercices(c).faits` |

**La séance en cours** (64B, la feuille « Terminer ») : `faitsDuJeu(c, aujourdhui, enCours)`, `enCours = { seance, ligne,
lignes }` (la séance en cours, sa ligne de séance terminée et ses séries **au format des lignes écrites**, par les
convertisseurs qui les écrivent — aucun nouveau). L'entrée est alors celle qu'on aurait si la séance était terminée,
**champ par champ** : `seances` + `{ id, debut }` de la séance ; `series` = celles de `c.series` **hors** cette séance (le
cache peut en porter) + `lignes` ; `journal` = `recordsDuJournal(c)` + `journalDuJour(c, seance)` (les records que la
feuille affiche) ; `maximums` et `exercicesFaits` calculés sur un corpus qui **inclut** la séance (sinon un cap rond ou
une découverte gagnés pendant la séance n'apparaîtraient qu'après « Terminer »). Rien n'est écrit. Sans `enCours`, rien
ne change.

Sortie : `{ semaines, muscles, xp, niveau, succes, titres, titre, cadres, cadre, prochains, plusProche }` (forme exacte
dans le fichier de cas).

## 9. Les écrans (64B, maquette `maquette-jeu-v6.html`)

### 9.1 L'interrupteur

- `profiles.jeu_actif` ; **absent** (cache ancien, profil pas encore lu) = **actif**. Il s'écrit comme les autres champs
  du profil (`champsEcrits`, la file d'envoi) et l'écran suit **tout de suite**, sans attendre le réseau.
- **Éteint** : pas d'onglet Jeu, pas de bloc « Le jeu » à la fin de séance, pas d'hexagone ni de titre ni de vitrine au
  Profil ; une route `/jeu…` s'ouvre comme une route inconnue. Seul reste l'interrupteur. Rien n'est effacé.

### 9.2 L'onglet Jeu

- Un **cinquième onglet**, entre Progression et Profil, icône hexagone, nom « Jeu », route `/jeu`. Six sous-vues,
  `/jeu/muscles`, `/jeu/succes`, `/jeu/insolites`, `/jeu/compteur`, `/jeu/titres`, `/jeu/deblocages` : l'onglet Jeu reste allumé, le retour d'Android remonte d'un écran.
- **L'accueil**, trois blocs puis cinq portes :
  1. **le niveau** : l'hexagone (couleur du niveau global : gris < 25, bleu 25–49, violet 50–74, or ≥ 75), « Niveau N »,
     le titre affiché s'il y en a un, une jauge (part faite du niveau en cours), « niveau N+1 dans R points » (R arrondi
     à l'entier supérieur). À 100 : « Niveau 100 », jauge pleine, sans « prochain » (l'Ω ne se montre qu'au Profil,
     §4). À 0 : hexagone « 0 », « niveau 1 dans R points » ;
  2. **le fil** : « N semaines actives » (« 1 semaine active »), rien d'autre : ni gel, ni « d'affilée », ni « meilleure
     série » ; aucune semaine active : le bloc n'apparaît pas ;
  3. **le plus proche** : les **trois** entrées de `prochains` dont `fait` est le plus grand (à égalité, l'ordre de la
     liste ; la première est `plusProche`). Muscle : « Tronc, niveau 23 · dans 7 points » (Cardio : « min ») ;
     catégorie : « Séances : 1 000 · dans 387 séances », « Série : 26 semaines · dans 3 semaines », « Records : 2 500 ·
     dans 412 records », « Randonnée : 250 km · dans 93 km », « Découverte : 25 exercices · dans 4 exercices ». Les
     restes s'arrondissent à l'entier supérieur ;
  4. cinq lignes qui ouvrent **Muscles** (« 7 »), **Succès** (« N · P points »), **Insolites**, **Titres** ([delta](deltas/2026-12-24-succes-insolites.md) §6), **Déblocages** (« cadres »).
- **Muscles** : les sept dans l'ordre du jeu (§3, jamais trié) ; hexagone du niveau (gris < 10, bleu 10–29, violet
  30–49, or 50), jauge, « niveau n+1 dans R points » (« min » pour Cardio ; à 50 : « niveau maximal ») ; une phrase :
  « Une série de travail donne 1 point au muscle qu'elle travaille, ½ à celui qui aide, ¼ à celui qui stabilise. Cardio : 1 point par minute. » *(Précisé le 21/10/2026, audit 130 #11 : seulement les exercices de nature `cardio` du catalogue ; une minute d'étirement, de gainage ou de L-sit n'est pas du cardio.)*
- **Libellés** : un succès se nomme par sa catégorie et son palier (« 1 000 séances », « 104 semaines », « Épaules
  niveau 40 », « Tous les muscles à 30 », « Grande sortie : 20 km ») ; un cap rond par le nom court de l'exercice, comme
  la médaille (« Cap rond : développé couché 140 kg »). **Singulier** quand le nombre vaut 1 (« dans 1 point »,
  « 1 semaine active », « +1 point »).
- **Succès** : par catégorie de §5, « obtenus / total · prochain : palier » (les caps ronds : le nombre seul ; une
  catégorie complète : sans « prochain ») ; la légende des quatre raretés et leurs points.
- **Titres** (depuis le 24/12/2026, écran à lui) : ce que les amis lisent, le choix, puis « Par niveau », les titres de §6 obtenus
  (« ✓ ») ou non, avec, pour le premier titre de muscles non obtenu, le muscle le plus bas (« Tronc à 22 »).
- **Déblocages** : les quatre cadres, obtenus ou non, avec leur condition, et lequel est affiché. Plus de gels.

### 9.3 Le Profil

Trois ajouts, rien d'autre ne bouge : l'**hexagone du niveau** à la place de l'initiale, entouré du **cadre affiché**
(vitrine : liseré acier ; niveau : liseré acier épais ; or : liseré or ; gravé : double liseré or) ; le **titre porté** avec
le niveau sous le nom (« Polyvalent · niveau 87 » ; après 100 : « niveau 100 · Ωk ») ; la **vitrine** ; et, en bas, le bloc **Le jeu** avec
l'interrupteur « Activer le jeu » et sa phrase.

**La vitrine est automatique** (V1) : les trois succès les plus rares ; à rareté égale, celui qui vient le plus tard
dans `succes.ids`. Moins de trois : ce qu'il y a ; aucun : pas de vitrine. Chaque case : l'hexagone à la couleur de sa
rareté, le libellé, un bord neutre (le cadre est celui de l'hexagone du nom, pas des cases). Phrase : « Tes trois succès
les plus rares. »

### 9.4 La fin de séance

Dans le récap de fin de séance (ECRAN-SAISIE §7 septies.4 bis ; dans la feuille « Terminer » jusqu'au 11/10/2026), après les records et les paris du coach : un bloc **Le jeu**, ce que la séance ajoute — `etatDuJeu` sans elle,
puis avec elle (§8, `enCours`), comparés par `apport(avant, apres)` :
- « XP · +N » si N > 0 ;
- le niveau global, s'il monte (« Niveau 88 · +1 » ; l'Ω ne se montre pas ici) ;
- chaque muscle dont le niveau monte, dans l'ordre du jeu (« Épaules, niveau 43 · +1 ») ;
- chaque succès gagné, dans l'ordre de `succes.ids`, avec sa rareté (« Succès : Épaules niveau 40 · exceptionnel ») ;
- si aucune de ces lignes n'a lieu d'être : « Muscles · +N points » (somme des points gagnés, arrondie à l'entier
  supérieur).

Un succès insolite a son propre bloc, visible avant « Détail » (24/12/2026, [delta](deltas/2026-12-24-succes-insolites.md) §6).

Sans aucune ligne (rien gagné), ou si le calcul échoue : **pas de bloc du tout** — jamais un bloc vide, et jamais une
erreur qui empêche « Terminer » ou « Abandonner ». Le bloc se recalcule quand les séries validées de la séance changent,
pas à la frappe d'un titre ou d'une note.

### 9.5 Ce que le module ajoute

Trois fonctions pures de `jeu.js`, tirées des **mêmes tables** que `etatDuJeu` (aucune recopiée) :
- `descriptionDuSucces(id)` → `{ categorie, cle, palier, rarete, points }` (`cle` : la clé du muscle ou le slug du cap) ;
- `vitrine(etat)` → les identifiants de §9.3, au plus trois ;
- `apport(avant, apres)` → `{ xp, niveau: { de, a } | null, muscles: [{ cle, de, a }], succes: [id], points }`.

### 9.6 La forme

La forge (anthracite, acier, or des records, Barlow). **Aucun ambre dans les écrans du jeu** : l'ambre est la voix du
coach. Seule exception, la barre d'onglets : l'onglet Jeu s'allume comme les autres. Couleurs des raretés : les
variables de la forge `--rarete-1` à `--rarete-3` (commun gris, rare bleu, exceptionnel violet) ; **majeur = l'or des
records** (`--medaille`), jamais une teinte proche de l'ambre. Pas de rouge, pas de « dernier », pas de phrase sur
l'assiduité, pas de « bravo ».

## Delta du 23/12/2026 — le jeu se présente au premier récap (T03 Q54 A) : RETIRÉ le 26/12/2026

**Retiré** (décision d'Aurélien, deltas/2026-12-26-recap-souvenir.md) : le jeu reste allumé par défaut, l'interrupteur est dans le Profil, le récap ne demande plus rien. Texte d'origine :

Le jeu reste allumé par défaut. Au récap de la toute première séance du compte (`faits.recapDeLaSeance(...).premiere`), une ligne : « Le jeu est allumé : tes séances te font monter de niveau. Il se change dans le Profil. », avec « Garder » (la ligne se ferme, rien ne s'écrit) et « L’éteindre » (`profiles.jeu_actif = false`, le même interrupteur que le Profil ; la partie jeu du récap disparaît aussitôt). Jamais au détail d'une séance, jamais ensuite, jamais en mode sobre.
