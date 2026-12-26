# Voir le geste avant de choisir un exercice — 26/12/2026

Complète : ECRAN-SAISIE-V1.md §7 quindecies

**Décision d'Aurélien (26/12/2026, maquette validée).** Dans **Programme seulement** (l'éditeur d'une routine, « Remplacer » dans l'éditeur, l'aperçu du programme construit), chaque exercice de la liste porte une petite image du geste. **Jamais de 3D pendant une séance** : le même catalogue ouvert en séance, ou pour rattacher un nom d'import, reste comme avant.

| Où l'on touche | Ce qui se passe |
|---|---|
| le nom | l'exercice est choisi, comme avant |
| la petite image | la vue du geste s'ouvre dans la même fenêtre |

- **La petite image** : 48 px, zone au doigt de 60 px, triangle seulement si le geste bouge. Elle est recadrée autour des muscles allumés (`v2/vignettes/`, 5 à 6 Ko, faite par `v2-atelier/outils/vignettes-du-geste.py`), chargée à la demande. Un geste sans mouvement montre ses muscles ; sans muscle dessiné, trois lignes de texte.
- **La vue du geste** : le nom entier, l'image aussitôt puis le mouvement qui prend sa place, ce qui travaille et ce qui aide, « Voir aussi » (le même geste sur un autre matériel, sans les exercices écartés ni ce qui n'est pas dans la salle), les étapes, et un seul bouton : « Choisir cet exercice », ou « Choisir : Haltère » quand il y a le choix du matériel.
- **Retour** (bouton ou geste d'Android) rend la liste à la même place et arrête le mouvement ; fermer la fenêtre aussi.
- **Poids** : 1,1 Mo pour le premier mouvement, une quinzaine de Ko ensuite. Quand le téléphone est en économie de données, le mouvement attend « Voir le mouvement · 1,1 Mo ». Hors ligne ou sans 3D : les muscles à plat et les étapes, sans message d'erreur.

**Pas mesuré** : la batterie et la vitesse sur un vrai téléphone.

Test : `tests/unit/v2-voir-le-geste.test.js`.
