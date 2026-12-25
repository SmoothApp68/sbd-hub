# Les montagnes de la randonnée du film

Fabrique `v2/annee/sommet-<cle>.webp` (l'image, la même pour tout le monde) et `v2/annee/sommets.js` (le chemin). À relancer seulement pour ajouter ou refaire une montagne.

Dans un dossier de travail à part : `pip install bpy numpy scipy pillow`, copier ces fichiers, puis pour chaque clé de `sommets.py` `python montagne.py <cle> 83 26`, et à la fin
`python poser.py <dépôt>/v2/annee`.

- `sommets.py` : où est la montagne, d'où on la regarde, sa hauteur (la même que `SOMMETS` de `v2/js/annee-film.js`).
- `lire.py` : le relief, téléchargé en tuiles ouvertes ; `scene.py` et `montagne.py` : l'image ; `route.py` : le chemin, par où le relief est le plus doux.
- La mer est à 7,5 % et le sommet à 69 % de la hauteur d'une page 1080 × 1920, pour toutes : `MER` et `CIME` dans `v2/annee/escale-montagne.js`.
