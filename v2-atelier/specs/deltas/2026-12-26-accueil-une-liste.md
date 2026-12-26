# L'accueil : les cartes dans une seule liste

Complète : ECRAN-PROFIL-V1.md (« Navigation PR 1 »)

Demande d'Aurélien (26/12/2026) : « on met pas de pansement, on revoit la règle ». Suit le delta du 24/12, « une place sur l'accueil ».

- **Le défaut** : la place du 24/12 avait cinq sortes de cartes, elle en a quatorze. Leur ordre était la position de chaque `if` dans `app.js` ; le commentaire en citait sept.
- **La liste** : `THAccueil.CARTES` (`accueil.js`, module pur) tient l'ordre et la famille de chaque carte ; `THAccueil.choisir` dit laquelle vient. `cartesDeLAccueil` (`app.js`) dit ce
  que chaque carte a à dire. La règle et le tableau : `.claude/rules/accueil-une-place.md`.
- **Résultat égal** : aucun rang, aucune condition, aucun texte ne change. Prouvé en jouant l'ancienne et la nouvelle fonction sur les 16 384 combinaisons de cartes prêtes, avec ou sans
  note, place déjà servie ou non, en séance ou non (131 072 cas) : même carte, mêmes lectures dans le même ordre, mêmes gestes.
- **Ensuite**, validé par Aurélien le 26/12 (« Go oui »), dans une seconde livraison : une carte par jour sauf la reprise ; ignorée 3 jours, elle laisse passer la suivante ; une seule carte
  pour créer un programme ; « lequel de tes programmes ? » tout devant ; « Noté… Annuler » tombe au changement de jour.

Tests : `v2-accueil-une-place`, `v2-reprise-des-figures`, `v2-reprise-en-douceur`, `v2-inscription-en-blocs`.
