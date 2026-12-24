# Les succès insolites, les heures et les titres à porter

Complète : JEU-V1.md §1 · JEU-V1.md §5 · JEU-V1.md §6 · JEU-V1.md §9

**Décision** (Aurélien, 24/12/2026) : ramener des succès drôles, quelques secrets et des titres, dans l'esprit de Dofus (maquette « Succès insolites » validée à 1 h 02,
codée le jour même). Tous les textes affichés sont ceux qu'il a validés : `v2/js/insolites-textes.js`. Les onze règles fixes : `.claude/rules/insolites.md`.

## 1. Ce que la personne voit

```
« Terminer »
    │   la séance est écrite, puis rejoint l'historique du téléphone
    ▼
la séance lue (faits) ──► 42 règles + 11 marches d'heures ──► ce qu'elle gagne
                                                                   │
              ┌────────────────────────────┬───────────────────────┤
              ▼                            ▼                       ▼
   la collection du téléphone     la file d'envoi, la base     le récap montre UNE blague ;
                                                               les autres attendent, face cachée
```

25 succès visibles (condition écrite, blague une fois gagnés), 10 à deviner (une devinette, puis un deuxième indice), 7 surprises du calendrier (jamais annoncées), 11 marches
d'heures cumulées, 15 titres à porter, un seul à la fois. **Zéro point** : `Jeu.etatDuJeu` n'en sait rien.

## 2. Quand un succès se gagne

| Fait | Source unique | À savoir |
|---|---|---|
| une série faite | `Modele.compteAuVolume` | ni échauffement, ni dégressive, ni série à 0 rep |
| les mots du nom | `exercises.nom`, replié par `Routines.replier`, coupé aux espaces | on compare des mots entiers : « press » n'est pas « presse ». Le nom du catalogue, jamais le surnom que la personne donne |
| le matériel | `exercises.equipement` | anneaux, sangles, ballon, box, lest, pneu… y sont rangés « aucun » : la liste `OBJETS` de la référence les reconnaît à leur nom |
| la famille de mouvement | `Modele.mouvementDeLaFiche` | le champ lu s'appelle `famille` : une garde réserve `.mouvement` à `modele.js` |
| haut ou bas du corps | `Semaine.zoneDuMuscle(muscle).etage`, muscles principaux | les abdos et le bas du dos ne sont ni l'un ni l'autre ; un exercice inconnu du catalogue compte « haut » |
| une des quatre barres | `Generateur.familleDeBarre` | variantes à la barre comprises |
| les disques de 1,25 kg | `Moteur.decomposerCharge(charge, Profil.barreDe, Profil.disquesPresentsDuProfil)` | barres droites seulement : ni EZ, ni hexagonale, ni chargée d'un seul côté |
| l'heure d'une série | `sets.validee_a`, heure du téléphone | absente (import) : l'heure du début |
| la durée | `Modele.dureeDeSeanceMin` | plus de 5 h : un chrono oublié, durée inconnue |
| la salle | `Salles.identite(sessions.salle, sallesPerso)` | l'app y écrit seule la dernière salle à « Terminer », sauf si la personne l'efface ; deux noms d'une même salle de l'annuaire ne font qu'une |
| « Machine prise » | `sessions.gestes`, geste `machine_prise` | un simple remplacement ne compte pas |
| la fin rattrapée | une option passée par « Terminer à … » | jamais déduite des heures : corriger une séance finie donnerait un faux gain |
| l'anniversaire | `profiles.date_naissance`, jour et mois | un 1er janvier vaut « inconnu » : l'ancien questionnaire ne demandait que l'année |
| le jour, l'heure de la séance | son début, à l'heure du téléphone | |

Seules les séances terminées se lisent (`faits.lectureDesInsolites`). Une séance sans une seule série faite ne gagne rien. Trois sortes de règles (`THInsolites.REGLES`) :

- **dans la séance** : tout se lit sur la séance qui se termine ;
- **en tout** : tout l'historique compte, et la séance du jour doit apporter quelque chose. Cent pompes importées ne donnent rien ; la prochaine pompe, si ;
- **avec l'histoire** (« Double vie ») : la suite des salles déclarées.

Les deux dernières, comme les heures, attendent que le téléphone ait tout lu une fois : l'historique du compte et la table des gains. Jamais un gain à tort, seulement plus tard.

### Les 25 visibles

