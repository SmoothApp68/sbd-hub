Complète : ECRAN-SAISIE-V2.md

# La fin de séance et l'éditeur, quand tout ne se passe pas bien (30/12/2026)

**Le téléphone plein à « Enregistrer la séance ».** La file des photos et des vidéos a UN lecteur et UNE écriture (`lireLesMedias`, `rangerLesMedias`,
`sortirLesMedias`) : le magasin `medias`, et en mémoire ce que le disque a refusé (`mediasSansPlace`). Un média en mémoire part dès qu'il y a du réseau
et retente sa place à chaque envoi.

- Une photo a son identifiant dès qu'elle est prise. La page de fin en garde la copie tant que `medias` ne l'a pas : rien ne l'efface avant.
- L'app rouverte range dans `medias` la page d'une séance FINIE, sous le même identifiant : une photo déjà en ligne n'est pas envoyée deux fois.
- Le toast de fin ne prévient que si la photo n'est QUE dans l'app ouverte : « Séance enregistrée. Ta photo n'est pas encore partie : ne ferme pas l'app. »
  Il redevient ordinaire quand elle est gardée ou partie. La séance pas gardée passe devant (« Sauvegarde impossible sur cet appareil »).

**L'éditeur de routine.** Ce qui part à « Enregistrer » est une copie : la personne peut continuer à écrire pendant l'envoi.
`Routines.suiteDeLEnvoi` dit s'il reste quelque chose ; si oui, l'éditeur reste ouvert, avec « Enregistrer », et la suite repart de la version
envoyée (jamais de la routine relue : un exercice ajouté ailleurs se lirait comme retiré ici). Partie sur un autre écran, la personne n'est pas ramenée.
« Annuler » dans « Ranger » écrit aussi l'ordre rendu.

**Une séance terminée**, rouverte par « Modifier », n'est jamais « encore ouverte » (`Seance.finOubliee`).

Tests : `tests/unit/v2-fin-et-editeur.test.js`, `v2-une-porte-pour-quitter`, banc `tests/banc/fin-et-editeur.js`.
