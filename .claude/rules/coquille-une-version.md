---
paths:
  - "v2/js/secours.js"
  - "v2/service-worker.js"
  - "v2-atelier/outils/estamper-sw.js"
  - "tests/banc/sw-navigation.js"
  - "tests/unit/v2-coquille-concordante.test.js"
  - "tests/unit/v2-estamper-sw.test.js"
  - "v2-atelier/specs/deltas/2026-12-25-le-navigateur-garde-quatre-heures.md"
---

# Une coquille, une seule version (23/12/2026)

Pendant une publication, Cloudflare sert quelques secondes d'anciens fichiers avec le nouveau service worker. L'installation les rangeait
ensemble : « L'app n'a pas pu démarrer » jusqu'à la publication suivante.

- Au déploiement, `estamper-sw.js` finit chaque page, script et feuille de style de `SHELL` par sa marque (`coquille:<empreinte>`) et remplit
  `EMPREINTES` dans le service worker. Ne jamais remplir cette ligne à la main ; jamais de marque dans `vendor/` (la page vérifie ces scripts
  par `integrity`, le service worker par l'empreinte de leurs octets).
- `installer` refuse un fichier sans sa marque (`concorde`), le redemande trois fois, puis laisse l'ancienne version en place. Un fichier
  sans AUCUNE marque depuis plus d'une heure passe quand même (une garde en panne ne bloque pas les mises à jour) ; une autre marque, jamais.
- Les scripts et styles demandés à la volée (bilans, 3D) sont marqués aussi : servis, mais gardés seulement s'ils sont de cette version
  (`garder`). Les images, mouvements et objets 3D ne le sont pas : ils se relisent en arrière-plan à chaque usage et ne cassent aucun script.
- Tout fichier de l'app se demande au réseau en `no-cache` (`auReseau`, 25/12/2026) : `trainbase.dev` dit au navigateur de garder un fichier quatre heures, pas `sbd-hub.pages.dev`
  (`v2-atelier/specs/deltas/2026-12-25-le-navigateur-garde-quatre-heures.md`).
- Un fichier de la coquille n'entre dans le cache que par `installer`. Coquille absente : le réseau répond, `refaireLaCoquille` la refait.
- La nouvelle version qui prend la main pendant qu'une page S'OUVRE le lui dit (`activer`, message `version`) : ses scripts viennent peut-être de
  deux versions, elle se recharge une fois (`guetterLaVersion`). Une page déjà ouverte n'est jamais rechargée.
- « Réessayer » (`secours.js`) vide les caches `trainhub-v2-…` si le réseau répond et qu'aucune version ne
  s'installe (sinon il l'attend), et rien d'autre : ni IndexedDB, ni `localStorage`, ni
  l'inscription du service worker (elle porte les notifications).

Tests : `v2-coquille-concordante.test.js`, `v2-estamper-sw.test.js`, scénario 12 de `tests/banc/sw-navigation.js`.
