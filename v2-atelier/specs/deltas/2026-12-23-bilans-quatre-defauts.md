# Les bilans : quatre défauts avant le 1er janvier

Complète : BILANS-V1.md

- **L'écran des tonnes de l'année se dessine pour chaque objet de l'échelle.** Une variable jamais déclarée faisait tomber la scène du parking (voitures, autocars) : entre 60 et 137 t, et pour une partie des petits totaux, l'app disait « 3D indisponible sur cet appareil » à un téléphone qui allait très bien. Le banc `bilan-annee.js` joue maintenant les huit objets (`THBilans.ECHELLE`), et `v2-variables-declarees.test.js` lit tous les scripts servis.
- **La légende dit le nombre du bilan.** Seize objets au plus sont dessinés ; le texte, lui, dit « ≈ 21 Boeing 747 » quand il en faut 21, comme la plaque.
- **Le bloc du mois (Progression) sans tonnes ni reps** (gainage, marche du fermier) dit le muscle le plus travaillé (« Le plus travaillé : Abdominaux ») ; un mois de cardio seul dit sa durée (« 40 min de cardio »). « Aucune série de travail » ne reste que pour un mois où il n'y a rien de tout cela. Toujours aucun nombre de séries.
- **L'annonce d'un bilan prêt suit le jour** : cherchée après la synchronisation, puis au retour au premier plan un autre jour (`jourDesAnnonces`, `annoncerLesBilans`, appelée par `suivreLeJour`). L'app laissée ouverte la nuit du 31 décembre annonce donc l'année dès qu'on la reprend, sans rechargement. Jamais pendant une séance, sous une feuille ou un champ : au retour suivant.
