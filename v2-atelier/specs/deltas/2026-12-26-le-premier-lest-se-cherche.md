# Le premier lest se cherche dans la séance — 26/12/2026

Complète : MOTEUR-PROGRESSION-V2.md (remplace le départ de la version lestée du §8.4 et du §9.17 ; prolonge le §9.21 bis)

**Le défaut** (dit par Aurélien, 26/12). Un premier lest partait à 2,5 kg, aux reps faites SANS lest, puis gagnait une rep par séance. Vingt dips à 75 kg : 2,5 kg pendant dix séances, 13 puis 17 reps.

**La cause.** Le premier lest avait sa propre règle (`depart_leste`), à côté de la recherche de charge qui sert à tout exercice jamais fait. Elle est retirée, avec tout ce qui ne servait qu'à elle.

**La règle : un premier lest est une charge inconnue comme une autre** (`calagePremiereFois`).
1. La première série part du plus petit lest (2,5 kg), sans série d'approche. La personne peut taper le sien : on part de là. Aucune question avant la première série.
2. Les reps sont celles de la routine. Sans reps écrites (la carte « Ajouter du lest », un remplaçant) : le milieu de la zone choisie pour l'exercice, sinon celui de la fourchette du but
   (`repsDuPremierLest`), jamais celles faites sans lest. En séance, la carte ne recopie pas les 20 reps écrites pour la version sans lest
   (`Seance.remplacerExercice`). Dans l'éditeur de routine, « Remplacer » garde les reps que la personne voit et peut changer : elles comptent.
3. « Il t'en restait combien ? » règle la série suivante. Le saut se lit CORPS COMPRIS (`sautDuLest`, la même boucle que toute recherche, `sautDeRecherche`) : la charge estimée par les reps pour le milieu de la fourchette avec 2 en réserve, 10 % de la charge
   soulevée au plus (`plafondDuCalage`), un cran au moins. +25 % du seul lest ne montait presque pas ; +25 % du corps et du lest aurait ajouté 19 kg d'un coup.
4. Corps inconnu (aucune pesée) : aucun pourcentage, les crans seulement.

**Les mots.** La carte du lest ne dit plus « en revenant à 13 reps » : « on commence à 2,5 kg et on cherche ta charge pendant la séance ».

**Ce qui ne change pas.** Qui reçoit la carte du lest (jamais d'office avant 1 an, à 65 ans et plus ou au but Forme), les figures, les tenues, la barre, les machines, et un lest déjà fait.

**Joué** (24 profils inventés, dix séances chacun, l'ancien code et le nouveau ; ce n'est pas une preuve, un calcul) :

| Profil | Avant, 1re puis 10e séance | Maintenant, fin de la 1re séance |
|---|---|---|
| 20 dips, 90 kg, Muscle | 2,5 × 13, puis 2,5 × 17 | 20 × 7 |
| 20 dips, 75 kg, Force | 2,5 × 13, puis 2,5 × 17 | 17,5 × 5 |
| 13 tractions, 75 kg, Muscle | 2,5 × 9, puis 2,5 × 11 | 7,5 × 7 |
| 12 dips, 50 kg, Muscle | 2,5 × 9 | 5 × 6 |

Sans aucune réponse à la question, la charge monte encore, mais lentement (7,5 kg à la dixième séance). Chez quelqu'un qui perd vite ses reps sous la charge, l'essai peut dépasser d'un ou deux
crans : la série suivante redescend.

**À relire après la ligne Z** de la table des charges (`coach-direct/une-seule-regle/TABLE.md`) : une recherche finie trop lourd y est encore lue comme une habitude.

Test : `tests/unit/v2-premier-lest.test.js`. Mutations : `tests/banc/mutations-premier-lest.json`.
