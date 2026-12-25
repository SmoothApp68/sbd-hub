# Le film finit sur sa fin

Complète : BILANS-V1.md · BILANS-V2-DELTA-BROUILLON.md · deltas/2026-12-24-film-de-l-annee.md (remplace « se jouent après le film (« Voir la suite ») »)

Retour d'Aurélien du 24/12/2026, film vu sur son téléphone : après le film, « Voir la suite » menait à l'ancien écran du Winter Arc, sans 3D ni son.
Le film finit donc sur sa phrase, avec deux boutons : « Partager » et « Revoir ». Rien ne se perd :

| Ce qui suivait le film | Où ça se lit |
|---|---|
| Le résultat du Winter Arc | Dans sa carte de Progression : « 137,5 kg × 3 → 137,5 kg × 4 » pour chaque mouvement qui a monté ; les autres gardent leur départ, sans un mot |
| « Ton corps », et tout ce que le film ne montre pas (le cardio, chaque chiffre) | Progression › Rétrospectives › « Ton année en détail » : les écrans de l'année, comme avant le film |

- L'arrivée est `faits.clotureDeWinterArc`, la même que l'écran du Winter Arc : aucun second calcul, rien n'est stocké. La carte vit jusqu'au 31 janvier ; en janvier elle dit les
  dates du contrat (« du 10 au 31 déc. 2026 »), car une série de janvier ne compte pas (`Modele.depuisOuPlage`, lue aussi par l'écran).
- « Ton année en détail » ne se pose que si « Ton année » joue un film (`Annee.aUnFilm`) : sinon « Ton année » ouvre déjà ces écrans. Il se demande quand la
  personne ouvre les rétrospectives, jamais avant : lire une année prend du temps sur un téléphone.

Tests : `tests/unit/v2-film-fin-et-detail.test.js`, banc `tests/banc/film-annee.js`.
