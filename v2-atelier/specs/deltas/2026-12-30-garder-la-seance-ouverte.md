# Garder la séance ouverte : la pause sort de la durée (30/12/2026)

Complète : ECRAN-SAISIE-V1.md (§7 septies.4)

Maquette validée par Aurélien le 30/12/2026. « Fermer » gardait déjà la séance ouverte, personne ne le devinait ; et finir le soir comptait l'après-midi dans la durée.

**L'écran « Terminer la séance », seulement s'il reste des séries à faire.** Le bouton du bas dit « Garder la séance ouverte » (même effet que « Fermer »), la tuile dit « 1 sur 3
exercices » (`Seance.exercicesPasFaits` : ceux qui attendent sans une série faite). Rien ne reste : l'écran d'avant.

**La pause.** Quitter cet écran note un geste, `{ geste: 'pause', a }`, dans `sessions.gestes`. À « Enregistrer la séance », `Seance.pausesMesurees` lui donne sa mesure (`s`, en secondes) :
de la dernière série validée avant lui au début de la première d'après. Il faut les deux : le geste ET plus d'une heure (`SEUIL_DERNIERE_SERIE_MS`, le seuil de « Terminer à »).

| Cas | Durée |
|---|---|
| 12 h à 12 h 20, puis 18 h 20 à 18 h 50, dite | 50 min |
| Le même trou, pas dit | comme avant (l'app demande au-delà de 5 h) |
| Écran ouvert par erreur, série suivante 20 min après | rien ne sort |
| Rien de refait après la pause | l'app demande l'heure de fin, comme avant |

Un trou sans geste ne se devine pas : des séries notées d'un coup à la fin lui ressemblent.

**Une seule durée.** `Modele.dureeDeSeanceMs(debut, fin, gestes)` (`dureeDeSeanceMin` l'arrondit) : récap, détail, semaine, temps à la salle, durée habituelle, « tes équilibres », succès. L'heure
de début et l'heure de fin restent les vraies. Aucun fichier ne refait fin moins début (test). En base, `social_decouvrir` retire les mêmes secondes (v2_209, sur carte ; sans elle, seul cet écran compte la pause). « S'entraîner
ensemble » compare des heures, pas des durées : inchangé.

**Pas dans ce lot.** Les chauffes du soir : le coach croit le muscle encore chaud du midi. Le repos lancé avant la pause sonne une fois.

Test : `tests/unit/v2-garder-la-seance-ouverte.test.js`.
