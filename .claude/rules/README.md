# Les règles permanentes : un fichier par sujet, et l'index

**Avant de toucher un sujet de l'index, ou d'en proposer un changement, ouvre sa fiche.** Une fiche se charge aussi toute seule quand tu lis un fichier de
son `paths:`, mais pas sur une recherche (`grep`), ni toujours sur un morceau de `v2/js/app.js`, lu pour tout : l'index est le chemin sûr.

- Une règle neuve est un fichier neuf ici, `sujet.md` (sans accent ni espace) : quelques lignes, la règle, la fonction qui la porte, le test qui la garde,
  et le delta de spec qui l'explique. Le détail va dans `v2-atelier/specs/deltas/`. Jamais une puce dans `CLAUDE.md`.
- Elle commence par `paths:` : le module qui la porte, son test, son delta. `app.js` seulement si la règle vaut pour toute écriture dans ce fichier.
  Puis sa ligne dans l'index, **à sa place dans l'alphabet** (jamais à la fin : deux PR s'y heurteraient).
- Sans `paths:`, elle se charge à chaque session : seulement si elle sert avant même d'ouvrir un fichier. La taille de ce qui se charge toujours est plafonnée.

Garde : `tests/unit/un-fichier-par-sujet.test.js`.

## L'index

- `a-fond-et-reprise-au-depart` : une série « à fond », la question de la reprise posée au départ d'une séance
- `accord-pour-les-mesures` : le poids, la masse grasse, une mensuration : l'accord, « Pas maintenant », le retrait
- `accueil-une-place` : une carte de l'accueil, son rang, son retour (`CARTES`)
- `android-et-widget` : le widget, les raccourcis de l'icône, le repos sur l'écran verrouillé
- `annuler-une-reponse` : un « Annuler » sous une carte, `cartes_semaine`
- `app-rouverte-un-autre-jour` : la semaine affichée, un écran à redessiner au retour dans l'app
- `autre-machine` : une autre salle, `sets.autre_machine`, tout nouveau calcul qui compare des kilos
- `autre-sport` : le sport principal, le renfort, une séance décalée
- `bancs-a-tour-de-role` : ajouter un banc à `tout.js`, un « page.click: Timeout »
- `bancs-un-seul-passage` : une PR qui change un banc : ce qui se rejoue vingt fois, `repeter.js`
- `barre-a-4-onglets` : les onglets, leurs ids, leurs URL
- `bilans` : le bilan du mois ou de l'année, « Ton corps », le Winter Arc
- `bloc-tenable` : un gros cran de machine, « ce saut est-il tenable ? »
- `calisthenie-semaine` : la semaine d'un programme de calisthénie
- `ce-que-dit-le-pourquoi` : le nombre de séries expliqué, une séance non lue, une consigne de geste
- `charge-nouvelle` : la charge monte : sur quelles séries, quand revenir (`monteeDe`)
- `chauffes` : la montée de chauffe : sa règle d'aujourd'hui
- `chauffes-et-duree` : la durée d'une séance, « peu de temps », la mobilité refusée, l'origine des chauffes
- `compte-et-file-d-envoi` : l'état du compte, la file d'envoi, une synchronisation, une erreur de la base
- `compter-volume-et-charge` : le volume, les 8 groupes, la charge réelle, le lest, la force affichée, le bonhomme
- `coquille-une-version` : la coquille, une mise à jour pendant l'ouverture, « Réessayer »
- `creation-de-programme` : construire un programme, servir une priorité, couper, ordonner
- `decharge-hors-progression` : juger une progression autour d'une décharge
- `detresse-dite-autrement` : une phrase de détresse, un numéro d'aide
- `disques-de-la-salle` : supposer ou lister des disques
- `dossier-suivi` : « quel est ton programme ? », le dossier que le coach suit
- `ecran-verrouille` : la carte du repos Android, un fichier partagé vers l'app
- `ecrans-legers` : tout écran neuf ou retouché
- `effort-sur-le-bloc` : la réserve qui baisse au fil d'un bloc
- `etirements` : un étirement, « Tu t'étires »
- `exercices-a-un-bras` : un exercice à un bras ou à une jambe : le poids noté, les reps, un côté
- `exercices-selon-le-profil` : un exercice que le coach choisit d'office
- `fiche-des-machines` : la fiche d'une machine, son modèle, son réglage, « Ça ne va pas »
- `film-de-l-annee` : le film de l'année et celui du Winter Arc
- `fin-de-seance-du-jour` : « Modifier ma routine ? » en fin de séance, « Machine prise »
- `generateur-par-but` : le programme en Force, Forme, calisthénie, les supersets, les exercices en plus
- `gestes-en-seance` : remplacer, un imprévu, sans coach, essayer la marche, la tête d'un exercice, les tours
- `habitudes` : ce que le coach retient d'une habitude, une carte refusée
- `halteres-de-la-salle` : les haltères présents dans la salle
- `inscription-en-blocs` : l'inscription, une question qu'on peut passer
- `inscription-voie-tot` : le questionnaire de qui a déjà des séances, l'écran des jours
- `insolites` : un succès insolite, un titre
- `je-tente-mon-max` : un essai de max choisi par la personne
- `jeu-et-social` : le fil de semaines, la guilde, Découvrir, les notifications, la vidéo de séance
- `journal-des-seances` : tout « oui » du coach qui change les séances, « Arrêter »
- `juger-une-seance` : un raté, un 0 rep, un jour sans, un blocage, un gros cran
- `le-compte-est-toujours-le-meme` : une fonction d'`app.js` qui attend puis écrit (`encoreLui`)
- `le-passe-dit-vrai` : une phrase du coach sur le passé (« la dernière fois »)
- `limite-de-temps` : « C'est mon maximum », ce que le coach retire pour tenir la durée
- `mesure-force-du-moment` : la semaine de mesure, proposer un max
- `mon-exercice` : un exercice ajouté par la personne, le nom d'un exercice venu de quelqu'un d'autre, « Remplacer »
- `mots-et-nombres` : écrire un poids, une date, un mois, un nombre en lettres, une reco
- `muscle-up-deux-colonnes` : l'échelle du muscle-up, l'étape d'une figure
- `niveau-et-debutant` : débutant, ancienneté, cycles, la carte « Changer un accessoire »
- `notifications-android` : les notifications reçues par l'app Android sans Chrome, un appareil = un chemin
- `onglet-filmer` : la page d'essai « Filmer », la caméra
- `ou-ca-lache` : « Où ça lâche ? » et l'exercice à l'essai
- `parler-au-coach` : le chat, ce qui part à l'IA, ce qui n'y part jamais
- `partage-et-invitations` : une image partagée, un lien d'invitation, créer un compte
- `phrase-qui-n-arrete-rien` : une phrase du plan qui peut tomber en panne
- `poids-du-corps` : les reps au poids du corps, passer à plus dur
- `point-des-huit-semaines` : le point des 8 semaines
- `pouls-en-direct` : le pouls, une montre
- `pourquoi-en-courbe` : la feuille « Pourquoi ? », une raison neuve
- `premier-essai` : la première charge d'un débutant
- `premiere-ouverture` : ce qu'on voit pendant le chargement, l'ordre des scripts
- `prochaine-seance` : quelle séance vient ensuite, le tour (`laSeanceDuJour`)
- `questions-a-reposer` : une question ajoutée au questionnaire
- `quitter-un-compte` : garder quelque chose sur le téléphone, quitter, supprimer
- `recap-souvenir` : le récap de fin de séance
- `recherche-de-charge` : le calage : trouver la charge, la réserve fine, la recherche rouverte
- `record-a-la-validation` : la médaille à la place de la coche, la ligne sous une série validée
- `records-et-paris` : un record, une médaille, le journal, une prévision du coach (jamais « pari »)
- `reculs` : les séries plus légères après la grosse série
- `refaire-mon-programme` : « Refaire mon programme », l'aperçu avant « Créer ce programme », les lettres des séries
- `repos-conseille` : le repos court, le repos conseillé, le minuteur
- `reprise-declaree` : qui reprend sans carnet, « Tu t'entraînes en ce moment ? »
- `reprise-des-figures` : la reprise d'une figure après un arrêt
- `reprise-des-quatre-semaines` : la reprise des charges après un arrêt
- `reserve-zones-prudence` : la réserve visée, les zones de reps, le plafond de saut, 65 ans, « Me ménager », la dégressive
- `rien-d-ecrit-ne-disparait` : un brouillon de routine, fermer une feuille avec une saisie
- `seance-jamais-faite` : des muscles sans série parce qu'une séance n'est pas faite
- `seance-legere` : la barre de repos, la phrase sous le grand chiffre, le chrono d'une tenue
- `seance-proposee` : « Le coach te propose une séance »
- `securites-au-couche` : les sécurités, la première fois sur une barre
- `semaine-de-decharge` : la semaine allégée, prévue ou demandée
- `semaine-et-equilibres` : les équilibres, la routine qui apprend, où va un exercice ajouté
- `serie-qui-debloque` : la série ajoutée quand un exercice cale
- `service-worker` : le service worker, l'estampage, la minification : les quatre vérifications
- `ta-priorite` : « Ma priorité » : muscle, barre, figure
- `tenue-max-espacee` : la tenue max d'une figure
- `tirage-vertical` : tractions ou poulie dans un programme
- `un-geste-va-jusqu-au-bout` : une écriture au serveur hors de la file, une fenêtre qui lit seulement, une création en plusieurs envois
- `verifier-vite` : lancer un banc, une mutation, la CI, ajouter une section
- `voir-le-geste` : la 3D et l'image du geste, un mouvement neuf
- `zone-demandee-ce-jour-la` : ranger une séance passée dans sa zone
