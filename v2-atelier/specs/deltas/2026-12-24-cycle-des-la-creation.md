# Le cycle proposé dès la création, quand l'historique suffit

Complète : MOTEUR-PROGRESSION-V2.md (§9.22), QUESTIONNAIRE-COACH-V2.md (§5 bis)

**Le problème.** Un programme de Force ou Les deux bâti à neuf reçoit sa phase à la création. Une personne qui garde ses séances n'en reçoit pas : la carte
« Passer en cycles » n'arrivait que 21 jours après la création et 6 séances plus tard. Ce délai servait à connaître la personne ; son historique la fait déjà connaître.

**La règle** (`Generateur.carteCycles`, la seule décision). La carte vient dans l'un des deux cas :

| Cas | Condition | Ce que la carte dit |
|---|---|---|
| Historique | au moins 1 séance du nouveau programme ; au moins 2 barres du dossier faites chacune 4 fois ou plus dans les 42 derniers jours, sur 21 jours d'étendue au moins | « Depuis six semaines : Squat barre, 7 séances ; Développé couché barre, 6 séances. » |
| Programme suivi (inchangé) | 21 jours et 6 séances | « Tu as fait N séances de ton programme. » |

- Seules comptent les barres que le bloc changera : une ligne de routine à zone écrite reste hors du bloc (193-3). `Moteur.exercicesQueLeBlocChange` écarte une
  barre dont chaque ligne du dossier porte une autre zone. Le fait vient de `faits.seancesRecentesDe`.
- **Silence, dans les deux cas** : débutant ; 65 ans et plus et « Me ménager » (`Moteur.versLourdInterdit` : le coach ne leur propose jamais du Lourd) ; retour de
  coupure (`Moteur.coupureDuRetour`) ; un bloc en cours d'un autre dossier sur une même barre ; « Juste un carnet » ; un bloc déjà connu dans ce dossier.
- **« Pas maintenant » est un vrai refus.** La carte ne revient pas pour ce programme, ni à 21 jours. Un programme refait garde la règle du 22/10 (21 jours et
  6 séances), mais la voie de l'historique reste fermée à qui a déjà refusé : refaire son programme le lendemain ne ramène pas la question.
- **Rien n'est écrit dans les routines.** Accepter ouvre la feuille « Faire de ce dossier un programme » ; le bloc écrit une ligne datée par exercice
  (`zones_exercice`, origine `bloc`), comme aujourd'hui. Pendant le bloc, la consigne du coach change ; la routine garde ses séries et ses reps.
- La phrase ne promet plus « c'est là que la force se gagne » : la périodisation a un effet petit (Moesgaard 2022).

**Ce qui est une convention, pas une preuve** : 2 barres, 4 séances, 42 jours, 21 jours, « après la première séance ». Aucune étude lue ne donne de période d'observation.

**Limites connues.**
- La feuille du bloc coche encore d'office une barre dont la routine écrit une autre zone (une barre à 10 reps) : le bloc n'y change rien. À corriger à part.
- « Garder ce que je fais » sans programme construit n'a pas de date de création : la carte n'y vient jamais, le bouton du dossier reste.

Tests : `tests/unit/v2-carte-cycles.test.js`.
