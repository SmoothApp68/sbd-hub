# Le jour du retour, la charge monte moins vite (02/01/2027)

Complète : MOTEUR-PROGRESSION-V2.md (après `2026-12-30-reprise-declaree.md`, dont il remplace la fin du point 3).

**Décision** (Aurélien, 02/01/2027, carte « Oui, monter moins vite ce jour-là »). Qui répond « Non, en pause depuis 3 mois ou plus » part d'une charge facile et fait moins de séries. Mais après
« 6 à 9 » ou « 10 ou + », la recherche ordinaire sautait de 25 % ou plus : 70 kg × 10, « 6 à 9 », puis 87,5. Sur 80 personnes inventées, 68 de ces secondes séries sur 100 étaient ratées (79 après « 10 ou + »).

## La règle
La première fois de l'exercice chez qui reprend (`o.retour`), `Moteur.monteeDuRetour` borne chaque montée de la séance :

| Réponse après la série | Montée au plus |
|---|---|
| « 3 à 5 » ou moins, les reps faites | rien, la charge se garde (30/12, inchangé) |
| « 6 à 9 » ; reps au-dessus de la zone ; sans réponse | +10 % |
| « 10 ou + » | +20 % |

- On prend le dernier cran du matériel qui tient dedans. Aucun : la charge se garde, et la raison dit « pour ton retour ». Après « 3 à 5 », la phrase validée le 30/12 ne change pas.
- La montée ordinaire reste si elle est déjà plus petite. Un lest garde son plafond à lui, corps compris ; une machine faite sans disque n'a pas de pourcentage.
- La fois d'après, la recherche ordinaire reprend. Rien ne change sans la réponse, avec un carnet, ni pour le nombre de séries.

**Étaler les séries : écarté**, avec ou sans carnet. Une série de plus par séance ne change presque rien (3 séries donnent déjà 2 puis 3) ; deux semaines réduites coûtent un quart des séries et déplacent le pic.

## Ce qui est sourcé, ce qui ne l'est pas
*Coachs* : au retour, loin de l'échec. *Convention* : 10 et 20 %, un calcul (laisser environ 2 reps). Aucun essai trouvé ne compare. Une simulation montre la règle, pas un corps ; la séance d'après reste
aussi dure qu'avant. Mesures et sources : `coach-direct/retour-etale-02-01/CONSTAT.md` (fichiers du projet).

Invariant : I73, étendu (jamais plus de +20 % ce jour-là). Test : `tests/unit/v2-reprise-declaree.test.js`, mutations `mutations-reprise-declaree.json`.
