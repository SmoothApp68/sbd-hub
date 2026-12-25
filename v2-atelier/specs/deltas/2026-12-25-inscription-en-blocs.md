# L'inscription en trois blocs (25/12/2026)

Complète : QUESTIONNAIRE-COACH-V2.md (remplace le « parcours court », §8 n° 1 et ses deltas), ECRAN-PROFIL-V1.md.

**Décision** (Aurélien, 24/12/2026, maquette validée) : ce que l'app doit savoir ne se passe pas ; le reste se passe par groupe, d'une seule touche.

| Bloc | Écrans | Se passe ? |
|---|---|---|
| 1. L'essentiel | Tu viens pour quoi ? · Toi (homme ou femme, date de naissance) · Depuis combien de temps ? (et l'import) | non ; « Ne pas le dire » et « Ne pas la donner » sont des réponses |
| 2. Ton programme | Où ? · Combien de jours, combien de temps ? (Calisthénie : « Où tu en es » avant ; après un import : « Ce que je sais » et le chemin) | « Passer cette partie » |
| 3. Sur mesure | Ton programme est prêt · priorités et réglages, selon le but | « Voir ton programme » |

« Juste un carnet » : le but, « Toi », puis l'accueil. Forme de la liste : `Questionnaire.blocsDInscription`, la seule.

## Où on en est

Une marque, `cartes_semaine.inscription.ou`, sans colonne : `essentiel` (posée à la création du compte), `programme`, `carnet`, `tard`. UN lecteur, `Questionnaire.ouEnEstLInscription`.

- **Seul un compte neuf est tenu au bloc 1.** Sans marque (tous les comptes d'avant), rien ne s'ouvre seul : la carte « J'ai 2 questions de plus » et le bandeau suffisent.
- Chaque écran s'écrit à « Continuer ». App fermée au milieu : elle rouvre à la première question sans réponse. La mémoire « déjà vu sur ce téléphone » n'existe plus.
- Répondu sur un autre appareil : l'inscription ouverte sur une copie ancienne se referme, sauf si la personne y a touché.
- Un refus se note dans `question:sexe` et `question:naissance` : il ne se redemande pas.
- Passer le bloc 2 n'écrit RIEN dans `programme_choix` : « moi » serait une réponse que personne n'a donnée. L'accueil propose alors, à la place du coach, « Le construire » / « Plus tard » ;
  « Plus tard » retire la carte pour de bon et dit où la retrouver (l'onglet Programme). UN prédicat, `Questionnaire.programmeDeLInscription`.
  Place : après les questions ajoutées, avant « Tu veux en faire un programme ? » (`2026-12-25-seance-proposee`), dont le « oui » pose d'abord les questions passées.
- Du carnet au coach (réglage du Profil) : l'essentiel qui manque se demande avant la première charge, sinon un débutant perdrait sa prudence. Réglage changé pendant une séance : à la fin de celle-ci, jamais par-dessus
  « Séance enregistrée · Voir le récap » ni le récap.
- **Un écran qui arrive ne prend pas le toucher destiné au précédent** (0,4 s, `attendreUnNouveauToucher`) : « Continuer » touché deux fois tombait sur « Passer cette partie ».
- Le retour du téléphone fait comme « Retour ». Au premier écran, il ne fait rien.

## La durée

« C'est mon maximum » reste écrit avec la durée choisie (inchangé depuis le 01/12). Aucune durée ni aucun nombre de jours ne se devine.

## Aussi dans la même PR

- **« Refaire mon programme »** redemande l'ancienneté, le but et le lieu quand ils manquent.
- **Un objet du profil retiré en base** ne revient plus entier avec une réponse en attente : seul ce que le téléphone a changé s'ajoute (`Profil.fusionnerParCle`).
- Une question neuve s'ouvre en haut de l'écran ; la page des questions n'a plus de vide sous elle.

## Limites

La place d'une question dans un bloc est un choix de produit, pas un résultat de recherche. Vérifié à 380 et 360 px, clavier simulé par une fenêtre basse ; pas encore sur un vrai clavier.

Tests : `tests/unit/v2-inscription-en-blocs.test.js`, `v2-questionnaire-ecran.test.js` ; au navigateur, `tests/banc/inscription-ecran.js`.