| Clé | Nom | Gagné quand | Ne compte pas |
|---|---|---|---|
| `passeport` | Passeport | en tout, 3 exercices différents dont le nom contient bulgare, roumain, russe, nordique, turc, cubain, coréen(s), Copenhague, spanish ou german | trois fois le même exercice |
| `menagerie` | Ménagerie | en tout, 3 animaux différents : ours, crabe, cobra, pigeon, grenouille (frog), papillon, araignée, oiseau (bird), chien (dog), chat (cat), vache, crevette, gorille, âne (donkey), insecte (bug), ver (inchworm) | le même animal dans deux noms ; « Bird Dog » en compte deux |
| `revue_de_presse` | Revue de presse | en tout, 3 exercices différents avec le mot « presse » | « press » |
| `tapis_volant` | Tapis volant | en tout, 5 000 m sur un exercice dont le nom contient « tapis » | du tapis sans distance notée |
| `galere` | Galère | un exercice dont le nom commence par « rameur » | un rowing |
| `ascenseur` | Ascenseur en panne | un exercice dont le nom commence par « escaliers » | un step-up |
| `quatre_barres` | Quatre barres | en tout, les quatre familles de barre | les haltères, la machine |
| `legende_urbaine` | Légende urbaine | chaque série de musculation a un muscle principal du bas, et aucun du haut | une seule série du haut suffit à la perdre, et un burpee, un thruster ou un arraché font les deux ; abdos, bas du dos et cardio ne changent rien ; des abdos seuls ne suffisent pas |
| `mains_poches` | Les mains dans les poches | toutes les séries sans matériel, sans charge et sans élastique, avec 3 exercices de musculation différents | anneaux, sangles, ballon, roue, rouleau, corde, box, lest, gilet, harnais, parallettes, pneu, traîneau, bâton, serviette, barre souple, pince, haies ; dix minutes de tapis. Une course dehors ne gêne pas |
| `chaise` | Chaise non fournie | un exercice dont le nom commence par « chaise » | la chaise romaine |
| `corde_a_ton_arc` | Plus d'une corde à ton arc | en tout, 2 exercices différents avec « corde » ou « cordes » | |
| `ding_dong` | Ding dong | un exercice à la kettlebell | |
| `un_seul_voyage` | Un seul voyage | un exercice dont le nom contient « fermier » | |
| `decollage` | Décollage | une rep d'un exercice dont le nom commence par « traction(s) » | négatives, scapulaires, isométriques, série à 0 |
| `longue_minute` | La plus longue minute | 60 s dans la séance, additionnées, sur des exercices dont le nom contient « gainage » | un gainage compté en reps |
| `indecision` | Indécision | un exercice avec « burpee » | |
| `haltere_ego` | Haltère ego | au récap du groupe : la personne et au moins un autre membre ont fait une série (§6) | un groupe où l'autre n'a rien validé |
| `ca_roule` | Ça roule, ma poulie | 3 exercices différents à la poulie dans la séance | |
| `vite_fait` | Vite fait, bien fait | 3 exercices de musculation différents, séance de 10 à 30 minutes (bornes comprises, à la minute) | durée inconnue |
| `table_de_cinq` | Table de cinq | 5 séries de 5 reps, même exercice, même charge (sans charge = 0), à la suite ou non | |
| `ciel_ouvert` | À ciel ouvert | marche, course, vélo ou sprint, dehors (`exercises.hors_salle`) | le tapis, les autres sports |
| `double_vie` | Double vie | la salle d'aujourd'hui n'est pas la dernière déclarée, et elle a déjà été déclarée avant | une salle neuve ; une séance sans salle |
| `cent_pompes` | Cent pompes | en tout, 100 reps d'exercices dont le nom commence par « pompes » | les pompes scapulaires |
| `squat_legal` | Squat légal | en tout, 100 séries d'exercices avec « squat(s) » | ceux qui visent les mollets |
| `boomerang` | Boomerang | un exercice à l'élastique : son matériel, son nom, ou l'élastique noté sur la série | |

« Double vie » et « Salle d'attente » se rangent à part chez qui ne s'entraîne pas en salle.

### Les 10 à deviner

