Complète : MOTEUR-PROGRESSION-V2.md (et corrige `2026-12-25-ta-priorite.md`, « un programme refait l'arrête de lui-même »)

# « Ta priorité » : les séances réécrites sortent du journal (25/12/2026, R130-5)

- Cause : le journal désigne une séance par son identifiant. « Changer le format de ma semaine » réécrit les séances sous le même identifiant : « Arrêter » aurait changé des séances neuves. Et des séances d'un ancien programme, encore en service, gardaient la priorité en cours.
- Règle : une séance réécrite entière par le coach sort du journal au moment où elle est écrite (`Priorite.sansLesSeances`, une par une : une coupure au milieu garde le journal des autres). Une séance en trop, rangée dans « Anciennes séances », en sort aussi : le journal ne suit pas une séance qui quitte le programme. Un programme refait le vide en entier, à sa première séance créée.
- Dit AVANT, sur « Avant / après » et sur l'aperçu : la priorité reste cochée, son suivi et « Arrêter » quittent Programme ; pour les tractions, comment les mettre dans les nouvelles séances.
- Quand plus aucune priorité ne court après ce geste, `ta_priorite.fin` prend le jour : le point des 8 semaines recompte à partir de là. Une réponse qui ne porte que `fin` ne dit ni « oui » ni « tard ».
- Un muscle coché est déjà servi par la construction : rien ne s'ajoute une seconde fois. Un « non » et un « Pas maintenant » restent.
- Un changement à la main n'est pas une réécriture : le journal reste, `defaire` laisse ce que la personne a changé.
- Pas fait : un journal écrit dès la création du programme (livraison suivante).
