# Delta du 25/12/2026 — la première série sans disque (presse inclinée)

Complète : MOTEUR-PROGRESSION-V2.md

**Le problème.** Le plateau vide d'une presse inclinée pèse déjà 53 kg (Hammer Strength) à 75,7 kg (PureGym). Le coach faisait commencer un débutant au plus petit cran de la machine,
par-dessus ce poids. Et une série notée 0 se lisait « Poids du corps », sans cran au-dessus.

**La règle.**
1. `Modele.plateauDejaLourd(slug)` : la seule liste de ces machines (`presse_a_cuisses` seulement ; la presse assise est à pile). La case KG y compte les disques, jamais le plateau.
2. Le calage d'un débutant y commence à 0 (`departVide`). Les autres niveaux gardent leur départ. Ensuite, rien ne change : la réserve notée fait monter, comme ailleurs.
3. 0 y est une vraie charge : il a un cran au-dessus, il se pré-remplit, il se teste. Le moteur le sait par un drapeau du calcul (`plateauLourdEnCours`, lu sur `options.slug`), le plan
   par `fondement.plateauVide`. Partout ailleurs, 0 reste le poids du corps (§9.17).
4. 0 s'y dit « Sans disque » (`Modele.nomsDuZero`, par le formateur `avecNoms`) : consigne, plan, journal, dernière fois, médaille. Dans la colonne « préc. », « 0×10 ».
5. Trop dur à vide : le coach garde 0, il n'invente rien de plus léger.

**Statut.** Le poids des plateaux est sourcé (fiches des fabricants et des salles, voir le delta de la fiche des machines). Commencer à vide est une pratique de coachs, pas une règle prouvée.

**Pas fait.** Proposer la presse assise à qui trouve le plateau vide trop lourd : la fiche permet déjà de changer de modèle avant la première série. Les autres machines à plateau (hack squat)
n'ont pas de poids à vide vérifié : elles gardent leur départ.

Tests : `tests/unit/v2-presse-sans-disque.test.js`, `tests/banc/fiche-machines.js`.
