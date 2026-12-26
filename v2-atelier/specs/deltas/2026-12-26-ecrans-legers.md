# Des écrans plus légers : la séance, Programme, l'accueil (26/12/2026)

Complète : ECRAN-SAISIE-V1.md

Demande d'Aurélien, le 26/12 : trop de choses ajoutées ; « beau, fluide, pas trop saturé, qu'il reste de la place, que ça fasse pas trop dur à lire ».
Maquette avant / après validée le même jour (« Oui, les trois écrans »). Aucune décision du coach ne change, aucune charge, aucune série.

## La séance

| Avant | Maintenant |
|---|---|
| « Mon premier pari » sous la consigne | dans « Pourquoi ? » (`rendreFeuillePourquoi`, `premierPari`) |
| la phrase grise du calcul sous « Si ça passe… » | dans « Pourquoi ? », où elle était déjà (`x.tete.tue`, `calculAuPourquoi`) |
| l'étiquette « AUJOURD'HUI » | plus dessinée, toujours lue par un lecteur d'écran ; « ESSAI 2 » et « TA CHARGE » restent |
| la boîte « Consigne » | une phrase sans cadre, « Consigne : » en gris devant ; deux lignes, entière au toucher |
| la chauffe : bandeau et bouton plein | une ligne, « Ajouter » et « Non merci » en texte de 48 px |
| deux « Terminer » pleins | un seul : en bas tant qu'il reste une série, en haut quand tout est coché (`Seance.toutEstCoche`) |

La phrase grise ne part que si elle n'est QUE le calcul de « Si ça passe ». Une charge reposée ou tenue après un raté, un cran choisi, des séries retirées, une décharge, une montée
restent sous les yeux, comme les lignes de séries, la dernière fois, les coches, la phrase des sécurités et la bulle « Si ça passe ». Les autres cartes du coach ne changent pas.

La consigne n'est plus repliée à la première série validée : elle ne prend qu'une ligne. La note d'une autre fois garde son titre daté et se replie toujours.

## Programme

- « Parler au coach » monte dans la tête, au même endroit que sur l'accueil : une fonction, un bouton.
- Une rangée dit « 6 exercices · environ 58 min » (`Moteur.texteDureeEnCarte`) ; le nombre de séries et d'où vient la durée se lisent dans la routine ouverte.
- Les noms d'exercices : deux lignes pour la prochaine séance, une pour les autres. « Démarrer » des autres routines n'a plus de cadre.
- « Le coach relit ce dossier » n'a plus de cadre.

## L'accueil

- Plus de cadre autour des flèches et des deux réponses de la carte du coach, plus de traits autour du résumé ; les trois chiffres sur une ligne.
- Une carte à plusieurs réponses de même poids (`au-choix`) garde ses contours : elle se lit comme un choix.
- « environ 58 min », sans « (estimation) ». Une séance passée ne dit plus « et 4 autres exercices » : « 6 exercices » est écrit juste au-dessus.

Règle pour la suite : `.claude/rules/ecrans-legers.md`. Test : `tests/unit/v2-ecrans-legers.test.js`.
