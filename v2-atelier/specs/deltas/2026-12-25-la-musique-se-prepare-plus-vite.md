# La musique du film se prépare plus vite

Complète : BILANS-V1.md · BILANS-V2-DELTA-BROUILLON.md

Retour d'Aurélien du 25/12/2026, film vu sur son téléphone : « La musique se prépare… » durait une quinzaine de secondes.

| Cause | Ce qui change |
|---|---|
| Les accords et les souffles étaient posés dès le début : le téléphone les calculait pendant tout le morceau, même muets. | Dans les cinq bandes, un son ne se pose qu'à l'approche de son heure (la règle des notes, `FILE`). |
| Un film à plusieurs morceaux (le film, le cardio, les tractions) fabriquait ses bandes l'une après l'autre. | `montage.js` les demande toutes d'un coup : chacune a son cœur. |

Mesuré au même endroit, sur le film le plus long (83 s, trois bandes) : 5,3 s avant, 1,9 s après ; sur le film simple (54 s), 2,1 s avant, 1,3 à 1,7 s après. Le son est le même : comparé
échantillon par échantillon sur cinq films, l'écart ne dépasse jamais une unité sur 32 767. Le bouton attend toujours la musique : elle ne se fabrique jamais pendant le film.

Test : `tests/unit/v2-film-son-par-tranches.test.js`.
