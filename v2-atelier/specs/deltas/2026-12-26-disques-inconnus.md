# Les disques qu'on ne connaît pas

Complète : MOTEUR-PROGRESSION-V2.md (§9.15.3, §10.2)

## Le défaut
- Sans réponse dans « Ma salle », l'app supposait des disques de 25 et de 15 kg. Une salle qui n'en a pas recevait une barre impossible à charger telle que dessinée, et des films avec des disques qu'elle n'a pas (Aurélien, 26/12/2026).
- La dégressive ne lisait pas les disques de la salle, seulement le plus petit : « Enlève 15 kg de chaque côté » même à qui avait dit ne pas en avoir.

## La règle
1. **Sans réponse, on ne suppose que ce qui sert** : 20, 10, 5, 2,5 et 1,25 kg posent toutes les charges de 20 à 400 kg, de 2,5 en 2,5. Un 25 ou un 15 supposé à tort rend la consigne impossible ; oublié à tort, il ne coûte qu'un disque de plus. L'ancien « plus petit disque » ne dit rien du 25 ni du 15 : absents aussi.
2. **Une seule liste** : `Moteur.disquesPresentsDe`. Le moteur reçoit la salle entière (`brancherDisquesDeLaSalle`), et la dégressive y lit les mêmes disques que la feuille « Disques », les scènes et les films.

## Ce qui change
- Les charges de travail : rien (elles ne lisent que le plus petit disque).
- La dégressive à la barre, salle inconnue : 140 kg donne 100 (un 20 de chaque côté) au lieu de 110 (un 15).
- La feuille « Disques » : 130 kg = 20 + 20 + 10 + 5 au lieu de 25 + 25 + 5.
- « Ma salle » : le 25 et le 15 sont éteints au départ, on les allume. Le texte dit ce qui est supposé, lu dans le moteur.
- Une salle déjà réglée puce par puce ne change pas.

## Source
Aucune source trouvée sur les disques des salles françaises (cherché le 26/12/2026). Le 20 et le 10 supposés présents restent une convention.

Tests : `tests/unit/v2-ma-salle-190.test.js`, `tests/banc/profil-creation.js` (190).
