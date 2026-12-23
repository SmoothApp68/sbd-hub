# 0 rep au poids du corps : la marche d’en dessous

Complète : MOTEUR-PROGRESSION-V2.md §9.35


**Défaut** (simulation, 21 profils sur 81, dont 18 femmes) : une personne qui fait 0 rep à un exercice au poids du corps (tractions, pompes) voyait le
coach se taire, jusqu'à 26 séances. La marche d'en dessous n'était proposée que si elle venait d'une aide et avait essayé UNE seule fois.

**Règle** : dès que la DERNIÈRE séance d'un exercice en reps (sans aide) est toute à 0 rep, le plan propose la marche d'en dessous (`Modele.marcheDEnDessous`),
« Pas une rep à ta dernière séance. », Ajouter / Pas maintenant. Après une proposition, elle ne revient qu'au bout de `PAS_ESCALIER` (4) séances de plus à 0.
Fait : `faits.essaiAZero` ; décision : `plan.js` `marcheDuDessous` ; carte : `Moteur.carteDessousAZero`. Aucune règle de plus.

**Générateur** : sans historique de tractions, le tirage vertical commence par la poulie, puis la machine (comme en Forme, 02/12) ; des tractions faites
repassent devant (tri par historique). Aucune supposition selon le sexe.
