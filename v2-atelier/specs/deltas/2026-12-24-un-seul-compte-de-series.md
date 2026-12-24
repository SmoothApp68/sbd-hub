# Un seul compte de séries par muscle : à l'écran, dans les bilans et dans le programme

Complète : REGLE-VOLUME-V2.md (§1 bis), ECRAN-SAISIE-V1.md (la fenêtre d'un muscle, le récap), MOTEUR-PROGRESSION-V2.md (§9.24, la semaine qui déraille).

## 1. Le défaut

Le constructeur de programme comptait au plus deux muscles entiers par exercice (convention du 11/12/2026). L'écran du volume, les bilans, les équilibres et la relecture en comptaient trois ou quatre.

| 4 séries de | Muscle | Programme | Écran, avant | Écran, après |
|---|---|---|---|---|
| Squat | adducteurs | 2 | 4 | 2 |
| Soulevé de terre | bas du dos | 2 | 4 | 2 |
| Soulevé barre hex | ischios, bas du dos | 2 et 2 | 4 et 4 | 2 et 2 |

## 2. La règle

- **Une seule règle partout** (réponse d'Aurélien du 16/12/2026, question 27) : `THSemaine.musclesDeComptage`, lue par `sommeDesSeries` et par `apportsParMuscle`. L'option `compose` n'existe plus.
- Deux muscles principaux au plus comptent la série entière ; les autres principaux et les muscles qui aident, la moitié ; un stabilisateur, rien (sauf l'affichage des abdominaux, inchangé).
- Les adducteurs et le bas du dos passent à la moitié les premiers, sauf quand la fiche les nomme en tête : la fente latérale et le squat cosaque sont des exercices d'adducteurs.
- La fenêtre d'un muscle le dit : « 4 séries, compté à moitié », et en bas « Un exercice compte entier pour deux muscles au plus, et à moitié pour les autres. »
- **Convention, pas une preuve** : les adducteurs grossissent au squat complet (Kubo 2019) et à la presse (Kinoshita 2026), mais aucune étude ne dit combien vaut une série de squat pour eux.
- **Le jeu ne change pas** : ses points par zone prennent la plus forte contribution (`musclesPonderes`), ce n'est pas un compte de séries. Aucun niveau ne bouge.

## 3. La série prévue « à l'échec », suite

`Modele.estTravailPrevuAvecReculs` : ce qu'une routine prévoit, reculs compris. La semaine qui déraille et la relecture de la semaine la lisent : une routine finie par une série à l'échec perdait une série par exercice
(« il garde 7 séries » au lieu de 10).
