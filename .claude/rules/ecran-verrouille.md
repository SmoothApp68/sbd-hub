---
paths:
  - "v2/js/repos-natif.js"
  - "v2/js/fichier-recu.js"
  - "android/**"
  - "tests/banc/partage.js"
  - "tests/banc/pouls.js"
  - "tests/unit/v2-fichier-recu.test.js"
  - "tests/unit/v2-repos-natif.test.js"
  - "v2-atelier/specs/deltas/2026-12-23-ecran-verrouille-et-partage.md"
  - "v2-atelier/specs/deltas/2026-12-24-repos-par-la-conversation-directe.md"
  - "v2-atelier/specs/deltas/2026-12-25-carte-du-repos-un-seul-decompte.md"
---

# L'écran verrouillé et le partage (app Android)

**UNE carte à la fois** (23/12/2026, `v2-atelier/specs/deltas/2026-12-23-ecran-verrouille-et-partage.md`) : la série à faire, le repos ou sa fin ;
`Repos.java` choisit, la page écrit les mots (`serieEnMots`, jamais une charge recalculée). « La série qui vient » se lit dans l'ordre de l'écran
(`ordreDeLEcran` + `Seance.prochaineSerie`), jamais dans l'ordre des exercices : un superset alterne. Un changement du contrat page ↔ enveloppe
monte `LauncherActivity.ENVELOPPE` ET l'adresse de `share_target` ; il demande un nouveau `.aab`. Ce chemin se joue dans la VRAIE app
(`tests/banc/pouls.js`, `?enveloppe=4` et `7`), jamais seulement sur une page réduite : un repos qui plantait y était passé. **La conversation directe d'abord** (24/12/2026,
`2026-12-24-repos-par-la-conversation-directe.md`) : le repos ne dépend que de l'autorisation d'Android ; la notification du site n'est que le secours des
enveloppes d'avant, jamais les deux à la fois. L'app répond toujours, et dit pourquoi une carte ne se voit pas (`POURQUOI`) : une raison neuve s'écrit des
deux côtés. La carte se pose avant le service. La carte « L'affiche » (`2026-12-25-carte-du-repos-un-seul-decompte.md`) ne dit que le temps, la jauge et
la série ; sa jauge ne se repose jamais quand personne ne la regarde (une montre vibrerait). Un fichier partagé passe
par l'import existant (`fichier-recu.js`), rien ne s'écrit sans la personne. Tests : `v2-repos-natif`, `v2-fichier-recu`, banc `partage.js`.
