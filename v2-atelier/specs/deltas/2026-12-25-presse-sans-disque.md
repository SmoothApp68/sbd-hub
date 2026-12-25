# Delta du 25/12/2026 — la première série sans disque (presse inclinée)

Complète : MOTEUR-PROGRESSION-V2.md

**Le problème.** Le plateau vide d'une presse inclinée pèse déjà 53 kg (Hammer Strength) à 75,7 kg (PureGym). Le coach faisait commencer un débutant au plus petit cran de la machine,
par-dessus ce poids. Et une série notée 0 se lisait « Poids du corps », sans cran au-dessus.

**La règle.**
1. `Modele.plateauDejaLourd(slug)` : la seule liste de ces machines (`presse_a_cuisses` seulement ; la presse assise est à pile). La case KG y compte les disques, jamais le plateau.
2. Le calage d'un débutant y commence à 0 (`departVide`). Les autres niveaux gardent leur départ. Ensuite, rien ne change : la réserve notée fait monter, comme ailleurs.
3. 0 y est une vraie charge PARTOUT : la charge de travail d'une séance (`calculerPalier`, `zeroCompte`), le niveau validé, la réaction en séance, le retour à vide après des disques, la
   recherche rouverte (« Sans disque la dernière fois : je pars de là »), 0 rep. Le moteur le sait par un drapeau du calcul (`plateauLourdEnCours`, lu sur `options.slug`) et deux lectures
   (`auPoidsDuCorps`, `estUneCharge`), le plan par `fondement.plateauVide`. Partout ailleurs, 0 reste le poids du corps (§9.17).
   Le premier disque se compte sur le poids du plateau (`Modele.PLATEAU_VIDE_KG`, 50 kg, convention prudente sous les 53 à 75,7 kg mesurés) : « Du plateau vide à 5 kg, son poids compris ».
   **Sauf l'échauffement.** Une série à vide notée en travail à côté d'une charge bien plus lourde (0, 0, 100 kg, ou une dégressive finie à vide) ne vote pas : `analyser` lui applique les
   75 % de toute chauffe (§4.2), le poids du plateau compris (50 > 0,75 × (50 + la plus lourde), donc jusqu'à 15 kg de disques).
4. 0 s'y dit « Sans disque » (`Modele.nomsDuZero`, par le formateur `avecNoms`) : consigne, plan, journal, dernière fois, médaille. Dans la colonne « préc. », « 0×10 ».
5. Trop dur à vide : le coach garde 0, il n'invente rien de plus léger (`chargeVoisine` : rien sous le plateau vide, jamais une charge négative, qui se lirait « Aide 5 kg »). 0 rep à vide : il ne propose plus de charge, la personne tape la sienne (si elle
   refait une série à 0, la ligne suivante reste à 0 : I153 l'admet, rien n'est plus léger).

**Statut.** Le poids des plateaux est sourcé (fiches des fabricants et des salles, voir le delta de la fiche des machines). Commencer à vide est une pratique de coachs, pas une règle prouvée.

**Pas fait.** Proposer la presse assise à qui trouve le plateau vide trop lourd : la fiche permet déjà de changer de modèle avant la première série. Les autres machines à plateau (hack squat)
n'ont pas de poids à vide vérifié : elles gardent leur départ.

Tests : `tests/unit/v2-presse-sans-disque.test.js`, `tests/banc/fiche-machines.js`.
