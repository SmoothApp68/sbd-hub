# Points noirs sur une vraie carte graphique (24/12/2026)

Complète : BILANS-V1.md

Vu en ligne avec le compte test, sur la page cardio : des petits points noirs le long du tracé lumineux. Le banc ne les voit pas (carte graphique simulée).

- **Cause** : une puissance d'un nombre un peu négatif ne vaut rien, et la carte peint du noir. Au bord d'une bande, l'adoucissement prolonge la coordonnée au-delà de 1.
- **Règle** : dans un dessin de `v2/annee/`, la base d'une puissance se borne à zéro (`max(1.-a,0.)`, `clamp(…,0.,1.)`). Une base qui peut être négative exprès se met au carré par une multiplication (`carre`), jamais par `pow`. Corrigé partout où elle pouvait passer dessous : tracé, eau, route, décors, silhouette, faisceaux.
- **Test** : `tests/unit/v2-film-de-l-annee.test.js` (« aucune puissance d'un nombre… »). Le film reste fermé.
