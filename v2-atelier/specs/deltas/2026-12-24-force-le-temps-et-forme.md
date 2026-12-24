# Force : le squat deux fois à 2 séances, le temps en plus aux barres ; Forme : un geste qui revient

Complète : QUESTIONNAIRE-COACH-V2.md (§5 bis, familles de Force, couches 1 et 2, « Moins d'un an », « Le temps », « L'aperçu ») et MOTEUR-PROGRESSION-V2.md (delta du 16/12/2026, presse à cuisses).
Recherche : métier de coach, modules B11-1, B11-2, B11-4, B11-5, et leurs contradictions B11-CONTRA et B11-CONTRA-2.

## 1. Force à 2 séances

| | Avant | Maintenant |
|---|---|---|
| Jour A | squat 4 × 4, couché à pause 4 × 6, roumain 3 × 8, rowing 3 × 8, abdos 2 × 10 | squat 4 × 4, couché à pause 4 × 6, rowing 3 × 8, leg curl 3 × 12, triceps 2 × 10 |
| Jour B | couché 4 × 4, soulevé 3 × 3, tirage 3 × 7, triceps 2 × 10 | couché 4 × 4, soulevé 3 × 3, squat à pause 3 × 6, tirage 3 × 7 |

- Pourquoi : deux squats par semaine est la pratique la plus partagée à 2 séances (Clark, Cheung, Baker ; Wendler en met un). La science ne départage pas à séries égales ; un peu plus de séries aide un peu [incertain].
- Le squat léger vient APRÈS le soulevé lourd (Clark, Cheung). Le leg curl remplace le roumain : sans lui les ischios tomberaient sous 4 séries.
- **Le débutant a sa table** (`FAMILLES_DEBUTANT`) : squat 3 × 5, couché 3 × 5 en tête des deux séances, puis soulevé 1 × 5 le jour B (Starting Strength, StrongLifts). Avec la table de l'entraîné, le même 3 × 5 de squat serait passé du
  premier au dernier rang d'une séance à l'autre. À 3 séances, le soulevé ouvre sa séance : il garde 3 × 5. Ces barres portent la zone Lourd, comme
  aux autres nombres de séances (delta 2026-12-24-debutant-en-force-reste-en-lourd).
- Limite : la première charge du squat à pause est convertie depuis le squat fait frais ; après un soulevé lourd elle peut sembler lourde. Le calage la corrige à la première série.

## 2. Force : le temps déclaré au-delà de la table

Avant, 45 ou 90 minutes donnaient le même programme (27, 37, 45 séries à 2, 3, 4 séances). Maintenant, plus d'un an de pratique :

| Séries par semaine | 45 min | 60 min | 75 min | 90 min |
|---|---|---|---|---|
| 2 séances | 26 | 26 | 32 | 41 |
| 3 séances | 35 | 39 | 49 | 52 |
| 4 séances | 43 | 48 | 60 | 60 |

- La règle (`THCibles.servirLAssistance`, places `Generateur.ASSISTANCE.force`) : rowing 3 × 8, triceps 3 × 10, leg curl 3 × 12, extension de jambes 3 × 12, abdos 3 × 10, dans cet ordre, chacun une fois par semaine, deux au plus par séance.
- Une place se refuse quand la séance dépasserait le temps déclaré, travaille déjà ce mouvement, ou quand un muscle passerait le haut de sa plage. Le jour du soulevé lourd, aucun ajout ne charge le bas du dos.
- Rien d'autre ne bouge : ni une barre, ni une série de la table. Les priorités se servent AVANT ; un muscle choisi passe devant dans l'ordre et garde ses séries en plus.
- Le débutant garde sa table. Sans barre, sans durée déclarée : rien ne change.
- D'où vient l'ordre : les coachs protègent les séries lourdes et leur repos, puis ajoutent le haut du dos ; la suite (triceps, jambes, tronc) est un consensus faible. « Deux au plus » est une convention [K]. **Aucun essai lu ne montre que ces
  exercices montent le max : l'app ne le dit jamais.**
- `programme.volume` reste ABSENT de la fiche Force. Un premier essai le mettait à `socle` : il remplissait par muscle, prenait la place des priorités, échangeait l'élévation latérale contre des abdos et poussait les fessiers à 19 séries.
- L'aperçu, derrière « Comment il est construit » : « Il reste du temps après tes séries lourdes : j'ajoute des exercices pour le dos et les triceps. » Quand la plus longue séance finit 10 minutes ou plus avant la limite [K] :
  « Ta plus longue séance prend environ 76 min : je n'ajoute pas de séries pour remplir le temps. »
- Les muscles que la semaine ne travaille pas en direct se disent au même endroit : « Sans exercice direct : mollets, épaules et abdos. Ton temps va d'abord aux barres ; choisis-les en priorité si tu en veux. » (à 2 séances ; seulement les mollets à 4). Une
  zone choisie en priorité n'y est pas : elle a sa phrase. En sèche, une priorité n'ajoute rien, mais une zone choisie que rien ne travaille reçoit quand même sa place.
- Limite : un programme refait à partir de tes séances (la voie historique) ne passe pas par là ; il garde ce que tu fais.

## 3. Forme : la troisième séance refait la première

- Les exercices de la séance A reviennent en C ; B en prend d'autres (goblet puis presse en salle). 17 exercices différents dans la semaine avant, 11 maintenant ; plus d'élastique dans une salle équipée. Séries par muscle : pareilles, sauf ischios 4 vers 6 et
  fessiers 13,5 vers 11,5.
- Pourquoi : un geste refait s'apprend et sa charge se suit ; varier n'a pas fait gagner plus de muscle (Kassiano 2025). Le principe est celui de la décision Q19 (17/12/2026, « mêmes exercices d'une séance à l'autre », pour le débutant).
- « Je n'en veux pas » change l'exercice partout où il revient (`id` de la place).
- Sans presse, le débutant et les 65 ans et plus gardent le goblet aux trois séances ; les autres font une fente avec haltères en B.
- 65 ans et plus : l'exercice d'équilibre n'est plus retiré quand le temps manque (il l'était en premier, pris pour du cardio de fin), même quand la durée maximum reprend les séries des priorités (30 minutes). L'OMS conseille l'équilibre et la force 3 jours ou plus par semaine à cet âge.
- Les formats « haut, bas » suivent la même règle : une séance du même nom refait les mêmes exercices.

## 4. Vérifié

`tests/unit/v2-force-temps-et-forme-qui-revient.test.js` ; balayage de 2 040 programmes de Force, avant contre après (5 matériels, 3 niveaux, 2 à 6 séances, 45 à 90 min, avec et sans priorité) : à 3 séances et plus, aucun exercice ni aucune série de
la table perdus, aucune priorité moins servie. Mutations : `tests/banc/mutations-force-temps-et-forme.json`.
