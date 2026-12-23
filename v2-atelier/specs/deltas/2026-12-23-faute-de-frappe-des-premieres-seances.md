# Une faute de frappe des premières séances n'est plus crue

Complète : ECRAN-SAISIE-V1.md « La question de vraisemblance »

**Le défaut.** Avant trois séances d'un exercice, aucune charge n'était comparée à rien. Vie simulée : curl 16 kg × 8, puis 160 tapé pour 16. Pas de question, et le coach part de 160 pendant 13 séances (144, 104, 132, 124…).

**Pourquoi c'était muet.** Les seuils ordinaires (+15 %, −35 %) supposent des habitudes. Pendant la recherche de charge, un saut franc est normal : ils auraient posé des questions pour rien.

**La règle.** Avant trois séances, seul l'absurde se demande, dans les deux sens, avec les mêmes textes et les mêmes boutons :

| Tapé | Comparé à | Question |
|---|---|---|
| plus de 3 fois la charge | la plus lourde déjà faite (séances d'avant et séance en cours) | « 160 kg ? Ton meilleur ici : 16 kg. » |
| moins du tiers | la consigne, sinon la série d'avant | « 8 kg ? Ta série d'avant : 80 kg. » |

Les écarts en kilos de la règle d'origine restent (plus de 10 kg ; 4 kg sur la paire d'haltères). Une seule fonction, `faits.vraisemblanceDeLaSerie`, un facteur nommé, `FACTEUR_ABSURDE`.

**D'où vient le 3.** Une convention, vérifiée sur près de 3 000 vraies séries des trois premières séances : un saut jusqu'à trois fois se voit (20 → 60 kg), au-delà il en reste trois en tout. Vers le bas, aucune sous le tiers. Un chiffre en trop fait dix fois.

**Limite.** La toute première série d'un exercice n'a rien à quoi se comparer. Si elle est fausse vers le haut, la question vient à la suivante, dans l'autre sens.

Test : `tests/unit/v2-vraisemblance.test.js`.
