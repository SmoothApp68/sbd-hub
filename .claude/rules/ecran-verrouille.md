# L'écran verrouillé et le partage (app Android)

**UNE carte à la fois** (23/12/2026, `v2-atelier/specs/deltas/2026-12-23-ecran-verrouille-et-partage.md`) : la série à faire, le repos ou sa fin ;
`Repos.java` choisit, la page écrit les mots (`serieEnMots`, jamais une charge recalculée). « La série qui vient » se lit dans l'ordre de l'écran
(`ordreDeLEcran` + `Seance.prochaineSerie`), jamais dans l'ordre des exercices : un superset alterne. Un changement du contrat page ↔ enveloppe
monte `LauncherActivity.ENVELOPPE` ET l'adresse de `share_target` ; il demande un nouveau `.aab`. Ce chemin se joue dans la VRAIE app
(`tests/banc/pouls.js`, `?enveloppe=4`), jamais seulement sur une page réduite : un repos qui plantait y était passé. Un fichier partagé passe
par l'import existant (`fichier-recu.js`), rien ne s'écrit sans la personne. Tests : `v2-repos-natif`, `v2-fichier-recu`, banc `partage.js`.
