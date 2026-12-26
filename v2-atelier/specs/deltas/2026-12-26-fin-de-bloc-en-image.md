# La fin d'un bloc en image — 26/12/2026

Complète : MOTEUR-PROGRESSION-V2.md §9.22

**Décision d'Aurélien (26/12/2026, maquette validée).** Quand un exercice a avancé, la carte de fin de bloc s'ouvre sur une image du matériel, avec « Bloc Hypertrophie terminé », l'exercice, « 107,5 kg × 5 » et « +7,5 kg pendant ce bloc ». Les paris, le bloc suivant et les boutons ne changent pas.

- **Ce qui a le plus avancé** (`avanceDuBloc`, sur le bilan déjà lu) : plus lourd aux mêmes reps, sinon plus de reps à la même charge. Un kilo gagné passe devant une rep gagnée ; entre deux, la plus grande part de la charge réelle de départ (une convention d'affichage, pas une règle du coach). Un lest se mesure avec le corps (`partDuCran`) : de 5 à 7,5 kg aux dips, c'est 3 %, pas 50 %. Sans pesée, il passe après les autres. Le chiffre affiché reste le lest.
- **Aucune image**, donc la carte d'avant : rien n'a avancé, une hausse à des reps différentes, une seule séance, une charge avec aide, un bloc fait en montée (il se compare au bloc d'avant, pas à lui-même).
- **La ligne de cet exercice** passe en tête de la liste, en gras.
- **L'image suit le matériel** : barre (Smith et disque compris), haltères, pile de machine (poulie comprise). Poids du corps, élastique, kettlebell : une médaille, seulement si cet exercice en a gagné une pendant le bloc ; sinon pas d'image.
- **Aucun chiffre dans l'image** : la charge est écrite par l'app, du vrai texte. La place est réservée ; hors ligne, les mots restent.
- **Les quatre images** (`v2/blocs/`, 14 à 27 Ko) sont fixes : aucune 3D ne tourne sur cet écran. La barre et la machine sont deux images du film de l'année, dont aucun fichier n'est modifié ; les haltères et la médaille sont dessinés avec le kit des bilans (`v2-atelier/outils/images-fin-de-bloc/`).

Test : `tests/unit/v2-fin-de-bloc-en-image.test.js`.
