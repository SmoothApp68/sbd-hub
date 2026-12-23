# Les sécurités au couché

Complète : MOTEUR-PROGRESSION-V2.md

Décision d'Aurélien (T02 Q42 C, module M14). Le danger grave en salle est la barre qui tombe sur soi, au couché, seul (Ban 2022 : un cas mortel, sécurités réglées trop bas ; données CPSC). Aucune charge ne change, aucun invariant de plus (I270 amendé).

- **UNE table**, `Modele.consigneDeSecurite` (la fiche de « un imprévu en séance ») : le couché à la barre, plat, incliné et décliné, y entre (une seule entrée, une seule `cle`). « Dans une cage, règle les sécurités juste sous ton point le plus bas, avant de t'allonger. » et « Garde les pouces autour de la barre. » : StrongLifts (Mehdi, 2024) et Barbell Logic (N. Soleyn, 2020), lus ; la source est dite en clair, et qu'aucune étude lue ne montre qu'un rappel protège. Le militaire n'y est pas : aucune source lue pour lui.
- **Trois endroits, les mêmes mots** : la feuille avant la toute première fois du mouvement (au départ de la séance, ou quand il y entre en cours de route) ; l'onglet « Comment faire » de la fiche (squat et couché) ; le rappel.
- **Le rappel** (couché seul, champ `rappel`) : une ligne au-dessus de la première série, écrite par le plan (`x.securite`, `Plan.tetesDuPlan`), seulement le jour où une charge prévue dépasse la plus lourde déjà faite sur le mouvement (`faits.chargeLaPlusLourde`, le record de la médaille, même geste et même matériel), soit environ une fois par mois. Elle part dès la première série de travail validée. Jamais en correction, ni en semaine de mesure (sa consigne le dit déjà), ni la première fois (la feuille l'a dit).
- **La tête reste à trois éléments** : le rappel prend la place du troisième, comme la ligne de puissance ; le compteur ou « Pendant ce temps » se lisent au « Pourquoi ? ».
- **Test** : `tests/unit/v2-securites-couche.test.js`.
