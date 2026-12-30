# « Qu'est-ce qui t'a arrêté ? » sous une série ratée de loin

Complète : MOTEUR-PROGRESSION-V2.md (§9.39, §9.14 ter, §9.42), ECRAN-SAISIE.

Maquette validée par Aurélien le 26/12/2026 (« Oui, code-la »). Le cas du débutant : choix du coordinateur, réversible, à lui redire.

**Constat.** Une série ratée de loin a plusieurs causes, et le coach n'en lisait qu'une : la charge. Il baissait pareil quand la personne avait été interrompue. La ligne passait en vert,
comme une série réussie, et la phrase disait « vise 1 en réserve, entre 7 et 9 ».

## Quand le coach demande

Série de travail, ratée de loin sous sa zone (`ZONES[].loin`, le seuil qui juge déjà une charge ; `rateDeLoin`), et rien ne dit pourquoi : ni effort noté, ni repos court au chrono. Une seule fois
par exercice, jamais sous la dernière série, jamais au poids du corps ni là où le coach se tait. Les réponses prennent la place des propositions. Sans réponse, la suite est celle d'avant.

| Réponse | La suite | Ce qui s'écrit |
|---|---|---|
| Je n'avais plus de force | la baisse d'une série à fond (cas L) | 0 en réserve sur la série, comme la case d'effort |
| Pas assez récupéré (pas sous la première série) | un repos court : même charge, « Repos : +1 min » ; ratée encore, elle baisse | la réponse |
| Mon geste se dégradait | la même baisse, avec « Voir le geste » | la réponse ; l'effort reste vide (0 en réserve bloquerait la montée d'après) |
| On m'a interrompu | rien ne change | la réponse ; la série ne juge plus la charge |

La réponse est un geste de la séance, `rate_cause` (`{ slug, rang, serie, reps, cause }`), sans colonne neuve. Sans `cause`, elle est retirée (« Changer ma réponse », tant qu'aucune charge n'est
prise). Elle vaut pour la série telle qu'elle était : reps corrigées, plus de réponse.

## Une série interrompue

Elle reste dans l'historique, le volume et les records. Elle ne juge pas la charge : une lecture (`Moteur.avecLesCauses`, `estInterrompue`), suivie par la consigne et la suite
(`groupesQuiJugent`), la séance en cours, la porte du cran, la forme du jour et le compte des paris. Ce n'est pas `sans_coach` : l'exercice garde sa consigne.

## Le débutant

Un petit raté ne demande toujours rien. Loin sous la zone, le coach demande ; « plus de force » (ou 0 en réserve noté) et « geste » allègent tout de suite. Sans réponse, rien ne change.
Statut : pratique de coachs (« sauf si le geste casse ou si la barre remonte à peine »), le seuil est une convention.

## Les mots et la couleur

« vise 7 à 9 reps, garde 1 rep sous le pied » ; « Repos : +1 min » ; « Une série légère d'abord ». Une série faite sous la cible du coach, à la charge demandée, est grise claire et cochée
(`l.sousCible`, écrit par le plan) ; le vert dit que toutes les reps y sont.

## Retiré

Le bouton « Dégressive » sous une série ratée (I238) : on n'ajoute pas de travail à quelqu'un qui vient de rater. Il reste dans le menu du type de série.

Plus tard : la même question au poids du corps.

Tests : `tests/unit/v2-ce-qui-t-a-arrete.test.js`, banc `rate-236`.
