# « Demander au coach » : la même porte que le chat

Complète : ECRAN-SAISIE-V1.md

La question libre du « Pourquoi » partait telle quelle dès qu'aucun motif sensible n'était reconnu : un prénom, un métier, un numéro partaient à l'IA, et
restaient 30 jours dans `assistant_questions`. Elle passe maintenant par `Parler.epurerQuestion`, qui recompose la question comme le chat.

| Ce qui part | D'où ça vient |
|---|---|
| le vocabulaire du chat (`epurer`) | inchangé |
| les mots que le coach vient d'écrire | le contexte, déjà envoyé avec la question : rien n'est recopié |
| une question toute prête | telle quelle : la personne n'y a rien écrit |
| une charge, un temps, des reps | seulement s'ils sont dans la consigne |
| un petit nombre seul, jusqu'à 20 (« et pas 6 ») | des reps ou des séries |
| toute autre charge | « une autre charge » : un poids tapé ne se distingue pas d'une charge |
| un âge, une taille, un taux, un numéro | jamais |

Une remarque sur le poids ou le corps est retirée, le reste de la question part, et l'écran le dit (`TEXTES.gabaritEcarte`). Rien à garder : la réponse est
locale, comme avant. L'écran montre toujours la question tapée. La fonction `demander-coach` ne change pas : ses filtres relisent ce qui arrive.

**Limites** : la question perd ses accents et ses mots inconnus ; « pourquoi pas 140 ? » reçoit une réponse sur « une autre charge ». Une question sans aucun mot
d'entraînement (« explique ») reste refusée, comme avant. La réponse du vrai modèle à ces questions recomposées se vérifie en ligne.

Test : `tests/unit/v2-demander-epure.test.js`, banc `[DC160]`.
