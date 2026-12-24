# Les reps au poids du corps : des bornes, la première série décide

Complète : MOTEUR-PROGRESSION-V2.md (§9.17, §9.17 bis, §9.35, §17.2 bis).

**Décision d'Aurélien, 23/12/2026**, après recherche (coachs et science) et relecture à froid. Le corps est une charge qui ne bouge pas : une
fourchette étroite (6 à 8, 9 à 12) n'y a pas de sens. Aucune étude trouvée sur ce cas précis : ces nombres sont des repères de coachs, et le
« Pourquoi » le dit.

## Les bornes

`Modele.specialiteDe(but).repsDuCorps` (la fiche du but, jamais un nom de but dans la logique) :

| But | bas | haut | plafond |
|---|---|---|---|
| Muscle, Les deux, sans but | 4 | 12 | 30 |
| Force | 3 | 8 | 12 |
| Calisthénie | 4 | 8 | 12 |
| Forme | 4 | 15 | 30 |

Au-delà du plafond, la ligne dit « 12 reps, pas plus » et la phrase dit de s'arrêter là, sans annoncer de réserve : « autant que tu peux, jusqu'à 12,
avec 1 en réserve » ne peut pas être vrai pour qui en tient 24.

Une zone choisie par la personne déplace le haut (`seuilDeMarche`, jamais sous 8). Sous `bas`, une version plus facile ; à `haut`, une plus dure
(la marche suivante, le lest). Entre les deux, le nombre d'une ligne vient de la dernière fois, série par série (7, 6, 5) : un repère. **Depuis le 24/12/2026
le titre le dit, « 7 reps ou plus »** (deltas/2026-12-24-au-poids-du-corps-dire-quoi-viser.md), et non plus les bornes.

## La première série décide

Niveau = reps de la première série + réserve notée − réserve demandée (réserve non notée = réserve demandée). Les séries suivantes baissent
toujours un peu : elles ne jugent plus rien. Deux séances de suite dans les deux sens ; en Franc, une seule pour monter (décision 149).
Tout de suite quand la réponse est nette : au haut avec 3 ou plus en réserve, ou 0 à 2 reps sans marge. Une coupure remet le compte à zéro.
La question « Il t'en restait combien ? » suit donc la première série, y compris la toute première fois.

## Le petit max

Première série et sa réserve ≤ `bas` + 1. Par série : la moitié du max, 1 au moins ; une rep de plus après deux séances propres, sauf si elle a
raté depuis moins de 28 jours. La carte « finir en version plus facile » garde 2 séries dures puis passe la suite sur la marche d'en dessous
(`Seance.finirEnPlusFacile`) ; protégé ou en reprise, la version plus facile prend toute la place. Après une proposition, elle attend 4 séances
de plus. Débutant, 65 ans et plus, Forme : aucun nombre donné, une rep de moins romprait leurs 2 en réserve.

## Ce qui ne change pas

0 rep (§9.35), la version lestée, les aides (machine, élastique), les tenues en secondes, la décharge et le repli gardent leurs règles.

## Pas fait, exprès

Baisser d'office le nombre de séries d'un petit max sans version plus facile ; limiter à un exercice en petit max par séance.

Code : `consigneDuCorps`, `corpsDe`, `hautDeLaMarche` (`moteur.js`). Test : `tests/unit/v2-poids-du-corps-bornes.test.js`.

**En séance et à la fin.** La dernière fois est un repère, donc rien ne la compare à une cible : le coach ne réagit que si la première série passe sous le bas des bornes (hors petit max), jamais sur les suivantes ; le constat dit ce qui est fait (« Aujourd'hui : Poids du corps × 7, 6, 5. »), sans « Pas encore » ni « Cible faite » ; l'annonce dit la ligne de la prochaine fois (« 7 reps ou plus ») (`suiteLignes.auCorps`, relues par I164).
