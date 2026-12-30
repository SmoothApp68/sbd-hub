---
paths:
  - "v2/js/insolites.js"
  - "v2/js/insolites-textes.js"
  - "tests/unit/v2-insolites-ecrans.test.js"
  - "tests/unit/v2-insolites.test.js"
  - "v2-atelier/specs/deltas/2026-12-24-succes-insolites.md"
---

# Les succès insolites : ce qui ne change pas

(24/12/2026, `v2-atelier/specs/deltas/2026-12-24-succes-insolites.md`.)

1. **Zéro point.** Ni XP, ni niveau, ni « Collectionneur », ni cadre : `Jeu.etatDuJeu` n'en sait rien.
2. **Une seule blague par récap**, la plus rare d'abord (`ORDRE`). Les autres se retournent dans la collection.
3. **Gagné reste gagné.** Une ligne s'écrit une fois ; corriger, supprimer, renommer un exercice ou voyager ne reprend rien.
4. **On part de zéro à la sortie.** Un import ou une correction ne gagne rien. « En tout » compte tout l'historique, mais tombe au geste suivant. Deux exceptions, posées déjà lues :
   les heures et les titres.
5. **Un secret ne donne jamais sa réponse** : ni sa condition, ni la date où il a déjà été fait, ni son nom dans la page.
6. **Le matériel range, il ne cache jamais** : ce qu'il ne permet pas passe à la fin, replié, hors du compte. Fait quand même, il est gagné.
7. **Le coach ne lit rien d'ici, et rien d'ici ne lit le coach** : ni plan, ni consigne, ni pari.
8. **Rien qui pousse à faire plus long, plus lourd ou plus souvent.** La prochaine marche d'heures ne se montre jamais, ni en chiffre ni en jauge. Aucune notification.
9. **On rit de la situation, jamais de la personne.** Ni masculin ni féminin. Deux versions quand « la salle » serait faux (`Profil.enSalle`).
10. **Personne d'autre ne voit la collection.** Les amis lisent le titre porté, rien d'autre.
11. **Un nouvel insolite** = un texte, une règle, une place dans `ORDRE`, un cas gagné et un cas refusé. Une blague neuve se valide avec Aurélien.

Un titre ne se compte qu'avec tout l'historique, vérifié auprès de la base : un passé qui manque donne trop de médailles, et un titre écrit ne se reprend pas.

Tests : `tests/unit/v2-insolites.test.js`, `tests/unit/v2-insolites-ecrans.test.js` ; au navigateur, la section `insolites`.
