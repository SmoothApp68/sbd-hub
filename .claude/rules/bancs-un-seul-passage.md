---
paths:
  - "tests/banc/**"
  - ".github/**"
  - "tests/unit/ci-repeter.test.js"
  - "tests/unit/ci-bancs-workflows.test.js"
---

# Une PR de banc : un seul passage, et ce qu'elle change rejoué vingt fois

(30/12/2026, demande d'Aurélien.) Remplace « trois exécutions vertes de suite » d'une PR qui change un banc. `tests/banc/repeter.js` lit ce que la PR change et répond, dans le job « passages » :

- **`rien`** : aucun banc ne change. Un passage, comme avant.
- **`repeter`** : des bancs ou des sections que l'on sait nommer. Un passage, plus quatre jobs « répétition » qui les rejouent vingt fois (huit fois un banc de vitesse, quatre fois un film : ils jouent seuls).
- **`trois`** : ce que tous les bancs partagent (faux serveur, décor, découpage, `bancs.yml`), ou trop de choses à la fois. Trois passages complets, lancés d'office et en même temps.

**Une seule coche à lire dans les trois cas : `banc-seance`.** Rien à relancer à la main, ni bouton, ni bascule brouillon puis « prête ».

- Le doute vaut `trois`, jamais « rien à rejouer ».
- Une seule répétition rouge rend la coche rouge. Elle ne se relance pas : le contrôle a un défaut une fois sur vingt, à chercher dans le banc ou dans l'app.
- Un banc neuf s'ajoute à `BANCS` (ou `SEULS` s'il ne supporte pas de voisin) dans `tout.js` : la répétition le connaît alors tout de suite.

Pourquoi : un contrôle neuf qui échoue une fois sur dix passe trois passages 73 fois sur 100, et vingt répétitions 12 fois sur 100.

Tests : `tests/unit/ci-repeter.test.js`, `tests/unit/ci-bancs-workflows.test.js`.
