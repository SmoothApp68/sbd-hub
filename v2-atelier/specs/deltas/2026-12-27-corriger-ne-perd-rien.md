# Corriger une séance terminée ne perd rien de ce qui était écrit — 27/12/2026

Complète : ECRAN-SAISIE-V1.md (§7 octies.2, « rouvrir une séance terminée »)

**Le défaut.** Terminer une séance avec une légende, puis « Modifier » une rep et enregistrer : la légende était effacée en base, pour de bon. Même chose pour le nom de l'élastique d'une série.

**La cause.** Une correction renvoie la ligne entière. `Seance.reprendre` (et `exercicesDepuisBlocs` pour les séries) recopie les colonnes une par une ; `legende` et `elastique` avaient été ajoutées à la
lecture et à l'écriture, pas à cette recopie. Elles repartaient donc vides. Le contrôle des colonnes comparait ce qui est lu à ce qui est écrit, jamais ce qui arrive au bout.

**La règle.** Rouvrir puis enregistrer sans rien changer rend chaque colonne écrite telle qu'elle était. Une colonne de plus dans `COLONNES_SESSION` ou `COLONNES_SET` se recopie dans la même PR ; le test le refuse
sinon. Seule exception : `douleur`, qui n'est plus lue, exprès (« J'ai mal » retiré). « Refaire » reste une autre séance : ni légende, ni élastique.

Test : `tests/unit/v2-colonnes-relues.test.js` (5 bis).
