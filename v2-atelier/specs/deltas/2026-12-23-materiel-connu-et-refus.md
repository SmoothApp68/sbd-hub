# Un matériel que la base connaît, un refus qui attend l'enregistrement

Complète : ECRAN-SAISIE-V1.md

## Le matériel

`ECHELLE_DU_MATERIEL` (l'échelle du débutant, QUESTIONNAIRE-COACH-V2) nommait `smith` et `poids_du_corps` ; la base dit `machine_smith` et
`aucun`. Une clé inconnue ne cassait rien : ces exercices prenaient le rang par défaut (1, celui des haltères). L'échelle porte maintenant un rang
pour chaque valeur de `Profil.EQUIPEMENTS`. Test : `tests/unit/v2-materiel-connu.test.js` lit la source de tout `v2/js` et refuse tout matériel
inconnu, dans une comparaison, une fiche, une table ou une liste.

Ce qui bouge, comparé avant et après :

- les programmes construits : rien (3 600 profils, à 60 min, sur l'extrait du catalogue complété de 15 exercices à la Smith) ;
- « Changer d'exercice » pour un débutant : la Smith passe après les haltères, le kettlebell et le poids du corps ;
- la carte « Une marche de plus » du débutant : elle proposait, par ce défaut, de passer du développé couché machine à la Smith. Elle ne le
  propose plus. La carte mène de la machine à la charge libre (décision du 17/12/2026) et s'arrête là (`MARCHE_LA_PLUS_HAUTE`) : sans cette
  borne, la clé corrigée aurait ouvert deux propositions que personne n'a décidées, des haltères à la Smith et de la Smith à la barre.

## Le refus

« Je n'en veux pas » écrivait `profiles.exercices_ecartes` au geste : abandonner la routine ou quitter l'aperçu du programme laissait
l'exercice écarté. Le refus reste maintenant avec ce qu'il corrige (`brouillon.refus`, gardé avec le brouillon ; `construit.refus`) :

- « Enregistrer » et « Créer » l'écrivent, à la suite des écartés du profil (`champsDesRefus`) ; un enregistrement en échec n'écrit rien ;
- un exercice refusé puis gardé ou remis dans ce qu'on enregistre n'est pas écarté ;
- en attendant, l'écran ouvert le range déjà avec les écartés (`ecartesALEcran`), aucun autre écran ne le voit.

En séance, « Je n'en veux pas » n'existe pas (§7 quindecies.9) : rien à changer. « Écarter » depuis « Parler au coach » et « Reprendre » dans le
Profil sont le geste lui-même : ils écrivent tout de suite. Tests : `v2-ecartes`, `v2-programme-construit-apercu`.
