# La prochaine séance : la première qui reste à faire dans le tour (30/12/2026)

Complète : ECRAN-SAISIE-V1.md, MOTEUR-PROGRESSION-V2.md (§9.24)

Demande d'Aurélien, maquette validée le 30/12/2026. Défaut : l'app prenait la routine placée après la dernière faite. Après A, B, C, E, D elle annonçait E, qui venait d'être faite.

**La règle.** Un tour, c'est chaque séance du dossier une fois, dans son ordre. La prochaine est la première qui reste à faire dans le tour. Toutes faites, ou un tour neuf
commencé : on repart, rien à rattraper.

| Fait (cinq séances) | Avant | Maintenant |
|---|---|---|
| A B C E D | E | A |
| A B D, puis C | E, puis D | C, puis E |
| A B C E | A | D |
| A B C E, puis A | B | B |
| B, puis A | C, puis B | A, puis C |

- `Routines.prochaineDuTour(n, faites)`, pure : chaque séance a une place (tour × n + rang) ; faite en avance ou en retard, elle prend sa place libre la plus proche.
- Une séance déjà laissée au tour d'avant ne retient plus les autres : elle revient à son rang. Le premier tour part de la première séance faite, d'où qu'elle soit dans la liste.
- **Une séance à peine commencée ne prend pas sa place** (`faits.seancesTenues`) : aucun exercice prévu n'est fini et moins de séries de travail que le premier n'en prévoyait.
  Sans `prevu` (avant le 23/12/2026), sans séries lues, ou avec « J'ai peu de temps » : elle est faite.
- **Le début de semaine**, une habitude de la règle commune (`Moteur.habitudeDesGestes`, 4 d'affilée) : la première séance d'une semaine, quand le tour n'est pas fini et que la semaine
  d'avant a eu une séance. Repartir sur la première ou faire celle qui reste (`Routines.marquesDuDebutDeSemaine`). Apprise, l'app annonce la première à chaque début de semaine.
  Une habitude de la personne : changer de programme ne l'efface pas. Elle se lit et s'efface dans « Ce que le coach a retenu ». « Juste un carnet » : elle ne joue pas.
- Inchangés : le planning décalé et la question de la semaine passent avant ; un sport principal garde sa règle (`AutreSport.seanceDuJour`, la moins récemment faite), parce que c'est
  le coach qui a pu remettre une séance à plus tard, et qu'elle doit alors revenir.

**Mesuré**, en ne lisant que ce qui précède, sur 52 séances réelles : la bonne annonce 37 fois avant, 42 avec le tour, 44 avec l'habitude. Écarté : « la moins récemment faite » (27).

**Limite connue** : refaire C juste après D (A B C D C) ouvre un tour neuf, l'app annonce A et non E.

Tests : `tests/unit/v2-prochaine-seance.test.js`, `v2-vivant-accueil`, `v2-ce-que-le-coach-a-retenu`.
