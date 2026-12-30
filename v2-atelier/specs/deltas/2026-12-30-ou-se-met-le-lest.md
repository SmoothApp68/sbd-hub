# Où se met le lest, et six petits défauts de charge

Complète : MOTEUR-PROGRESSION-V2.md (§9.13 bis, §9.14, §9.17), ECRAN-SAISIE-V1.md et REGISTRE-INVARIANTS.md (I328)

Vus par Aurélien en séance le 29/12/2026, ou en ligne après les PR 1424, 1428 et 1430.

**Le lest.** La carte disait « Avec une ceinture ou un gilet » à seize exercices ; c'est vrai de six (tractions, dips, muscle-up). Au relevé de jambes, un poids à la taille ne charge pas ce qu'on
soulève. `Modele.lestDe(slug)` dit où se met le poids de chaque version lestée (table de données `PLACES_DU_LEST`) ; une version absente : aucun endroit n'est dit. Aux chevilles, on commence à 1 kg et
on monte de 1 kg (`EQUIPEMENT_LEST_CHEVILLE`) : le poids est au bout de la jambe, et ces bracelets vont de kilo en kilo. C'est un choix de l'app, déduit du bras de levier et de la pratique des
coachs ; aucune étude ne donne un premier poids. Une version plus dure sans matériel, juste au-dessus, est proposée avec le lest (relevé de jambes, puis pieds à la barre).

**« Pas de lest »** vaut pour tous les exercices qui se lestent à la ceinture, au gilet ou d'un disque sur le dos. Un poids propre à l'exercice (chevilles, disque sur les cuisses ou contre la poitrine)
a sa réponse à lui, dans `marche_reponses[slug]` ; aucune colonne de plus.

**« Avec tes reps en réserve »** ne se dit que si l'effort a été noté. Et la réserve se lit aussi dans la phrase courte : « Garde 1 rep en réserve. » (le titre « Autant de reps propres que tu peux » semblait
demander d'aller à fond).

**« Pourquoi ? »**
- La suite rejouée compte la séance du jour dans le rythme. Après une seule séance, 7 jours étaient supposés, la suite se lisait comme une reprise et disait « on refait pareil » quand la fin de séance
  disait « une rep de plus ».
- Plusieurs séances le même jour : le jour s'écrit une fois sous la courbe.

**Une charge plus légère proposée, pas encore prise.** La ligne garde sa charge et ne redemande pas plus que la série qu'on vient de manquer ; la phrase grise du départ se tait (I328 le vérifie).

**La barre.**
- « Les prochaines fois aussi ? » ne se demande que si une routine en service porte la barre sans ces haltères (`entrees.barres.aChanger`).
- « Repasser à la barre » : on part de la barre vide, sans demander la charge habituelle.
- « Ma salle » : « Je ne sais pas » rend le poids de la barre à 20 kg supposés ; sans réponse, aucun poids n'est allumé.

Tests : `tests/unit/v2-ou-se-met-le-lest.test.js`, `v2-pourquoi-courbe`, `v2-une-seule-consigne`, `v2-barre-trop-lourde`. Mutations : `tests/banc/mutations-ou-se-met-le-lest.json`.
