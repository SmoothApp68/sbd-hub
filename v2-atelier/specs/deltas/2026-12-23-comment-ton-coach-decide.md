# « Comment ton coach décide » (23/12/2026)

Complète : ECRAN-PROFIL-V1.md

Décision d'Aurélien (Q7 du cursus, maquette validée le 23/12/2026). Profil › À propos, sous « Les mots du coach ».

**La page.** Quatre séances d'exemple, à la suite : ce que la personne a fait, ce que le coach en dit, ce qu'il propose, et un mot (Monte, Reste,
Baisse). Puis quelques règles en clair et d'où elles viennent. Pour tous les buts et tous les niveaux.

**Rien n'est écrit à la main.** `v2/js/comment-decide.js` (`THDecide`) invente les séances et les fait jouer par le vrai coach
(`Moteur.consigneDExercice`, `Moteur.suiteDExercice`, `Plan.planDeSeance`), avec les réglages de la personne. Une règle change : la page change.
Ce qui vit dans le fichier : le scénario (ce qui est réussi, ce qui est raté) et les mots autour. Une règle dite ne paraît que si le moteur la joue
(« d'abord sur une seule série » se lit sur la première réponse ; le repos court est rejoué).

**L'exemple suit la personne.** La zone de reps vient de la fiche du but ; le débutant part d'une machine à 40 kg, les autres d'une barre à 80 kg ;
en calisthénie, des tractions en reps. La maquette montrait 9 à 12 reps en Muscle : la fiche dit 6 à 8 pour un gros mouvement, la page la suit.

**Limites.** Aucune vraie séance n'est lue, rien n'est enregistré. La page ne dit jamais qu'un nombre de séries suffit : elle dit qu'avec peu de
séances on en fait moins, et que plus de séries ajoute encore un peu.

Test : `tests/unit/v2-comment-decide.test.js`.
