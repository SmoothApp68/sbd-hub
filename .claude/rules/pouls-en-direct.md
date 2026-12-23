# Le pouls reste sur le téléphone

Le pouls lu sur une montre (`v2/js/pouls.js`, câblé dans `app.js`) n'est JAMAIS envoyé : ni colonne, ni file, ni export, ni partage, ni IA. Il
s'affiche et se range dans SA base locale (`trainhub-pouls-<compte>`). Le coach ne le lit pas ; aucune zone, aucun verdict, aucune calorie. Toute
suppression d'une séance ou d'un compte passe par `supprimerLePouls` / `Pouls().toutEffacer`. Changer cela est une décision d'Aurélien (donnée de
santé). Détail : `v2-atelier/specs/deltas/2026-12-23-pouls-en-direct.md`. Test : `tests/unit/v2-pouls.test.js`.
