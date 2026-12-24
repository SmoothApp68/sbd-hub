# Le film de l'année

Complète : BILANS-V1.md · BILANS-V2-DELTA-BROUILLON.md

Décision d'Aurélien (24/12/2026, 1 h 03) : la maquette du film est validée, il va dans l'app, et les écrans d'avant restent en secours.

## Ce que c'est

« Ton année » en UNE seule prise de 50 secondes : une nuée de disques (1 500 à 3 000) devient l'année, une tornade, des Boeing ou des locomotives, une
statue dont le muscle rougeoie, la barre ou la pile qui a le plus avancé, les médailles, la charge la plus lourde, puis un disque gravé. Sept
chapitres, sous les mêmes noms que les écrans d'avant. Une image, la vidéo d'un chapitre ou tout le film se partagent.

## Qui décide de quoi

| Quoi | Où |
|---|---|
| Le film s'ouvre-t-il ? | `THConfig.FILM_DE_L_ANNEE_OUVERT` (fermé) ; `?film=1`, `?film=essai`, `?film=0` |
| Pour quels buts ? | la fiche de spécialité, `filmDeLAnnee` (Force, Muscle, Les deux, sans but choisi) |
| Ce qu'il affiche | `THAnneeFilm.faits(vue)`, tiré de `Annee.ecrans3D` : aucun second calcul |
| Combien pèse un disque ? | `kgParDisque` : le plus petit de 1, 2, 5, 10… kg qui tient en 3 000 disques |
| Les disques d'une barre, la pile d'une machine | `THRendu.disquesPour`, `THRendu.pile` (le kit des écrans d'avant) |
| Quel type de médaille en tête ? | `Modele.typeQuiDomine` sur `faits.repartitionDesMedailles`, comme dans Progression |

## Le secours

L'app passe SEULE aux écrans d'avant (`bilan3d.js`), à l'endroit où on en était :

1. l'année n'a pas une scène que le film sait dessiner (`faits` rend `null`) : autre but, moins d'environ 280 tonnes, gain aux haltères ou au lest, charge
   au poids du corps, pile de plus de 28 plaques. Aucun fichier du film n'est alors chargé ;
2. pas de 3D, un fichier qui manque, ou 45 secondes sans nouvelles ;
3. l'appareil est trop lent : `eprouver()` (`annee/lecteur.js`) dessine les images les plus lourdes AVANT de montrer quoi que ce soit, baisse la finesse,
   et rend la main au-delà de 42 ms par image. Chaque image rend la main, et un appareil que rien ne peut sauver s'arrête à la première mesure ;
4. le réseau pend : l'attente de l'app et son « × » restent posés tant que le film ne sait pas se fermer lui-même (`present`), et reviennent dès le repli.

`?film=essai` joue le film sans la troisième règle et écrit la vitesse mesurée à la fin : c'est l'essai sur un vrai téléphone.

Le lien d'essai est `/?garde=0&bilan=2026&film=essai`. Le film s'y joue sur ce que le téléphone a déjà, avant la synchronisation, qui attend sa fermeture
(`jouerLeFilmDemande`). Il ne demande plus `garde=1` : la garde du coach reste allumée sur l'appareil, vérifie chaque plan, et ralentit l'app et la mesure. Un
téléphone garde l'app d'avant jusqu'à sa prochaine ouverture : l'ouvrir une fois avant de toucher le lien.

## Les mêmes chiffres qu'avant

Les tonnes s'écrivent au dixième (`Modele.tonnesTexte`), comme dans l'app. Les séries au poids du corps laissées hors du total, faute de pesée, se disent
sur l'écran des tonnes, jamais dans l'image ni la vidéo partagées. Un bilan demandé par l'adresse (`?bilan=`) attend le profil sur un appareil neuf : le
but choisit les écrans.

## Ce qui ne bouge pas

Le service worker et sa coquille, `three-r160` (déjà là), les écrans d'avant. Winter Arc et « Ton corps » se jouent après le film (« Voir la suite »).
`mediabunny.js` est refait avec de quoi écrire une vidéo image par image (`v2-atelier/outils/mediabunny.sh`).

Les deux statues viennent d'un corps MakeHuman (CC0), sculpté pour l'app.

## Reste

L'essai sur le téléphone d'Aurélien, puis l'ouverture. Les films de Calisthénie et de Forme (maquettes à valider). Des scènes pour les haltères et le lest.

Tests : `tests/unit/v2-film-de-l-annee.test.js`, banc `tests/banc/film-annee.js`.
