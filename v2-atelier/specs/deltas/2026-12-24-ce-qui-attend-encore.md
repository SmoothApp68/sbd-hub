# Ce qui attend encore ne s'écrit pas seul et ne se perd pas

Complète : ECRAN-SAISIE-V1.md, ECRAN-PROFIL-V1.md

Quatre trous trouvés en relisant « Une seule porte pour quitter un compte ».

## Une correction qui attend sa question

Une série cochée à 80, corrigée en 180 : l'app demande « 180 kg ? ». Fermée avant la réponse, elle écrivait 180 à la réouverture, record compris. Une correction relue du téléphone reste une correction retenue (`correctionsRetenues`) : la séance garde la valeur validée et la question se repose. **Une seule sortie**, `reglerLaCorrection` : la question, ou l'écriture quand il n'y a rien à demander. Quitter la case, « Terminer » (l'accueil compris), « Enregistrer » et la réouverture passent tous par elle.

## La photo de la page de fin

- Choisie, elle est sur la page tout de suite (« Je prépare la photo »). « Enregistrer » touché avant la fin de la réduction la garde telle quelle dans `medias` (`a_reduire`, comme une vidéo) ; elle se réduit puis part.
- Une photo illisible se dit, sur la page ou dans le fil.
- Réduite, elle est sur le téléphone avec sa séance (`page-de-fin`) : l'app fermée la retrouve. La vidéo, plus lourde, n'y est écrite qu'à « Quitter ».

## Quitter pendant une séance

- La base n'a que les séries cochées. La séance en cours est donc gardée avec le compte : ce qui reste à faire, ce qui est tapé, les consignes figées, la page de fin. À son retour, la séance du téléphone est là : plus de « en cours sur un autre appareil ».
- La fenêtre s'ouvre et le dit : « Ta séance n'est pas terminée. »
- Terminée entre-temps sur un autre appareil : l'app le dit et propose « Voir la séance terminée » ou « La continuer ici » (`direLaSeanceTermineeAilleurs`). Sans cela, l'abandonner ici l'aurait effacée de la base.

## Un autre compte sur le téléphone

Quitter ne touche jamais à ce qui est gardé pour un autre compte : cela n'ouvre plus la fenêtre et ne fait plus son titre. Ouverte, elle le dit à part (`Quitter.pourUnAutreCompte`), parce que « Tout effacer » l'emporterait.

Tests : `tests/unit/v2-une-porte-pour-quitter.test.js`, `v2-medias-qui-attendent.test.js`.
