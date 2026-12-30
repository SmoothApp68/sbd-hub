---
paths:
  - "v2/js/routeur.js"
  - "tests/unit/v2-routeur.test.js"
  - "tests/unit/v2-onglets-quatre.test.js"
---

# La barre à 4 onglets (20/12/2026)

Quatre onglets, dans cet ordre : **S'entraîner** (`onglet-seances`, vue `racine`) · **Programme** (`onglet-saisie`, vue `saisie`) · **Social** (`onglet-jeu`, vue `jeu` : l'identifiant reste, le libellé est constant et le toucher ouvre `/jeu/fil`) · **Profil**. `Routeur.ONGLETS` les liste, `ongletDe` allume **Profil** pour Progression et ses sous-vues ET pour le jeu (`/jeu`, muscles, succès, déblocages), **Social** pour le fil, la guilde, les amis et le profil d'un ami. Les ids du DOM et les URL ne changent pas : on change les libellés, jamais les ids. Détail : ECRAN-PROFIL-V1, « Delta du 20/12/2026 ». Tests : `tests/unit/v2-routeur.test.js`, `tests/unit/v2-onglets-quatre.test.js`.
