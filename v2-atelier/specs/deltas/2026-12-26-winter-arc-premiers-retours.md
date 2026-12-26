# Le film du Winter Arc : haltères, pompes, disques de la salle

Complète : BILANS-V1.md · deltas/2026-12-24-film-du-winter-arc.md

Retours d'Aurélien du 26/12/2026, devant les films de huit personnes inventées.

- **Les haltères tiennent dans l'image.** La paire d'avant et la paire d'aujourd'hui se traversaient et sortaient du cadre. Elles s'écartent selon leur
  longueur, et la caméra recule avec leur taille : 8 kg comme 50 kg, les deux paires se voient entières sous les mots.
- **Des pompes se reconnaissent.** « C'est juste une planche par terre » : le tapis enneigé porte maintenant la trace de deux mains et de deux pointes de pied ; la
  neige saute à la dernière rep, les mains restent en givre. Le lieu du geste se lit au catalogue (`Modele.placeDuGeste`, `mains`), jamais sur un nom.
- **Les disques dessinés sont ceux de la salle**, par la source commune (`Moteur.disquesPresentsDe`), sans règle propre au film. Ce qu'elle suppose quand rien n'est
  déclaré (ni 25 ni 15) se corrige à la source, dans une autre PR : le film suivra.

Test : `tests/unit/v2-film-du-winter-arc.test.js`.

**Une barre très chargée tient dans l'image** : au-delà de trois disques larges par côté, la caméra glisse vers le bout de la barre, de la place que prennent les disques en plus (`epaisseur`,
`v2/annee/hiver.js`). Sans cela, le dernier disque d'un 300 kg sortait du cadre.
