# Importer avant le film, puis être prévenu (27/12/2026)

Complète : ECRAN-PROFIL-V1.md

Demande d'Aurélien, le 27/12 : le film de l'année se voit le 1er janvier, et celui qui note ses séances sur Hevy ou Strong aurait un film avec un trou. Il doit revenir AVANT, pour importer.
Maquette validée le même jour (« Oui, code-la »).

## La carte

Sur l'accueil, du 26 au 31 décembre (convention : assez tôt pour importer, assez court pour ne pas tenir la place des autres cartes). `v2/js/film-attendu.js` (pur) dit ce qu'elle montre.

| Où en est la personne | Ce que la carte dit | Gestes |
|---|---|---|
| rien fait | « Ton film arrive le 1er janvier. Des séances sur Hevy ou Strong ? Importe-les avant. » | Importer · Me prévenir quand il est prêt · Non |
| prévenue, rien importé | « Des séances ailleurs ? Tu peux encore les importer. » | Importer · Non |
| importé, pas prévenue | « Tes séances sont dans ton film. Je te préviens quand il est prêt ? » | Me prévenir · Non |
| les deux, ou « Non » | rien | |

- Une seule marque : `cartes_semaine['film:<année>']` = `{ non, prevenir, importe }`, le jour de chaque geste. « Non » vaut pour cette année.
- `importe` ne s'écrit que si une séance entrée est dans l'année du film. L'import est celui d'avant : aucune séance ne compte deux fois.
- L'app ne lit que Hevy et Strong. Pour une autre appli, la carte renvoie à « Écrire à l'équipe » : elle ne promet pas un import qui serait refusé.
- Famille `echeance` dans `accueil.js` : après les cartes de la séance qui vient, devant celles qui attendent, même sous une note, sans prendre la carte du jour. Qui revient après une coupure
  répond d'abord à la reprise ; sans cela la carte se taisait jusqu'à l'ouverture suivante, et il n'y en a peut-être pas d'autre avant le 1er.

## « Me prévenir »

Proposé seulement là où les notifications peuvent s'allumer, ne le sont pas, et si la base connaît le type `film` (v2_203). Il demande l'autorisation dans le geste.
Aucun appareil ne recevait rien : le film s'allume SEUL (`typesDuFilmSeul`), jamais les réactions avec lui. Un autre appareil en recevait : ses réglages ne bougent pas. Les types s'écrivent avant
l'appareil. « Annuler » rend les types et éteint l'appareil.

## L'envoi (v2_203)

Le 1er janvier à 10 h (Paris), « Ton film de l'année est prêt. », à qui a un appareil allumé, au moins une série de musculation dans l'année, et n'a pas encore vu son film. Les passages de 11 h
et 12 h ne rattrapent que ce que le premier a manqué. Elle ouvre « Bilans ». Le service la garde une journée pour un téléphone éteint (`TTL_PAR_TYPE`), une heure pour les autres types.
Un compte dont les notifications sont déjà allumées la reçoit aussi ; elle se coupe dans Réglages.

Tests : `tests/unit/v2-film-attendu.test.js`, `v2-accueil-une-place.test.js`, banc `reprise-ecran.js` (scénarios L).

## Si l'appareil ne peut pas s'inscrire

« Me prévenir » écrit d'abord les types, puis l'appareil. Si l'appareil ne s'inscrit pas, les types du compte reprennent leur valeur d'avant (relu par Codex) : sinon les réactions et les commentaires restaient
éteints sans qu'on le dise. Tout à fait hors ligne, rien ne peut s'écrire : rien ne s'allume, et Réglages montre l'état réel.

## Les bancs, du 26 au 31 décembre

La carte passe devant presque toutes les autres. Les bancs de nuit jouent à l'heure réelle : le décor commun y a déjà répondu (`Horloge.filmRepondu`), sauf s'il demande la carte (`film: true`).
