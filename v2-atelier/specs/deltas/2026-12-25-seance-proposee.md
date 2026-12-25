# « Le coach te propose une séance » (25/12/2026)

Complète : ECRAN-SAISIE-V1.md

Maquette validée par Aurélien le 24/12/2026 (« Oui, code-le »). Suite de `2026-12-24-seance-libre.md`. Aucune IA, aucune colonne, aucun chiffre de charge nouveau.

## Le principe

Une séance proposée est UNE séance d'une vraie semaine du créateur de programme, construite avec le temps et le matériel d'aujourd'hui. Le profil et le programme ne changent
jamais. Module pur : `v2/js/seance-proposee.js` (`THSeanceProposee`) ; `app.js` construit et câble.

| Zone | Semaine dont elle sort |
|---|---|
| Tout le corps | 3 séances |
| Haut, Bas | 4 séances |
| Pousser, Tirer | 6 séances (à 3, le jour « pousser » porte un rowing et un curl pour équilibrer la semaine) |

Les séances d'une zone se reconnaissent à leurs EXERCICES, jamais à leur nom. Les zones de chaque but sont dans sa fiche (`Modele.specialiteDe(…).seanceSeule`) :

| But | Sans programme en cours | Avec |
|---|---|---|
| Muscle, sans but | Haut, Bas, Pousser, Tirer, Tout | Haut, Bas, Pousser, Tirer |
| Force | Tout (avec ses barres), Haut et Bas sans | Haut et Bas sans les barres |
| Force et muscle | Tout, Haut, Bas | Haut et Bas sans les barres |
| Forme | corps entier, sans question | idem |
| Calisthénie | Tout, Haut, Jambes ; débutant et 65 ans et plus : corps entier | idem |

« Sans les barres » : la semaine de Muscle, moins squat, couché, soulevé et roumain à la barre (`Modele.estUneBarreDuProgramme`), construite 15 min plus longue puis raccourcie par
« J'ai peu de temps ». L'écran dit pourquoi et mène à « Tu choisis tes exercices ».

« Programme en cours » : une routine en service faite dans les 28 derniers jours, ou un bloc ouvert. Le temps est alors proposé à 30 min (une séance en plus reste courte :
coachs), sinon au temps déclaré.

## Ce qui se propose

1. Trois exercices au moins. Une zone qui n'en a pas trois même à 60 min manque de matériel : elle ne se propose pas (« Pousser » au poids du corps). Une zone qui les a à 60 min
   mais pas dans le temps demandé garde sa séance de deux : couché et rowing en 30 min valent mieux que rien, et la zone choisie ne disparaît pas quand on change le temps.
2. Le temps demandé passe avant le reste : la version qui tient (à 5 min près) d'abord, et une zone dont rien ne tient ne se conseille que si aucune ne tient. Le créateur garde
   ses mouvements principaux : en Force, le corps entier ne tient pas en 30 min. La liste le dit et chaque exercice peut se retirer.
3. La durée affichée est la vraie, chauffes comprises. Plus courte que demandé : dite, jamais remplie.

## Le conseil

Après le temps : la plus petite PART de séries sur des muscles travaillés ces 2 derniers jours (3 pour un débutant, l'écart de la semaine décalée), puis sur ceux de la prochaine
séance, puis la zone travaillée il y a le plus longtemps. Entre deux versions d'une zone : la même règle, puis le plus de gros mouvements. Rien de lu ces deux dernières semaines :
tout le corps, sinon aucun conseil. En semaine allégée, aucun conseil hors de la prochaine séance ; en semaine de mesure, l'entrée n'est pas montrée. Aucun blocage : un fait
(« Tu as travaillé les jambes hier. »), jamais « tu n'as pas récupéré ».

## La liste et le départ

- La liste est celle de « Copier la séance » : ses charges, « première fois », « à la place » ou « en plus » quand des muscles se croisent. En plus : « Changer » (avec le matériel du
  jour), « Retirer » et « Remettre », « Une autre », « Garder en routine ».
- Rien ne s'écrit avant « Commencer », sauf les réponses d'un compte neuf (`manques` : but, ancienneté, matériel, seulement ce qui manque), gardées dans le profil.
- La séance porte le geste `seance_proposee`. Les chauffes sont celles d'une routine du coach : la marque `chauffes_du_coach` voyage avec l'exercice, faute de ligne de routine.
- Après la 3e séance proposée sans programme en cours, l'accueil demande une fois « Tu veux en faire un programme ? » (`cartes_semaine.programme_propose`).

## Des conventions, pas des preuves

2 et 3 jours, 14 jours, 28 jours, 30 min, 5 min d'écart, trois exercices (deux en séance courte), 15 min de plus, 3 séances avant la carte. Aucune étude ne teste le choix d'une
séance isolée. Ne pas bloquer une zone travaillée la veille : jours d'affilée ou espacés, mêmes gains chez des hommes jeunes actifs (Yang 2018, un essai).

Pas encore là : la souplesse, la demande avec ses mots.

Tests : `tests/unit/v2-seance-proposee.test.js`, `tests/unit/v2-seance-libre.test.js`, banc `tests/banc/seance-proposee.js`.

## L'écran répond avant de construire (25/12/2026)

Mesuré en ligne sur un ordinateur : 1,6 s à la première ouverture, 0,7 s aux suivantes, écran figé. La plus grande part était du travail refait :

- chaque essai de durée relisait tout le catalogue, 1 832 fois par ouverture : `fichesDe` (`app.js`) ne passe que les fiches de la séance, pour la création de programme comme pour ici.
  Le résultat est le même, le temps tombe de 0,69 s à 0,19 s ;
- `construireLeProgramme` reconstruisait la semaine jusqu'à trois fois pour écrire des remèdes (« une séance de plus… ») que seul l'aperçu d'un programme montre : il ne les cherche plus.

Ce qui reste est le vrai calcul (une semaine entière par nombre de séances), encore sensible sur un téléphone. L'écran se dessine donc tout de suite avec les choix et « Le coach prépare
ta séance… », puis les semaines se construisent une par une, entre deux dessins (`preparerLesSemaines`). Un autre choix, « Retour » ou la feuille fermée arrête la préparation.

**Programme n'attend plus pour rien** (25/12/2026, trouvé en jouant les bancs de cette PR) : une lecture des routines lancée par un autre écran (l'accueil, le widget) ne
redessinait que cet écran-là ; Programme, ouvert pendant ce temps, restait sur « Chargement… ». La lecture en cours est gardée (`lectureDesRoutines`) : Programme attend
celle-là, sans en lancer une seconde, puis se redessine (`chargerSiBesoin`, seul chemin). Test : `tests/unit/v2-routines-copie-locale.test.js`.
Ce défaut est prouvé dans l'app ; qu'il soit la cause exacte du passage rouge du banc des routines ne l'est pas.
Reste noté : à la toute première ouverture, si la lecture pend et que le téléphone n'a aucune copie, retoucher Programme n'en relance pas une ; l'écran d'échec arrive au bout
d'environ 25 s. À reprendre un jour : passé `DELAI_ROUTINES_MS`, un nouveau toucher relance.
