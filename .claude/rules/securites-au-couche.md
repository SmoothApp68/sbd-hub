# Les sécurités au couché

**Les sécurités au couché** (23/12/2026, T02 Q42 C, specs/deltas/2026-12-23-securites-au-couche.md) : UNE table, `Modele.consigneDeSecurite` (squat, couché plat/incliné/décliné à la barre, chaque entrée avec sa source lue), lue par la feuille d'ouverture, par « Comment faire » et par le rappel ; le rappel (`x.securite`, `Plan.tetesDuPlan`) ne paraît que le jour où une charge prévue dépasse la plus lourde déjà faite (`faits.chargeLaPlusLourde`) et prend la place du troisième élément de la tête (I270). Test : `tests/unit/v2-securites-couche.test.js`.
