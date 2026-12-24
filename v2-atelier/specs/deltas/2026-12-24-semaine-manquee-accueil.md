# Deux séances sautées, et « Parler au coach » qui reste ouvert (24/12/2026)

Complète : MOTEUR-PROGRESSION-V2.md (§9.24), ECRAN-SAISIE-V1.md (§3.10 quinquies)

**M57.** Une question de la semaine encore ouverte : la séance du jour (accueil, « Prochaine séance », widget du jour) est celle que la carte met
en avant (`Deraille.routineProposee`) : la manquée si « la suite se décale », sinon celle prévue ce jour-là. Jamais une fois la séance du jour
commencée. La question elle-même ne change pas.

**M72.** `ecranTenu()` compte « Parler au coach » : la fin de la synchronisation ne le ferme plus.

Test : `tests/unit/v2-semaine-accueil-d-accord.test.js`.
