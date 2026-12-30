# Le gros chiffre pendant les séries plus légères

Complète : MOTEUR-PROGRESSION-V2.md (§9.13 bis, §9.28), ECRAN-SAISIE-V1.md et REGISTRE-INVARIANTS.md (I328)

Choix d'Aurélien le 30/12/2026, sur image (« A. La barre à charger, expliquée »). Aucune charge, aucune visée ne change.

**Avant.** 140 kg × 5 fait, le gros chiffre passait à « ≈ 122,5 kg × 4 » sans un mot. On ne savait plus si sa charge avait baissé.

**La règle.** Pendant les séries plus légères (`x.demande.nature === 'legere'`), le gros chiffre reste la barre à charger maintenant, sans « ≈ », et une ligne dit pourquoi il a baissé :
« Série plus légère, après tes 140 kg × 5. » (`x.demande.legere`, écrite par `Moteur.phraseDeLaSerieLegere`).

- Les chiffres sont ceux de la série lourde telle qu'elle a été FAITE, la plus lourde s'il y en a plusieurs. Sautée, à 0 rep ou sans kilos : « Série plus légère. »
- Elle prend la place des autres phrases de la tête (compteur, « Pendant ce temps », phrase du « ≈ »), déjà lues avant la série lourde. Les boutons restent.
- Que ces charges soient estimées se dit toujours dans la carte « Pourquoi ces charges ? » et à chaque ligne.
- Écarté : garder 140 kg en grand. De loin on lit le plus gros chiffre, on rechargerait la barre à 140.

**I328** vérifie aussi que cette ligne est là quand la prochaine série est plus légère, seulement là, et qu'elle dit une série lourde faite.

Tests : `tests/unit/v2-une-seule-consigne.test.js`. Mutations : `tests/banc/mutations-gros-chiffre-series-legeres.json`.
