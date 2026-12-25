# Le programme de ceux qui s'entraînent déjà (25/12/2026)

Complète : MOTEUR-PROGRESSION-V2.md (§9.18, §9.22 ter, §9.23, semaine de mesure) et QUESTIONNAIRE-COACH-V2.md (§5 bis, §5 quater)

Plan accepté par Aurélien le 25/12/2026. Six défauts, une même famille : l'app faisait autre chose que ce qu'elle disait à une personne qui a un historique.

## 1. La fin d'un bloc compare ce qui se compare

Avant : la première et la dernière séance d'un exercice, quelles qu'elles soient. Un jour lourd puis un jour en 9 reps donnait « 100 kg × 4 → 82,5 kg × 9 ».

- `chargesDeTravailDe` écrit la zone DEMANDÉE ce jour-là (`zone` : celle de la consigne reçue ; jamais celle de la routine d'aujourd'hui, qui n'est pas datée) et `cherchee` pour une recherche restée sans charge.
- Plusieurs zones demandées : une lecture par zone (`lecturesParZone`), une ligne par zone (« Développé couché, lourd »). Une séance sans zone dite rejoint celle de ses reps. Une zone vue une seule fois se tait si une
  autre se compare. Aucune zone demandée, ou une seule : une lecture, comme avant.
- Le départ est la première charge tenue dans la zone (`departDuBloc`), jamais une recherche. Une recherche se reconnaît à la charge qui baisse ensuite : si la première charge
  tenue est un progrès sur la première séance (80 × 8 puis 80 × 9), on part de la première.
- Un bloc en montée se compare à la même zone du bloc d'avant. Le pari du bloc compte toujours des EXERCICES : un exercice a progressé si une de ses zones a progressé.

## 2. Deux changements d'exercice par bloc, pour de bon (I145)

- Les cartes déjà répondues dans le bloc, « Garder » compris, et les petits exercices changés prennent des places : 2 en tout. Le débutant, sans bloc, compte aussi les changements de la fenêtre de 28 jours d'avant.
  Les petits exercices changés à la fin du bloc d'avant comptent dans celui qui commence.
- Un exercice que la personne a quitté par une de ces cartes ne lui est plus proposé. Un muscle déjà servi non plus.
- Proposé d'office : un exercice fait dans les 12 mois, ou présent dans les listes du programme du coach, ou la marche d'une échelle. Jamais un exercice du catalogue que le coach ne programme nulle part.

## 3. « Refaire » suit le nouveau but

La feuille du but dit « Je le construis pour ton nouveau but ». Avec un historique, le programme repartait des séances de l'ancien but.

| Situation | Le programme part de |
|---|---|
| « Refaire mon programme » choisi en changeant de but | son nouveau but |
| But changé après le dernier programme construit, et dans la fenêtre des séances lues (84 jours) | son nouveau but |
| Premier but, aucun programme construit | ses séances |
| But plus ancien que toutes les séances lues | ses séances |

L'aperçu le dit et offre l'autre choix : « Garder mes N séances », puis « Construire pour mon nouveau but ». C'est le bouton du 23/12, aucun écran de plus. UNE règle, `construitDuNeuf`, lue par l'aperçu, le questionnaire et la
carte des équilibres. La fenêtre de 84 jours est celle qui existe déjà. Limite : le but du dernier programme n'est écrit nulle part ;
un but changé puis remis construit du neuf, et « Garder mes N séances » reste à un toucher.

## 4. Une priorité qui n'ajoute rien le dit

`Generateur.completer` rend `priorites` : les zones prioritaires sans aucun ajout, avec la cause (`seche`, `absente`, `haut`, `place`), et l'aperçu dit une phrase par cause. Aucune série ne change : faire servir la priorité dans
cette voie est un chantier à part. Une zone que la personne a refusée dans l'aperçu ne se dit pas.

## 5. Ce que le programme ne sait pas construire se dit

- Un nombre de séances hors de 2 à 6 (le Profil accepte de 1 à 14) : « Tu as choisi 1 séance par semaine, et je construis de 2 à 6 : voici 2 séances, à faire à tour de rôle. »
- Un but de force (fiche `gabarit: 'familles'`) sans barre à disques.

## 6. Les phrases disent vrai

- **La semaine de mesure** : une décharge passée (« Continuer ») n'est plus dite faite. Elle se propose encore : « Deux phases sont faites, sans décharge. Tu peux alléger une semaine d'abord, ou tester
  tes quatre barres maintenant » (`dechargePassee`, lue par `blocsLusPourLaDecharge`). Une semaine allégée à la main vaut une décharge faite.
- **« Et tu veux aussi en garder ? »** : la phrase promettait une à trois séries dures par semaine, le programme n'en ajoute pas. Elle dit maintenant ce que la réponse change. Le générateur sait le faire (§9.40), l'app ne lui
  passe pas ces objectifs : les brancher tels quels poserait une figure en fin de séance, sans lire la figure visée. Cela attend le chantier calisthénie.
- **Questionnaire et Profil** : « Presque tout se change ensuite… » ; « Laisse vide ce que tu ne sais pas » (le bouton « Je ne sais pas » n'existe pas sur cet écran) ; « Ça varie » dit la couleur de la durée, dans Programme.

## Vérifié

`tests/unit/v2-programme-de-ceux-qui-s-entrainent.test.js`, `v2-programme-construit-apercu.test.js`, `v2-variation-bloc.test.js`.

## Un exercice ajouté a toujours ses reps

Vu en ligne le 25/12 : « Crunch (Disque) 3 × null ». Le complément choisit dans tout l'historique, mais ses reps ne se lisaient que dans les séances types des 84 derniers jours. Les reps sont maintenant
celles d'habitude, sinon celles de la dernière fois (`Equilibres.repsDeLaDerniereFois`, la règle de « Ajouter » dans tes équilibres). Un exercice sans aucune rep connue ne s'ajoute pas.
