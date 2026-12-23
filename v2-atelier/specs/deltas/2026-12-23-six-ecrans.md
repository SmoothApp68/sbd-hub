# Six écrans revus sur maquette : Programme vide, semaine passée, détail d'une séance, carnet du poids, réorganiser, petit écran

Complète : ECRAN-SAISIE-V1.md, ECRAN-PROFIL-V1.md

- **Programme, sans aucune routine** : avant la première séance, « Construis-moi un programme » est premier (`departSansSeance`, app.js). Qui a choisi « Je crée mes routines moi-même » garde « Créer une routine » en premier. Si le bandeau du questionnaire ou du programme à créer est ouvert, il porte déjà ce geste : la liste ne le répète pas. « Retrouver mes séances » et « depuis une séance passée » attendent une séance. « Nouvelle routine », en haut, attend une première routine.
- **Une semaine passée ou à venir** : la séance du jour, la carte du coach et les cartes à faire se retirent (`#vue-liste.autre-semaine`) ; elles reviennent avec « Cette semaine ».
- **Le détail d'une séance passée** : les exercices, puis les muscles. La liste ne dit que les muscles travaillés, le choix Homme / Femme n'y est plus (il vit sur « Volume par muscle »).
- **Le bonhomme des muscles** : le haut de l'échelle nomme sa partie (« Épaules : 13 séries »). Le dessin réunit les trois deltoïdes, et le haut du dos avec le grand dorsal : sans le nom, l'échelle contredisait la liste, qui les compte un par un. Sans choix fait sur l'appareil, la silhouette suit le sexe du profil.
- **Le carnet du poids** : « Peser » ouvre la feuille de pesée du Profil, même sans aucune pesée.
- **Réorganiser** : flèches et poignée de 44 px. Deux sorties seulement, dans le pied : « Annuler » et « Enregistrer ». Dans la séance, « ⌄ », « Terminé » et « Ajouter un exercice » se retirent le temps du mode. Le retour du téléphone sort si rien n'a bougé ; sinon il dit que l'ordre n'est pas enregistré, et un second retour l'abandonne.
- **Moins de 340 px de large** (petit téléphone, ou texte agrandi) : l'étiquette de zone passe sous le nom de l'exercice, qui ne se coupe plus au milieu d'un mot.

Test : `tests/unit/v2-six-ecrans.test.js`, `tests/unit/v2-barre-seance.test.js`, bancs `[46]`, `[barre]`, `[54-1]`.
