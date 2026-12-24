# Les essais guidés : la charge en grand, une fin qui dit où on en est

Complète : MOTEUR-PROGRESSION-V2.md (§9.21, §9.42, deltas du 18, du 22 et du 23/12/2026) et ECRAN-SAISIE-V1.md.

Maquette validée par Aurélien le 24/12/2026. AUCUNE CHARGE NE CHANGE : le calcul de la recherche est celui d'avant, c'est l'écran qui ne le
disait pas. Les essais SONT les séries prévues ; tant que la charge n'est pas trouvée, rien ne s'appelle échauffement.

| Où en est la personne | Le titre |
|---|---|
| Une série à faire | « Essai 2 : 27,5 kg × 10 » |
| Dernière série faite, effort pas noté | « Ta dernière série : 37,5 kg × 10 » |
| Trouvée | « Ta charge : 42,5 kg × 10 » |
| Pas trouvée | « Pas encore ta charge » + la carte |
| La barre vide est trop lourde | « La barre est trop lourde pour l'instant » + la carte |

- UNE lecture de l'issue, `Moteur.issueDuCalage` (`trouvee`, `inconnue`, `pas_encore`) ; les mots viennent de `Moteur.libellesCalage`.
- « La prochaine fois, je pars de X » est la charge de la vraie consigne de la séance d'après (`entrees.suites`), jamais un second calcul.
- **« Un essai de plus »** (`x.calage.essaiPropose`) : une fois par exercice, jamais à qui manque de temps (`tempsCompte`), jamais après 0 rep.
  Le geste `essai_de_plus` ajoute une série à la séance ; la routine ne change pas. « M'arrêter là » : `essai_refus`.
- **La barre trop lourde** (`x.calage.barrePropose`), tant qu'il reste une série : « Prendre des haltères » (le premier exercice aux haltères
  dans l'ordre de « Remplacer », rien s'il n'y en a pas), « Une barre plus légère de ma salle » (Ma salle), « Garder cette barre »
  (`barre_gardee`).
- Une réponse dans « Ma salle », donnée pendant la séance, change le plan tout de suite : le mémo du plan suit toute la salle (il ne suivait
  que le plus petit disque) et l'écran de séance se redessine.
- Une série tenue à la barre vide, puis une série ratée par fatigue : « Ta charge », jamais « trop lourde ».
- Retiré : la proposition de ranger les premiers essais en échauffement après coup (delta du 15/12/2026).

Tests : `tests/unit/v2-essais-guides.test.js`, `tests/banc/essais-guides.js` (360 et 390 px).
