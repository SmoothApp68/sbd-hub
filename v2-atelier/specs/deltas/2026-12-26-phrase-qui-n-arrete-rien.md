# Une phrase n'arrête jamais une séance — 26/12/2026

Complète : MOTEUR-PROGRESSION-V2.md (§17.4, point 4)

**Le défaut.** Une vie inventée sur 500 ne calculait pas sa séance : `phraseGrise`, état « ta zone s'étire », lisait la charge d'une ligne vide.

**La cause.** Après une série à fond, le point 4 retire les séries de test en plus et prend l'état du calcul prudent. Quand la consigne n'avait que sa ligne haute (toute la séance à cette
charge), elle prenait l'état SANS la ligne. Trois effets, depuis le 12/10/2026 (PR 409) : le plantage (depuis le 29/10, PR 510), une phrase sans suite (« Le 9 mars : 15 kg × 7. »), et
« Ta série restée à 13 kg passera à 15 kg quand… » au-dessus de deux séries écrites à 15 kg : la série que la règle retirait revenait.

**La règle, précisée.**
1. « Les séries du calcul prudent à cette charge » comptent celles de sa ligne. S'il met toute la séance à cette charge, rien n'est en plus : l'état des reps faites reste.
2. S'il garde des séries dessous, elles prennent sa ligne, bornée comme les autres (point 3). **La charge de ces séries baisse** à celle que la phrase disait déjà.

**Mesure** (même passé figé, 35 000 consignes, avant et après) : 4 plantages, 0 après ; 313 consignes « attend » dont une série revient à la charge du dessous ; 68 gardent leurs charges et
retrouvent une phrase juste ; 1 gagne une série à une charge déjà faite (le calcul prudent y mettait toute la séance). Deux des 79 cas de référence du 11/10 retrouvent leur consigne d'origine.

**Avec la 1354** : « 112,5 kg est maintenant ta charge de travail : ta première série passe de 110 kg à 112,5 kg » remplace « 112,5 kg × 7 » dans le « Pourquoi » de son cas : l'état des reps faites, vrai ici.

**L'explication et la décision.** La consigne est une décision, sa phrase une explication. Une phrase que la règle ne sait pas rédiger manque ; les charges et la ligne jaune restent. La panne se
garde (`libelles.panne`, `x.pannes`), I26 la rapporte (`phrase_en_panne`), l'app la note au journal d'erreurs, une fois par message. Porté par `libellesSansTomber` (moteur) et `rediger` (plan :
l'en-tête, le « Pourquoi », le compteur, le constat).

Test : `tests/unit/v2-phrase-qui-n-arrete-rien.test.js`.
