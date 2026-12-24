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
  coupure (`Moteur.coupureDuRetour`) ; semaine de mesure acceptée et pas finie ; un bloc en cours d'un autre dossier sur une même barre ; « Juste un carnet » ; un bloc déjà connu dans ce dossier.
- **« Pas maintenant » est un vrai refus.** La carte ne revient pas pour ce programme, ni à 21 jours. Un programme refait garde la règle du 22/10 (21 jours et
  6 séances), mais la voie de l'historique reste fermée à qui a déjà refusé : refaire son programme le lendemain ne ramène pas la question.
- **Rien n'est écrit dans les routines.** Accepter ouvre la feuille « Faire de ce dossier un programme » ; le bloc écrit une ligne datée par exercice
  (`zones_exercice`, origine `bloc`), comme aujourd'hui. Pendant le bloc, la consigne du coach change ; la routine garde ses séries et ses reps.
- **La feuille du bloc lit la même règle.** Pour un premier bloc, elle ne coche plus d'office une barre que le bloc ne changera pas, et l'affiche « sa zone »
  (`cocheDansLeBloc`). Changer la zone du bloc refait ce calcul ; ce que la personne coche ou décoche elle-même reste. Un bloc suivant ou en cours garde ses exercices.
- La phrase ne promet plus « c'est là que la force se gagne ». Source relue (résumé PubMed) : Moesgaard et al., « Effects of Periodization on Strength and Muscle
  Hypertrophy in Volume-Equated Resistance Training Programs », Sports Med. 2022;52(7):1647-1666, doi 10.1007/s40279-021-01636-1, 35 études. À volume égal, périodisé
  contre non périodisé : force, effet 0,31 [0,04 ; 0,57], petit ; muscle, 0,13 [-0,10 ; 0,36], rien de mesurable. D'où « aide **un peu** la **force** », et rien sur le muscle.
  Ces études comparent des programmes entiers : aucune ne prouve que CE bloc de 4 semaines vaut mieux que le programme gardé, d'où « peut aussi rester tel quel ».

**Ce qui est une convention, pas une preuve** : 2 barres, 4 séances, 42 jours, 21 jours, « après la première séance ». Aucune étude lue ne donne de période d'observation.

**Limites connues.**
- « Garder ce que je fais » sans programme construit n'a pas de date de création : la carte n'y vient jamais, le bouton du dossier reste.

Tests : `tests/unit/v2-carte-cycles.test.js` ; banc de séance, section « retrouver », contrôles « [R60] K » (un refus, un oui).
