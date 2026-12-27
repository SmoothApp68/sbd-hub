# La table de départ au poids du corps, et deux défauts de « Remplacer »

Complète : MOTEUR-PROGRESSION-V2.md (§9.35) · QUESTIONNAIRE-COACH-V2.md (table du 31/10/2026, remplacée)

**Ce qui n'allait pas.** Sans matériel, un programme neuf donnait les mêmes versions à tout le monde : pompes au sol et piquées à un débutant, pompes aux genoux à un pratiquant de trois ans en
calisthénie. À zéro traction, il donnait des descentes seules, sans aide. En salle, un élastique passait parfois avant une charge.

**La règle** (table validée par Aurélien le 26/12/2026). Le coach choisit l'exercice comme avant. Si c'est une version au poids du corps de la table, `Generateur.departDeLaPersonne` prend, dans l'ordre :
la marche la plus haute déjà TENUE (`marches_tenues` : un essai raté ne compte pas), sinon les réponses (« Où tu en es »), sinon l'ancienneté. L'âge ne choisit pas : `Modele.pasDOffice` écarte, `Modele.RELAIS` prend la place.

| Place | Bas : moins d'un an sans réponse, ou 0 à 7 pompes | Milieu : les autres, ou 8 à 29 | Haut : 30 et plus |
|---|---|---|---|
| Pompes | mains surélevées | au sol | pieds surélevés |
| Incliné | à genoux | pieds surélevés | au sol |
| Épaules sans charge | développé à l'élastique | piquées | piquées |
| Gros mouvement de jambes (l'ancienneté seule) | squat | bulgare | bulgare |

| Calisthénie | 0 ou sans réponse | 1 à 4 | Plus |
|---|---|---|---|
| Tractions | avec aide (machine, sinon élastique), sinon descentes ; plus rowing inversé | tractions, puis l'aide | inchangé |
| Dips | avec aide, sinon descentes | inchangé | inchangé |

- La PLACE décide de la version, pas le nom choisi par le coach. Une version écartée ou déjà dans la séance laisse la suivante de la même ligne.
- En salle, une version élastique ne sort plus si un exercice chargé du même mouvement est encore possible (faisable, pas écarté, pas déjà dans la séance) ; déjà faite, elle reste.
- Forme : la planche sur le côté à la place du gainage RKC, qui garde son motif dans une routine existante.
- 65 ans et plus : la tête en bas (piquées, équilibres) et le leg curl nordique rejoignent `pasDOffice`. **Convention prudente, sans source.**
- Une marche se gagne toujours par les reps (`2026-12-26-exercices-selon-le-profil.md`) : l'ancienneté ne compte que pour le DÉPART.
- Des pompes supposées, sans réponse, n'ouvrent pas les piquées en calisthénie.

**Version plus facile après un raté** (`Modele.versionPlusFacile` seulement).
- A. Ce que l'exercice raté a déjà (tête en bas, pied surélevé) n'exclut plus sa version plus facile : à 65 ans et plus, l'équilibre au mur raté mène aux piquées pieds surélevés, le pistol raté à
  la bulgare sans charge. Cohérent avec « pas de bulgare d'office à 65 ans » : la personne faisait déjà plus dur. Monter et créer gardent `pasDOffice` strict.
- C. Hip thrust à 0 rep, chargé ou sur une jambe : sans charge à deux jambes, puis le pont. Le soulevé de terre partage son schéma, pas son mouvement : rien pour lui.

**« Remplacer ».**
- Le catalogue note les dips « aucun » matériel. Hors d'une salle, ils passent après, sauf dips déclarés ou déjà faits (`Profil.sansBarresParalleles`). Rien n'est caché, rien ne se dit à l'écran.
- L'appareil est pris : ce qui se fait sur la même barre de traction ou les mêmes barres parallèles passe après.

**Statuts.** Une aide réglable plutôt que des descentes : coachs, aucune étude trouvée ne compare. Seuils de 8 et 30 pompes, moins d'un an ou plus : conventions.

**Retiré.** `DEPART_PRUDENT`, `POMPES_SEUIL_GENOUX`, `TIRAGES_AIDES` (lu dans `RELAIS`).

**Mesuré.** 800 programmes neufs : 476 changent, aucun doublon dans une séance, aucun muscle ne perd plus de 12 % de ses séries. Un programme déjà créé ne bouge pas. Les titres du grand écart
suivent les noms de la base (« Jambe devant », « Jambes sur les côtés », v2_198).

**Reste.** À 65 ans et plus, zéro traction : la seconde place de tirage donne encore le rowing inversé pieds surélevés, trop dur (déjà en ligne avant).
