# La question de la reprise, avant la séance

Complète : MOTEUR-PROGRESSION-V2.md (« la reprise dès quatre semaines », delta 2026-12-23-reprise-des-quatre-semaines). Fil « Coacher en temps réel, série après série », 27/12/2026.

## Le défaut

« On repart en douceur ? » ne se posait que sur l'accueil. Qui touchait « Démarrer » sans la voir, ou passait par l'onglet Programme, repartait à 100 % après 35, 49, 63 ou 77 jours d'arrêt : la même séance qu'après un « Non » que personne n'avait dit.

## La règle

La question décide des charges de la séance qui vient : elle se pose donc avant elle. `apresLaReprise` (`app.js`), au départ de toute séance coachée (routine, séance libre, « Refaire ») :

- la MÊME question que sur l'accueil (`cartesDeLAccueil` : la même reco, la même écriture), dans une feuille ; les charges d'abord, les figures ensuite ;
- la feuille a ses mots (`auDepart`, écrits par le moteur) et son dessin (`rendreRepriseAuDepart`), décidés avec le designer : la personne est debout dans la salle. Une réponse par ligne, en grand ; pleine seulement si le coach la conseille (« Oui, en douceur ») ; le conseil se déplie (« Conseillé : oui. Pourquoi ? ») ; la feuille des figures porte le nom de la figure et aucune réponse pleine, puisque rien n'est conseillé ;
- répondre démarre la séance ; « Ne pas démarrer » (ou toucher à côté, ou le retour du téléphone) ne démarre rien, garde les réponses déjà données, et la question revient au départ suivant ;
- « Non, comme d'habitude » est respecté : rien ne change, et la question ne revient pas pour cette coupure ;
- ni pour une activité (course, vélo), ni pour des étirements : aucune charge à décider.

« Démarrer » touché dès l'ouverture : la lecture du serveur a 1,5 s pour finir (`DELAI_AVANT_COMMENCER`), et seulement s'il y a peut-être une question. Sans réseau, la question se lit sur ce que le téléphone sait.

Abandonné : supposer « Oui » sans réponse. Le coach propose, la personne décide (Q64), et un « Oui » déduit après coup changeait la lecture de séances déjà faites.

Tests : `tests/unit/v2-reprise-au-depart.test.js` ; à l'écran, `tests/banc/reprise-ecran.js`, J et K.
