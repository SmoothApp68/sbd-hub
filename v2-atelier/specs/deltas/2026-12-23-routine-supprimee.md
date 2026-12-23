# Une routine supprimée, une routine juste enregistrée (ROU-1, ROU-3)

Complète : ECRAN-SAISIE-V1.md

**Une séance ne reste jamais sur le téléphone parce que sa routine n'existe plus.** La base dit déjà ce que vaut une routine supprimée :
une séance devient « sans routine » (`sessions_routine_fk`, ON DELETE SET NULL), un choix de la semaine part avec elle
(`semaine_choix_routine_id_fkey`, ON DELETE CASCADE). Un envoi qui arrive après la suppression reçoit le même sort : `Attente.envoyer`
renvoie la séance avec `routine_id` à `null`, `Attente.apresEchec` retire le choix. La clé est reconnue à son nom (`routineDisparue`) ;
tout autre refus 23503 reste un refus. Les envois déjà refusés pour cette raison repartent à l'ouverture (`Attente.reparerRefusResolus`).
Aucune migration : la file est le seul chemin d'écriture d'une séance.

**Ce que la base vient d'écrire se voit tout de suite.** Toute écriture d'une routine entre dans la mémoire et dans la copie du téléphone
avant la relecture, qui peut échouer ou pendre : `adopterLaRoutineEcrite` (la routine rendue par la base : créée, modifiée, dupliquée),
`adopterDesChamps` (l'ordre, le nom du dossier), `oublierLaRoutine` (supprimée ici, ou trouvée absente). Un nouvel écrivain de routines
appelle l'une des trois.

Tests : `tests/unit/v2-routine-supprimee.test.js`, `tests/unit/v2-file-409.test.js`, banc `routines-ecran` ([41]).
