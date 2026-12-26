# La séance d'après, dite à la fin (26/12/2026)

Complète : ECRAN-SAISIE-V1.md

Maquette « Savoir quoi faire à la salle », version 4, section « À la fin », validée par Aurélien le 25/12/2026.

## Pour qui

Un débutant qui vient de finir une des premières séances de son programme. Il se demande si la prochaine fois tout sera de nouveau inconnu.

## Ce que ça dit

- Des exercices d'aujourd'hui reviennent : « Presse à Cuisses, Rowing Assis et Chest Press reviennent dans Corps entier B, avec tes notes. »
  Trois noms au plus, puis « et deux autres ». « avec tes notes » seulement si un réglage a été noté sur l'un d'eux.
- Aucun ne revient : « Prochaine séance : Corps entier B. Cinq exercices nouveaux. » Le compte ne porte que sur les exercices jamais faits.

## Quand

- Débutant, coach actif, historique du compte lu en entier (sinon un exercice déjà fait passerait pour nouveau), et une séance d'après qui n'a encore jamais été faite. La phrase se tait donc d'elle-même quand chaque séance du programme a été faite une fois.
- La séance d'après est celle de l'accueil (`laSeanceDAujourdhui`) : une seule source.
- Jamais sur un partage, jamais en « Juste un carnet ».

## Ce que ça ne dit pas

- Rien sur ce qui a été sauté ou remplacé : seul un exercice avec au moins une série de travail validée est nommé (ni un échauffement seul, ni 0 rep).
- Rien sur ce que la personne « sait » faire : l'app ne le sait pas. Aucun jour promis, aucun « bravo ».

## Placement

1. Quand : à la fin de la séance, au moment où l'on se demande « et après ? ».
2. Où : dans le récap, sous les chiffres. Une phrase, pas une carte ni un bouton.
3. Ce que ça pousse : une ligne ou deux, chez un débutant, une à trois fois dans sa vie.
4. Ce que ça retire : rien, la phrase s'en va seule.

Fonctions : `THFichesMachines.phraseDeLaSuite` (la règle et les mots), `suiteDuRecap` dans `app.js` (les faits).
Tests : `tests/unit/v2-la-suite-en-fin-de-seance.test.js`, `tests/banc/fiche-machines.js` (« fin »).
