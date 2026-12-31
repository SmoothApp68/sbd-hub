# Le récap de groupe dit ce que pèse le total (31/12/2026)

Complète : SOCIAL-V1.md

Maquette validée par Aurélien le 31/12.

- Sous les tuiles, en gris : « À vous deux, 26,5 t soulevées : à peu près une baleine grise. » De « À vous deux » à « À vous six » : le nombre de personnes qui ont soulevé du poids. Moins de deux, ou moins d'une tonne : rien.
- Une seule source, `Bilan.phraseComparaison`, celle du récap personnel. Le tirage se fait sur la date de création du groupe : tout le monde lit le même objet, en direct comme dans le récap figé. Jamais la séance, qui diffère par personne.
- Un récap figé sans `detail` garde l'affichage d'avant.
- Sept objets plus lourds entrent dans la table (ECRAN-SAISIE §7 septies.4 bis) : char Leclerc 57 t, locomotive diesel 70, navette spatiale à vide 78, Concorde à vide 79, baleine bleue 100, Airbus A330 à vide 120,
  Boeing 747 à vide 170. Le plafond passe de 50 à 200 t. Le récap personnel ne change pas sous 47,5 t ; au-dessus, l'objet peut changer.

Tests : `tests/unit/v2-recap-groupe.test.js`, `tests/unit/v2-recap-fin.test.js`.
