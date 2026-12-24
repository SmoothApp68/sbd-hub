# La séance de retour d'une reprise se relit une seule fois

Complète : MOTEUR-PROGRESSION-V2.md §9.9 (la reprise en marches) ; suite de `2026-12-23-une-relecture-une-fois.md`.

**Défaut** (vie simulée 31015 : débutant en Force, 70 ans, 5 séances par semaine, une pause de six semaines puis « Oui » à « On repart en douceur ? ») : après la reprise, le calcul du plan ralentit
à chaque séance, jusqu'à 2 secondes sur un ordinateur.

**Cause.** `episodeEnMarches` rejoue la consigne de la séance de retour (la dose, la charge d'avant et la visée viennent d'elle seule). Toute consigne d'une séance d'après la demande, le compteur rejoue la
consigne de CHAQUE séance, et chacune remonte dix séances : la même consigne se recalculait des centaines de fois. La mémoire des relectures n'y pouvait rien : cette consigne n'y passait pas, et la mémoire
repartait de zéro à chaque séance rejouée. Le défaut date de la reprise en marches (#1173) ; à données égales, le code d'avant la #1253 est aussi lent.

**Correction.** `consigneDuRetour` passe par la mémoire des relectures (`relueUneFois`), et cette mémoire vit le temps du calcul d'un profil (`avecDebutant`) au lieu d'une seule `consignePour` : le compteur
partage les siennes. Avec deux « Oui » dans l'année (#1257), la copie marquée d'une séance de reprise est la même le temps du calcul (`seanceDeReprise`) : sans cela, la seconde reprise ne reconnaissait pas la
première. Une option qui ne s'écrit pas en texte (fonction, `Map`, `Set`) ne passe jamais par la mémoire (`optionsDites`). La clé contient tout ce dont le résultat dépend : les séances d'avant le retour, l'instant, les options, prudent ou non. Aucune règle, aucune phrase, aucune profondeur ne change.

| Séries lues par une consigne, 65 séances dont 40 après la reprise | sans reprise | avec, avant | avec, après |
|---|---|---|---|
| débutant en Force | 149 843 | 545 737 | 174 961 |
| les autres profils | 20 260 | 29 535 | 23 113 |

Les douze consignes les plus lentes de la vie 31015 : 7,6 s en tout avant, 2,7 s après, résultats identiques. Plus de 43 000 historiques tirés au hasard (une ou deux pauses, « Oui », 0 rep, ratés de peu) : consignes, phrases et
compteurs identiques, caractère pour caractère.

Test : `tests/unit/v2-relecture-lineaire.test.js` ; mutations : `tests/banc/mutations-relecture.json`.
