# L'app rouverte un autre jour

Complète : ECRAN-SAISIE-V1.md

Une app installée reste en mémoire plusieurs jours. Rouverte le lendemain sans rechargement, elle montrait encore le jour où l'écran avait été dessiné : un lundi matin, l'accueil et « Volume par muscle » affichaient la semaine d'avant sous le nom de « cette semaine ».

- **La semaine en cours ne se garde plus, elle se lit** : `lundiAffiche` ne retient qu'une semaine CHOISIE ; `null` vaut « la semaine en cours », lue par `lundiALEcran`, écrite par `poserLaSemaine` seulement.
- **Au retour au premier plan**, si le jour civil a changé depuis le dernier dessin (`jourDessine`, posé par `montrer`), `suivreLeJour` redessine l'écran par sa route, comme un rechargement. Jamais une séance en cours, un éditeur, le questionnaire, une relecture, ni sous une feuille ouverte ou un champ touché (`ECRANS_A_REDESSINER`).
- Une séance à cheval sur minuit reste UNE séance, datée de son début.
- Tests : `tests/unit/v2-app-rouverte-un-autre-jour.test.js`, section `minuit` du banc de séance (`[MI]`).
