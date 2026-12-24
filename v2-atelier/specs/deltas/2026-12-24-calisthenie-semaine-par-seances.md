# Calisthénie : la semaine selon le nombre de séances

Complète : MOTEUR-PROGRESSION-V2.md

**Ce qui n'allait pas.** Le même corps entier répété à 2, 3 et 4 séances (78 séries à 4), puis 37 séries à 5, avec des séances de 10 à 19 minutes. Sur 1 800 programmes
simulés, 657 ne changeaient pas quand la personne choisissait une priorité, et l'app disait parfois « je n'ai pas trouvé d'exercice à ajouter » alors que la séance était pleine.

**La règle.** Une séance de plus répartit le travail, elle n'en retire pas.

| Séances | Forme |
|---|---|
| 1 ou 2 | construit 2 séances : corps entier, 3 paires de 3 séries |
| 3 | corps entier, 3 paires de 3 séries |
| 4 : débutant, 65 ans et plus, « Me ménager », ou aucun tirage faisable | corps entier, la paire de tête à 3 séries, les autres à 2 |
| 4 : plus d'un an | Haut (tractions et dips 5, rowing et pompes 4) et Bas (jambes 5, charnière 4, mollets 3, tronc 3), deux fois |
| 5 | Haut (4 et 3) et Bas deux fois, puis Volume haut (rowing 4, pompes pike 4, arrière d'épaule 3, biceps 3, tronc 3) |
| 6 ou 7 | construit 6 séances : les 5, plus un Bas léger facultatif (jambes 3, charnière 3, mollets 3) |

- **La figure** ne bouge pas : en tête, séances 1 et 3, 3 séries, jamais de suite. **Le tronc** (échelle des relevés de jambes) va les jours sans figure ; des négatives en complément
  des tractions prennent sa place.
- **Le repère par séance** (I301, 11 séries par muscle) reste au-dessus : avec un front lever, un jour Haut à 4 séances rend une série de tractions (4 au lieu de 5).
- **La figure s'ajoute au tirage en reps, elle ne le remplace pas** : ce sont les séries en reps qui restent vers 18. Une tenue courte sous son maximum compte pour une série dans
  le total du dos (une seule façon de compter dans l'app), donc plus de tenues font monter ce total et la phrase « ta semaine compte déjà N séries » le dit. Seul effet sur les tractions : le repère de
  11 par séance ci-dessus.
- **À la maison sans barre de traction** : même forme, le tirage à l'élastique. Sans aucun tirage faisable : corps entier, 4 séances au plus, et l'app le dit.
- **De 3 à 4 séances** : débutant, 18 à 19 séries de tirage et 18 de poussée avant comme après, séances plus courtes. Plus d'un an, 18 et 18 aussi, avec mollets et tronc en plus.
- **Les programmes déjà créés ne bougent pas** : la règle ne se lit qu'à la création.
- **Le débutant** n'a pas ici le plafond de 12 séries ni la limite de 4 à 6 exercices de Muscle (`debutantSansPlafond`, `CAL_PLACES_MAX` = 9).

**Une priorité agit toujours autrement que par un silence.** Elle ajoute une ou deux séries. Zone déjà au plafond (souvent le dos : la figure compte dans ses séries) : ses exercices passent en
tête de séance (`mettreEnTete`, après la figure ; seulement si la fiche du but le dit, `prioriteEnTete` : la calisthénie. En Force, Les deux et Forme, un tirage avancé fatiguerait le dos avant une barre : l'ordre ne change pas), et la phrase dit le compte. Prendre des séries à un autre muscle n'aiderait pas : c'est le dos lui-même qui est au plafond.
Séances toutes pleines : « tes séances sont déjà pleines ». « Pas trouvé d'exercice » ne se dit que si aucun n'est faisable (`THCibles.unExerciceExiste`).

**Preuve.** Aucune étude sur la calisthénie. Programmes de coachs lus : Recommended Routine (3 corps entier, 18 séries de tirage, 18 de poussée, neuf exercices), StrengthLog (débutant en corps entier ; 4 jours haut
et bas, 14 et 17 séries, mollets 6), Calisthenics Association (4 jours, 13 à 18 et 16 à 21), Overcoming Gravity vu par Boostcamp (3 corps entier, 18 et 18).
CONVENTIONS : le « 18 constant » de 3 à 6 séances, tous les nombres à 5 et 6 séances, la répartition 3/2/2, le tronc hors des jours de figure. L'ordre : l'exercice placé en premier progresse le plus en force,
rien de mesurable pour le muscle (Nunes 2021). Deux programmes débutants lus sur quatre restent à 12 séries ou moins : 18 n'est pas prouvé.
Un superset posé par le raccourci prend un numéro libre de la SÉANCE (`Construction.raccourcirLeProgramme`), jamais celui de la structure renumérotée : deux supersets se collaient en un seul de quatre exercices.
Un contradicteur a refusé une première version (haut et bas pour tous à 4 séances, 14 séries). Tests : `tests/unit/v2-calisthenie-semaine-par-seances.test.js`, `v2-calisthenie-generateur.test.js`.