| Clé | Nom | Gagné quand | Ne compte pas |
|---|---|---|---|
| `bof` | Bof | un shrug (famille `shrug`) | |
| `bricolage` | Bricolage | un curl marteau (famille `curl_marteau`) | |
| `heures_sup` | Heures sup | la personne accepte « Terminer à » l'heure de sa dernière série | une autre heure choisie à la main ; « Garder » la durée ; une correction |
| `bonjour_bonsoir` | Bonjour, bonsoir | un good morning validé entre 18 h et 4 h | à 17 h 59 |
| `comme_un_lundi` | Comme un lundi | un lundi, un exercice dont les pectoraux sont un muscle principal | |
| `salle_attente` | Salle d'attente | un exercice repoussé ou remplacé par « Machine prise » | un remplacement ordinaire |
| `trois_sept` | Trois sept | trois séries de 7 reps d'affilée sur le même exercice, quelle que soit la charge ; l'échauffement ne coupe pas la suite | à cheval sur deux exercices |
| `introuvables` | Introuvables | une charge à la barre droite qui demande un disque de 1,25 kg de chaque côté, avec la barre et les disques de « Ma salle » | la personne a dit ne pas en avoir |
| `leve_tot` | Lève-tôt | séance commencée de 4 h 00 à 6 h 59 | une activité (marche, course) |
| `couche_tard` | Couche-tard | séance commencée de 22 h 00 à 3 h 59 | une activité |

### Les 7 surprises

| Clé | Nom | Gagné quand |
|---|---|---|
| `fete_du_travail` | Fête du Travail | musculation un 1er mai |
| `faire_le_pont` | Faire le pont | un pont fessier en mai |
| `chat_noir` | Chat noir | musculation un vendredi 13 |
| `bonne_resolution` | Bonne résolution | une séance ou une activité un 1er janvier |
| `souffler` | Souffler n'est pas jouer | musculation le jour de l'anniversaire ; né un 29 février : le 28, les années sans 29 |
| `hors_saison` | Hors saison | un pull-over en juillet ou en août |
| `double_file` | Double file | une séance ou une activité un 24 ou un 25 décembre |

Une surprise n'est jamais rangée selon le matériel et n'entre dans aucun « n sur N ». Elle compte pour les trois titres de la collection.

**La blague du récap** : la première de `ORDRE` parmi ce que la séance gagne. Les surprises, puis une marche d'heures, puis du plus rare au plus courant. Les seuils et cet
ordre sont des conventions, pas des mesures ; ils se règlent sans toucher à la base.

## 3. Au compteur : les heures

- **Le total** : les durées des séances de musculation, par `faits.heuresParSeance`, que lisent aussi les bilans (`tempsALaSalle`). Plus de 5 h : un chrono oublié, zéro.
- **Arrondi vers le bas**, total et marches : 1, 5, 12, 24, 35, 100, 168, 365, 730, 1 000, 1 607 heures (`compteur_1` à `compteur_1607`).
- **À chaque « Terminer »**, toute marche atteinte sans ligne s'écrit, au jour de la séance qui l'a franchie. Face cachée seulement si c'est la séance qui se termine ; sinon
  posée déjà lue, sans annonce (jour de la sortie, import).
- **À l'écran** : l'union des lignes écrites et des marches calculées. Le jour vient des séances, comme le total ; la ligne écrite ne le dit que si les séances ne le disent plus.
- **La prochaine marche ne se montre jamais.** « Douze heures d'affilée » n'a ni clé ni règle : une carte qui ne se gagne pas.

## 4. Les titres à porter

| Clé | Titre | Gagné quand |
|---|---|---|
| `titre_lourde`, `_force`, `_serie`, `_reps`, `_corps`, `_distance` | Mode bourrin, Force tranquille, Fan de séries, Gratte-rep, Apesanteur, Croque-bornes | 10 médailles de ce type, toute la vie |
| `titre_temps`, `_allure`, `_marche`, `_etages`, `_aide` | Batterie pleine, Courant d'air, Acrobate, Grimpe-étages, Sans filet | 5 médailles de ce type |
| `titre_couteau` | Couteau suisse | 3 médailles dans 5 types |
| `titre_insolites_5`, `_10`, `_15` | Drôle d'oiseau, Phénomène, Hors catégorie | 5, 10, 15 insolites gagnés : surprises comprises, heures et titres non |

