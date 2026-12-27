# Ce que le coach a retenu : mobilité, cartes refusées, et la page pour effacer

Complète : MOTEUR-PROGRESSION-V2.md §9.31 · §9.47 · §9.48, ECRAN-PROFIL-V1.md §2.4 et §4 bis, `2026-12-26-chauffes-et-habitudes.md`. Remplace : au §9.31, « 3 refus,
4 semaines » ; au Profil, la ligne et la feuille « Exercices écartés ».

**À quoi ça sert.** Dire une fois ce qu'on ne veut plus, et pouvoir le relire et revenir dessus. Demande d'Aurélien, 26/12/2026 : « le coach doit apprendre de tes
habitudes […] c'est pour tout » ; maquette validée le même jour (« Oui, comme sur la maquette »).

## 1. Une seule règle : 4 fois d'affilée (`Moteur.habitudeDesGestes`)

| Sujet | Ce qui compte | Après 4 | Ce qui relance |
|---|---|---|---|
| Mobilité | « Non merci », un par séance ; un jour écourté, allégé, de reprise ou de mesure ne compte pas | plus proposée, dit une fois avec « Annuler » | en ajouter une à la main, choisir ses zones raides, « Effacer » |
| Carte du coach (jours, durée, priorités, tirage et poussée, un exercice de la routine…) | « Pas maintenant » | plus proposée, dit dans la phrase qui suit | un « oui », le but, le matériel ou le programme changé, « Effacer » |
| « Changer cet exercice ? » | « Plus tard », quel que soit le moment (début de bloc, fenêtre du débutant, point des 8 semaines) | plus proposé pour cet exercice | un « Changer », « Effacer » |

- **Avant le 4e refus d'une carte**, rien ne change : le silence s'allonge, comme avant.
- **Un refus garde le but et le matériel du jour** (`pour`). Un refus d'avant cette version n'en a pas : il garde son silence daté et n'arrête rien tout seul.
- **La mobilité s'écrit dans les gestes de la séance** (`mobilite_refusee`, `mobilite_ajoutee`), plus sur l'appareil. Un silence de 4 semaines déjà promis va à son terme.
- Jamais sur la charge, l'effort, la semaine légère ni les absences. La routine ne change jamais seule.

## 2. La page (Profil, Mon coach, « Ce que le coach a retenu », `/profil/retenu`)

- La ligne ne se voit que s'il y a quelque chose, avec le nombre. Quatre rubriques, celles qui sont vides ne s'écrivent pas : MES CHAUFFES, MES ROUTINES, EXERCICES
  ÉCARTÉS, CE QUE J'AI REFUSÉ. Une chose par ligne, seulement ce qui agit encore.
- « Effacer » agit tout de suite. La ligne reste, « Effacé, plus pris en compte », avec « Annuler », jusqu'à ce qu'on quitte la page.
- Une habitude effacée repart de zéro : seules les séances commencées après comptent (`cartes_semaine.habitudes_effacees`). L'historique ne change pas.
- « Juste un carnet » : seulement les exercices écartés et les paires jamais enchaînées.
- « Écarter » depuis « Parler au coach » arrive sur la même page.
- Mots : « je » dans la phrase du haut seulement ; les lignes sont neutres ou en « mon ».

## Ce qui est prouvé, ce qui ne l'est pas
Le 4 est le choix d'Aurélien (« 4-5 fois d'affilée »), pas un résultat d'étude. Aucune colonne, aucune migration.

**Invariant.** I98 (amendé) : une mobilité refusée 4 fois d'affilée, ou encore sous un ancien silence, n'est pas proposée.

Tests : `tests/unit/v2-ce-que-le-coach-a-retenu.test.js`, `v2-mobilite.test.js`, `v2-variation-bloc.test.js` ; banc, sections `retrouver` et `gestes-routine` ;
mutations : `tests/banc/mutations-ce-que-le-coach-a-retenu.json`.
