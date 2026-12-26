# Le grand dorsal entier dans « Comment faire » — 26/12/2026

Complète : ECRAN-SAISIE-V1.md §7 quindecies

**Le défaut.** Dans le corps 3D, le grand dorsal était coupé net à l'horizontale, au milieu du dos (115 cm du sol). Le vrai muscle
descend le long du flanc jusqu'au-dessus du bassin. Tractions, tirages et rowings n'allumaient donc que la moitié du muscle.

**La règle.** Le grand dorsal du corps va de l'aisselle au-dessus du bassin, des deux côtés, et laisse voir au milieu les muscles du
bas du dos. Seul ce muscle change : les autres, les poses et la table des muscles de l'app restent les mêmes.

- La partie ajoutée est modelée à la main d'après l'anatomie (`v2-atelier/animations/fabrique/prolonger-grand-dorsal.js`), pas tirée
  d'un nouveau modèle. Même licence que le corps (Z-Anatomy, CC BY-SA 4.0).
- Les petites images (`v2/widget/`, `v2/vignettes/`) sont refaites pour les 58 exercices où la différence se voit.
- Poids : 78 Ko de plus dans le fichier du corps (4 %), avant compression.

Test : `tests/unit/v2-mouvement.test.js`.
