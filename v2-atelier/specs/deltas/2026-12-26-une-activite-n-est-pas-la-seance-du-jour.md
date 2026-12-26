# Une activité n'est pas la séance du jour (26/12/2026)

Complète : ECRAN-SAISIE-V1.md

Un yoga, un football ou une marche notés le matin faisaient dire à l'accueil que la séance du jour était faite : « Prochaine séance » au lieu d'« Aujourd'hui », et plus de
« ta prochaine séance » dans « Séance libre » (rejoué à l'écran, banc `accueil-en-cours`, [AE]). Cause : « une séance a commencé aujourd'hui » lisait toutes les séances.

1. UNE notion, `faits.seancesDEntrainement` : toutes les séances, sauf ce qu'on SAIT être autre chose, une séance libre dont aucune série n'est de la force ni une figure
   (sport, cours, cardio seul, étirements). La séance d'une routine en est toujours une. Commencée, ou séries pas lues : elle compte, comme avant.
2. Ses lecteurs : la séance du jour (accueil, « Séance libre », planning décalé, question de la semaine, widget), la semaine du programme (`semaineDuProgramme` : la
   récupération, « Annuler » un choix de la semaine, la séance proposée), et ce qui demande si la personne s'est déjà entraînée (« Ta première séance », le questionnaire,
   le départ de Programme).
3. Ne changent pas : l'historique, « Ta semaine », le jeu, les bilans, la carte de la veille (un sport intense reste lu). `debutsDesSeances` reste plus stricte
   (séances terminées, séries de travail) ; les deux lisent la même définition de l'entraînement.

Test : `tests/unit/v2-activite-du-jour.test.js`.
