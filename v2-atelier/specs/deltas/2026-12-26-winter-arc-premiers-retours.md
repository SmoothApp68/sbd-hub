# Le film du Winter Arc : haltères, pompes, disques de la salle

Complète : SPEC.md (et `2026-12-24-film-du-winter-arc.md`). Retours d'Aurélien du 26/12/2026, devant les films de huit personnes inventées.

- **Les haltères tiennent dans l'image.** La paire d'avant et la paire d'aujourd'hui se traversaient et sortaient du cadre. Elles s'écartent selon leur
  longueur, et la caméra recule avec leur taille : 8 kg comme 50 kg, les deux paires se voient entières sous les mots.
- **Des pompes se reconnaissent.** « C'est juste une planche par terre » : le tapis enneigé porte maintenant la trace de deux mains et de deux pointes de pied ; la
  neige saute à la dernière rep, les mains restent en givre. Le lieu du geste se lit au catalogue (`Modele.placeDuGeste`, `mains`), jamais sur un nom.
- **Les disques dessinés sont ceux de la salle.** Déclarés : exactement ceux-là. Rien de déclaré : ni 25 ni 15, que bien des salles n'ont pas ; toute charge se
  compose avec les autres. UNE fonction, `Moteur.disquesADessiner` (par `Profil.disquesDesScenes`), lue par le film du Winter Arc, le film de l'année et les anciens
  écrans du bilan. C'est une image : aucun calcul du coach ne la lit.

Tests : `tests/unit/v2-film-du-winter-arc.test.js`, `tests/unit/v2-bilan-annee-medailles.test.js`.
