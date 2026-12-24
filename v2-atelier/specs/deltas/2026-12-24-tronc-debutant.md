# Le débutant refait les mêmes mouvements, de 2 à 6 séances

Complète : MOTEUR-PROGRESSION-V2.md

Maquette validée par Aurélien le 24/12/2026 (audit-sortie/tronc-debutant). La règle de Q19 (17/12, à 3 séances) vaut à tous les nombres de séances,
par le même mécanisme (la clé de tronc, 4e élément d'une place) et sur ce qui revenait déjà : à 2 séances la jambe et le développé couché ; à 4, 5 et 6
la jambe, le couché, le rowing, le tirage vertical et les petits exercices présents deux fois. Aucune place ajoutée ni retirée : sans priorité, les séries par
muscle sont les mêmes (avec une priorité, le partage peut bouger). Un exercice déjà fait passe toujours devant (la place « jambes » reste un mouvement, pas la presse).
Un mouvement sans matériel ne fige rien : sans machine, chaque séance garde ses propres candidats.

Test : `tests/unit/v2-debutant-tronc-commun.test.js`.

## « Je n'en veux pas » change l'exercice partout où il revient

Les places du tronc commun qui portent le même exercice sont liées (`lien: 'tronc:<clé>'`, posé par `Generateur.generer`, lu par `lieesDe` comme les barres liées) :
refuser l'exercice dans une séance le remplace dans toutes les séances où il revient. Le défaut existait déjà à 3 séances. Test : `tests/unit/v2-tronc-refus.test.js`.


- Réunion avec la Forme qui revient : une place à identité reprend l’exercice même au poids du corps (séance 3 = séance 1) ; le tronc du débutant peut changer de trois rangs (exception écrite dans le test).
- Une priorité servie en fin de construction (repère bas) ne se dit pas « rien ajouté ».
- « Les séries par muscle sont les mêmes » ne vaut qu’en salle complète (ailleurs elles bougent d’une série ou deux) ; en maison minimale, Force et Force et muscle changent aussi à 5 ou 6 séances.
