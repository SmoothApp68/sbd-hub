# Le bandeau de mise à jour s'empile

Complète : ECRAN-SAISIE-V1.md · ECRAN-PROFIL-V1.md

« Une nouvelle version est prête. » s'affichait par-dessus le pied de « Ranger » : « Annuler » et « Enregistrer » ne se touchaient plus, et « Recharger » perdait l'ordre choisi.

- **Une barre fixe du bas se mesure et s'empile**, toujours : onglets, repos, pied de « Ranger », toast, puis ce bandeau, au-dessus de tous. Sa hauteur (`--h-maj`) sort de `mesurerBarres`, comme les autres, et la réserve du bas de la page la compte : rien ne reste dessous en fin de défilement.
- **« Ranger » suit le doigt sur toute la page** (`Rendu.brancherReorganisation`, les trois écrans) : relâcher une rangée au-dessus d'une barre fixe compte comme un relâcher. Avant, l'écran montrait l'ordre choisi et « Enregistrer » en écrivait un autre, sans le dire.
- Quand il s'affiche ne change pas : jamais pendant une séance en cours, jamais de rechargement imposé.

Tests : `tests/unit/v2-barre-seance.test.js`, `tests/unit/v2-reorganiser.test.js`, banc `routines-ecran` (`[maj-ranger]`).