- **Le compte** vient de `faits.repartitionDesMedailles`, les onze premiers noms de `Modele.DITS_DES_TYPES` : jamais un second calcul, jamais une seconde table.
- **Quand** : à l'ouverture du jeu ou des titres, après l'affichage, un mois à la fois (toute la vie d'un coup figerait un téléphone). Jamais à « Terminer ».
- **Seulement avec tout l'historique**, vérifié auprès de la base (`niveauSeancesCompletes`). Une médaille se compare au passé : un passé qui manque en donne trop, et un titre
  écrit ne se reprend pas. Essayé : 43 séances lues en entier, aucun titre ; les 3 dernières seules, trois titres.
- **Le jour de la sortie** (`JOUR_DE_SORTIE`) : un seuil déjà atteint avec les médailles d'avant ce jour est posé déjà lu ; sinon il est « nouveau » jusqu'à l'écran Titres.
- **Le titre porté** : `Insolites.titrePorte(profil, titreDuNiveau)`, la seule fonction qui choisit. `profiles.titre_actif` si c'est la clé d'un titre connu, sinon celui du niveau,
  sinon rien. Il ne vérifie pas que le titre est gagné : sur un téléphone neuf, le nom clignoterait. Le cadre « gravé » continue de lire le titre Athlète calculé.

## 5. Quand on calcule, quand on écrit

| Moment | Insolites | Heures | Titres |
|---|---|---|---|
| « Terminer » (tous les chemins passent par `terminerSeance`) | oui | oui | non |
| une activité notée (même chemin, sans récap) | oui, face cachée | non : pas de musculation | non |
| « Enregistrer » : une correction, ou la séance d'une app tuée pendant « Terminer » | non | non | non |
| supprimer, importer, synchroniser, une séance oubliée que l'app referme elle-même (`refermerSeance`) | non | non | non |
| le récap du groupe s'affiche | Haltère ego seulement | non | non |
| l'accueil du jeu ou l'écran Titres s'ouvre | non | non | oui |

Dans `terminerSeance`, tout tient dans un `try` : « Terminer » n'échoue jamais à cause d'une blague. **Une fenêtre qui lit seulement** (l'app est aussi ouverte ailleurs) ne gagne
et n'écrit rien d'ici, pas même « lu ».

**La table `insolites`** (`v2_194`, `v2-atelier/migrations-proposees/v2_194_insolites.sql`) : `user_id`, `cle`, `gagne_le`, `lu`. Une ligne par clé et par personne, 68 au plus.
`gagne_le` est le jour où la séance a commencé, à l'heure du téléphone ; pour un titre, le jour où l'app l'a vu. Chacun lit et ajoute ses lignes et ne change que `lu` ; personne
n'efface ni ne change une date. Elle part avec le compte et sort dans « Exporter mes données ». `cle` n'a pas de liste fermée : un refus ferait perdre un gain déjà annoncé.

**L'écriture** passe par la file (`Attente.INSOLITES`, `Donnees.enregistrerInsolites` : ajouter sans écraser, puis « lu » ; rejouable sans effet). **La lecture** garde l'union des
deux côtés (`Insolites.fondre`) : la date de la base gagne, une carte lue d'un côté est lue, ce que la base n'a pas repart dans la file. `insolitesLus` passe à vrai à la première
lecture réussie : une liste vide ne prouve pas qu'on n'a rien gagné.

| Deux téléphones | Ce qui se passe |
|---|---|
| le même succès gagné hors ligne sur les deux | la première ligne arrivée reste ; l'autre téléphone prend sa date |
| une carte retournée ici, pas encore envoyée | elle reste lue ici ; l'envoi suit |
| un téléphone qui n'a jamais lu la table (neuf, ou tout juste mis à jour et hors ligne) | titres, heures et cumuls attendent ; au pire une blague de la séance se relit, et la base garde la première date |
| un second téléphone à jour, laissé ouvert depuis avant le choix du titre | il republie l'ancien titre s'il passe un niveau ; le bon revient à la publication suivante d'un téléphone qui a relu le profil |
| une version ancienne de l'app sur l'un des deux | elle ignore la table ; elle republie le titre automatique à chaque fin de séance et à chaque ouverture du jeu, jusqu'à sa mise à jour |

**Revenir en arrière** : une nouvelle version retire le calcul et les écrans, et garde la branche de la file pour jeter les envois `insolites` restés dans un téléphone.
Remettre l'ancienne version telle quelle afficherait « 1 envoi refusé » pour toujours. La table reste.

## 6. Les écrans

La forge du jeu : anthracite, acier, or ; ni ambre, ni rouge, ni emoji. Tout suit `jeuVisible()`.

- **Le toast** : « Séance enregistrée. Une carte t'attend. » quand la séance, bien gardée, a gagné quelque chose.
- **Le récap** : un bloc à lui, visible, juste avant « Détail » (replié là-dessous, on ne le verrait pas) : l'hexagone, « Insolite » ou « Au compteur », le nom, la blague ; puis
  « Et 3 autres à retourner », qui ouvre la collection. Montrée, la blague est lue. Seulement au récap d'après « Terminer » : ni au détail d'une séance passée, ni dans « Partager ».
- **« Haltère ego »** : au bas du récap du groupe, le seul endroit où l'on sait ce qu'ont fait les autres.
- **L'accueil du jeu** : Muscles · Succès · **Insolites** (« 14 sur 35 », ou « 2 à retourner ») · **Titres** (le titre porté, ou « 1 nouveau ») · Déblocages.
- **La collection** (`/jeu/insolites`) : à retourner, au compteur, à faire un jour, à deviner, surprises déjà retournées, puis les autres, repliés (« Ils demandent un autre matériel que
  le tien »). Un secret pas encore trouvé ne s'écrit jamais dans la page. Retourner une carte garde sa place et le focus.
- **Au compteur** (`/jeu/compteur`) et **Titres** (`/jeu/titres`) : §3 et §4. Un type sans aucune médaille ne se montre pas ; Couteau suisse seulement une fois gagné.

| État | Ce qu'elle dit |
|---|---|
| visible, pas gagné | la condition, puis « Déjà fait le 21/01/2026. La prochaine fois compte. » ou « La blague se lit quand on le gagne. » |
| visible, gagné | la blague, la condition, « Gagné le … » |
| face cachée | « C'est gagné. Retourne la carte, en haut de ta collection. » |
| secret, pas gagné | « Un secret », la devinette, « Un autre indice » ; ensuite « Deuxième indice : … » et, si c'est vrai, « Tu l'as déjà fait un jour. La prochaine fois compte. » |
| secret, gagné | la blague, la condition, « Trouvé le … » |

## 7. Les cas limites

| Cas | Ce qui se passe |
|---|---|
| hors ligne | tout marche ; la file part au retour du réseau |
| jeu éteint, puis rallumé | les insolites ne se rattrapent pas (sauf « Haltère ego », en relisant le récap du groupe) ; les heures se posent sans annonce au « Terminer » suivant ; un titre atteint entre-temps est « nouveau » |
| « Faits seulement » | on gagne, face cachée ; on retrouve ses cartes en le quittant |
| séance corrigée ou supprimée | rien n'est donné ni repris ; le total d'heures, lui, se recalcule |
| import de trois ans | rien sur le moment ; les cumuls tombent au geste suivant ; heures déjà lues ; titres déjà lus pour les médailles d'avant la sortie |
| chrono oublié de plus de 5 h | la séance compte, sans durée ni heure au compteur |
| séance à cheval sur minuit | le jour et l'heure du début ; seul « Bonjour, bonsoir » lit l'heure de la série |
| voyage | l'heure du téléphone à la fin de la séance ; une ligne écrite ne bouge plus |
| app tuée pendant « Terminer » | la séance se retrouve (« Modifier », puis « Enregistrer »), ses gains non : la fiche dit « Déjà fait le … », et la prochaine fois compte. Les heures se posent au « Terminer » suivant |
| séance terminée sur un autre appareil, puis « La continuer ici » et « Terminer » | jugée une seconde fois : ce que la table a déjà rendu ne se regagne pas, sinon la première ligne arrivée reste. Aux heures, une séance compte une fois, par son identifiant |
| matériel changé | N change, les gagnés restent |
| exercice créé par la personne | il n'en existe aucun et l'app n'en crée pas : rien de prévu. Le jour où elle en créera, leur nom ne devra pas compter (la personne l'a tapé), et `proprietaire` devra rejoindre les colonnes lues du catalogue |
| exercice renommé au catalogue | une règle par mots peut perdre ses exercices : à chaque lot du catalogue, rejouer `essai.js` avec un `catalogue.json` frais (les comptes par matériel le disent) |
| téléphone neuf dont la première lecture a raté | on s'entraîne et on gagne « dans la séance » ; cumuls, heures et titres attendent d'avoir tout lu |
| toutes les marches passées | plus de « ? » |
| base sans la table | impossible si l'ordre est tenu : la table d'abord |

## 8. Les preuves

`tests/unit/v2-insolites.test.js` : 147 cas de règles, 11 séances entières par but et par matériel, sur les vrais modules et une copie du catalogue (`fixtures/`). À rejouer avec une
copie fraîche à chaque lot du catalogue. `tests/unit/v2-insolites-ecrans.test.js` : la fin de séance, le récap, le groupe, la collection, les heures, les titres, avec les fonctions de
l'app. Au navigateur : `node tests/banc/seance-rapide.js --sections insolites,jeu`.
