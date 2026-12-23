# « Combien de tractions fais-tu d’affilée ? »

Complète : QUESTIONNAIRE-COACH-V2.md

Décision d'Aurélien du 23/12/2026 (« Oui, on demande »). Recherche et trois contradicteurs : `recherche/poids-du-corps/` (règle R8).

**Avant.** Seule la Calisthénie demandait le nombre de tractions. Pour les autres buts, le coach partait toujours de la poulie, même pour qui en
fait dix ; à la maison avec une barre, il écrivait des tractions complètes à qui n'en tient aucune.

**La question.** Un écran facultatif, `tractions`, juste après le choix du programme (et dans « Refaire mon programme »), pour tous les buts sauf la
Calisthénie, qui la pose déjà. Elle ne s'affiche pas quand elle ne changerait rien : des tractions sans aide déjà faites dans l'historique, ou pas de
barre. Elle écrit la même colonne, `profiles.depart_calisthenie.tractions` ; aucune migration.

**La règle** (`Generateur.tirageDeLaPersonne`, un seul lecteur : le gabarit, le remplissage et « Je n'en veux pas »).

| Réponse | Le tirage vertical du programme |
|---|---|
| 3 ou plus (une traction avec les 2 en réserve d'une série lourde) | les tractions d'abord, puis la poulie à une autre séance |
| 0 à 2 | la poulie, puis les tractions avec une aide à une autre séance (machine, sinon élastique) ; à la maison sans élastique, des négatives |
| 0 à 2, « tractions » en priorité | l'aide d'abord, avec la série de plus de la priorité |
| 0 à 2, 65 ans et plus | la poulie et la machine d'abord |
| sans réponse | comme avant |

L'historique passe toujours devant. De 3 à 5, les séries sont courtes et le coach propose de finir en version plus facile (delta
`2026-12-23-poids-du-corps`). Le débutant à 3 séances garde le même tirage aux deux séances qui en ont un (décision du 16/12 : les gros mouvements
reviennent à l'identique) : la poulie seule ; « Une marche de plus » propose l'assistée après 8 semaines.

**Les négatives** : 3 à 5 reps pour tous les buts (`Modele.REPS_D_UNE_NEGATIVE`), au lieu des bornes du but (jusqu'à 12 ou 15).

**Ce qui est prouvé, ce qui ne l'est pas.** Aucune étude trouvée ne compare la poulie, l'aide et les négatives chez le débutant, ni une séance contre deux.
Mélanger poulie et aide est une pratique de coachs ; le seuil de 3 est une convention. Le programme dit ce que la réponse a changé
(`Generateur.phraseDesTractions`), sans promettre de date.

Test : `tests/unit/v2-combien-de-tractions.test.js`.
