# L'app dit ce qu'elle construit

Complète : MOTEUR-PROGRESSION-V2.md

23/12/2026, relecture du soir. Une même cause : une phrase, un nom ou une fourchette était écrit sans lire ce que le programme ou la consigne contient.

## Le programme

- **L'aperçu dit toutes ses phrases** : `Construction.annonces` rend deux listes. `devant` : un choix de la personne qui n'a pas pu être suivi (le nombre
  de séances, une priorité, un exercice en plus, « À fond ») ou un muscle sous le repère bas. `explique` : le reste, sous « Comment il est construit ». Avant, une chaîne de « ou » : la première phrase cachait « Ta semaine compte 4 séances ».
- **Un exercice en plus absent se dit** : `faits.isolations`, avec sa cause (`temps` : le générateur l'avait posé ; `materiel` : jamais trouvé). L'écran du
  questionnaire annonce des séries DE PLUS (« jusqu'à 8 séries de plus par semaine »), ce que la case ajoute : avec une priorité, le total du muscle est plus haut.
- **L'accent d'une séance** (`nomAvecAccent`) demande aussi qu'aucun autre grand groupe n'ait plus de séries dans cette séance (mollets et abdos ne comptent pas).
- **Les tractions** : « pas encore » se périme quand l'historique montre des tractions sans aide (`tractionsDites`) ; la liste de la personne passe avant la
  préférence pour l'élastique à la maison.

## La calisthénie

- **Jamais une barre chargée** pour remplacer une place, quel que soit le matériel.
- **La poussée sans barres parallèles** : les pompes pike (`marcheDePousseeHaute`), à qui tient des pompes complètes ; sinon des haltères s'il y en a, sinon rien de plus : les pompes
  de la semaine restent (aucune pompe pike n'est donnée à qui part des genoux). Zéro dip ne prouve pas des barres parallèles.
- **Le drapeau** : sa base « pousser » (pompes pike) prend la place de poussée (`pousseeDeLaBase`, lue sur `LIENS_DE_FIGURES`, aucune figure nommée) ;
  `phraseDeLaBase` ne cite que ce que les séances contiennent.
- **Une priorité servie au poids du corps** garde la barre de traction du matériel déclaré : pas de relevé suspendu sans barre.

## Le poids du corps

- `Moteur.fourchetteDeReps(consigne)` : UNE fourchette, lue par l'étiquette et par la puce de l'en-tête (« 6-8 reps » au-dessus de « 4 à 12 reps »).
- Une série à 0 rep reste hors du niveau, mais la séance n'est plus « propre » : pas de rep de plus après 2, 2, 0, 2.

## « Comment ton coach décide »

L'exemple prend un exercice que le matériel permet (barre, machine, haltères), sinon des reps ; hors barre, la zone est celle que le programme donne hors barre.
En « Juste un carnet », la page dit que le coach se tait. Le jour sans, quand il ne suit pas les séances d'au-dessus, s'annonce comme un autre exemple.
Au-dessus de la zone se dit « au-dessus de ta zone », jamais « le haut de ta zone ».

Test : `tests/unit/v2-relecture-programme-du-soir.test.js`, `v2-comment-decide`, `v2-accent-des-seances`.
