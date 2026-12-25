# « Ta priorité », le suivi : l'essai, les descentes, le point des 8 semaines (25/12/2026)

Complète : MOTEUR-PROGRESSION-V2.md, ECRAN-SAISIE-V1.md.

Suite de `2026-12-25-ta-priorite.md`. Maquette validée par Aurélien le 25/12, puis tour de table. Les nombres (28 jours, 4 séances, 2 × 3, 8 semaines) sont des pratiques de coachs ou des conventions, jamais prouvés.

## L'essai
- `Priorite.prochainEssai` (pur) dit le nombre visé (ce qu'elle fait plus une), le premier jour possible et les séances qui manquent. Quatre semaines depuis le début, depuis le dernier essai, et depuis que son nombre a bougé ; quatre séances du chemin au moins.
- Jamais : à 65 ans et plus, en carnet, en semaine allégée ou de mesure, en reprise, ni après une coupure sans séance refaite, ni à six d'affilée.
- En séance : une bande au-dessus de la première série, « Essayer » ou « Pas aujourd'hui » (reproposé une fois à la séance suivante, puis dans quatre semaines). Posé : la première série vise une rep de plus, « Annuler » le retire. Les autres séries ne changent pas.
- Partie de zéro, débutant, but Forme : la séance n'a pas de tractions, la bande est sur l'aide (« Une traction sans aide avant de commencer ? ») et ajoute une série de tractions devant elle, pour ce jour-là. Elle ne se propose jamais pour la routine : la carte « Ta priorité » le fait.
- C'est une question posée à la personne : sa série n'écrit aucun pari. Les autres gardent le leur.
- Donnée : trois gestes de séance, `essai_priorite` (`vise`), `essai_priorite_annule`, `essai_priorite_refus`. Le dernier fait foi (`Priorite.essaiDeLaSeance`). Aucune colonne.
- La page « Ta priorité » dit quand vient le prochain.

- À 0 rep, rien n'est « fait pour la première fois » (`Modele.travailPasse`) : ni record, ni marche franchie dans la semaine, et la vraie première fois reste à venir. Vaut pour tout exercice.

## Après un essai raté
À la place du coach sur l'accueil : « Ton essai de 2 d'affilée : 1 pour l'instant. Le coach te propose d'ajouter des descentes lentes, une fois par semaine. » « Voir ce que ça change » ouvre l'avant / après ; rien ne change sans oui. `Priorite.descentes` : 2 × 3, dans la dernière séance du chemin, après les tractions, jamais au milieu d'un superset, dans la durée déclarée. Un ajout au même journal : « Arrêter » le défait. Pas pour les protégés ni si les descentes sont déjà là. Le nombre lu est le meilleur DEPUIS l'essai : réussi plus tard un jour ordinaire, la carte se tait. Laissée, la carte revient seulement après un autre essai raté (`ta_priorite.descentes`, le jour de l'essai répondu).

## Le point des 8 semaines
- Les semaines sont celles de `Point.dernier` : des semaines où une séance du chemin (ou du muscle) a été faite ; une coupure fait repartir le compte. Aucune séance : aucun bilan.
- Une seule carte, même place, juste avant la piste ; trois jours d'affichage, puis sur la page. « Continuer vers 3 », « Changer », « Arrêter ».
- Tractions : le nombre d'affilée, contre celui du départ ou du dernier point ; si le nombre n'a pas bougé, l'aide qui a baissé. Muscle : combien de ses exercices avancent (`Point.relire`) et ses séries par semaine.
- Six d'affilée : le point vient tout de suite, une fois, et dit que c'est le bout du chemin.
- « Continuer » note `ta_priorite.point` (`{ le, n }`) ou `ta_priorite_muscles.<muscle>.point` ; rien d'autre n'est tenu à jour.

## Pas encore là
Les figures. Changer l'exercice d'aide après deux essais ratés.
