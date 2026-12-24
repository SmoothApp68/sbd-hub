# « Tes médailles » : où elles tombent

Complète : BILANS-V1.md · 2026-12-23-une-seule-medaille.md

**Pourquoi.** Aurélien, 23/12/2026 : « dire dans quoi on a le plus de médailles… genre, t'es un bourrin ». Maquette validée le 24/12/2026.

**Le bloc.** Dans Progression, sous « Records ». L'année en cours (la précédente tant que la nouvelle n'a aucune médaille ; pas de bloc sans médaille) :
le total, ce qui domine, puis quatre types, trois exercices, trois groupes. Un seul compte, `faits.repartitionDesMedailles` ; le choix des lignes est
`faits.medaillesDuSommaire`, la phrase `Modele.typeQuiDomine`. L'écran ne compte et ne décide rien.

**Quand il se tait.** Moins de 10 médailles : ni phrase, ni exercices, ni groupes, seulement les types. Un second type à moins de 10 % du premier : pas de
phrase. Ces deux seuils sont des conventions, pas des règles prouvées.

**Les mots.** UNE table, `Modele.DITS_DES_TYPES` (un surnom et une phrase par type, sans genre), à lire aussi par le film de l'année et les titres.

**Ce que ça ne dit pas.** Un point fort ou un point faible : un groupe travaillé avec plus d'exercices gagne plus de médailles.

Tests : `tests/unit/v2-ou-tombent-les-medailles.test.js`.

**Sans ralentir l'écran.** Progression se peint d'abord ; le bloc se calcule et se pose juste après.
