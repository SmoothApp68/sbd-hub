# Le film net sur téléphone : ce que mesure l'essai de vitesse

Complète : BILANS-V1.md · deltas/2026-12-24-film-de-l-annee.md

**Le fait** (26/12/2026, téléphone d'Aurélien) : le film joue à 59 images par seconde, l'essai d'avant le film dit « 48 ms, trop lent ». Sans le lien d'essai, l'app aurait montré
l'ancien bilan ; avec lui, l'image était réduite au minimum, donc floue.

**La cause** : l'essai attendait la carte graphique après CHAQUE image. Pendant le film, on ne l'attend jamais : elle travaille en continu. Attendue à chaque image, elle ralentit et se
réveille à chaque fois ; ce réveil était compté comme du travail, et réduire l'image n'y changeait rien.

**La règle** (`v2/annee/lecteur.js`) :

1. Un premier tour classe les scènes sur une image chacune (après une image de préparation) et arrête tout de suite un téléphone que rien ne peut sauver. Puis on mesure un **débit** sur les
   deux plus lourdes seulement : 3 à 10 images de suite, une seule attente à la fin, moins le temps d'une image seule. Le réveil de la carte graphique ne compte donc plus. On garde le
   plus petit des deux débits : un à-coup sur une scène ne décide de rien.
2. UN seul chemin pour rendre de la vitesse, avant et pendant le film (`rendreUnCran`) : l'image se réduit tant qu'elle reste nette (finesse 1,3), puis les disques s'allègent, et la finesse
   ne descend à 0,9 qu'en dernier.
3. Le film se joue dès 24 images par seconde (42 ms) à ce plancher. En dessous, les écrans d'avant. Les seuils ne bougent pas, sauf la visée de l'essai (17 ms, soit 60 images par seconde :
   la mesure est maintenant celle du film).
4. Pendant le film, la finesse ne change qu'avant le dessin d'une image : retailler vide la toile, et une image noire passait.
5. Si l'essai s'est quand même trompé (image floue alors que tout tient), la finesse remonte d'un cran au changement d'écran, jamais après une baisse.

**La fin** : « Le coach qui s'explique. » reste au-dessus de « Partager » et « Revoir » sur tous les téléphones (`Signature.boutons`, la place que prennent les boutons, lue sur la page) ; l'image
et la vidéo partagées ne changent pas. Le texte de l'essai ne pousse plus les boutons.

Tests : `tests/banc/film-annee.js`, « L'essai de vitesse, sur des téléphones simulés » : un bon téléphone que l'attente endort, un moyen, un moyen long à se
réveiller, un trop lent.
