# Les bancs se jouent au passage à « prête »

(23/12/2026, moins de minutes GitHub.) Une PR en brouillon ne joue que `unit` ; elle affiche « bancs pas joués (brouillon) » et n'a
PAS de coche `banc-seance`. Le passage à « prête » joue tous les bancs, puis chaque push d'une PR prête aussi : toujours l'état qui
sera fusionné. L'ordre est donc : travail fini, `main` fusionnée si besoin, « prête », `banc-seance` et `unit` vertes sur le dernier
commit, fusion. **Ne jamais enchaîner « prête » puis fusion dans le même geste** : aucun banc n'aurait tourné.

`banc-seance` réunit la séance et les bancs courts : une seule coche à lire. Elle n'est jamais « sautée » (GitHub lit une coche sautée
comme verte). La règle « protect main » exige `banc-seance` et `unit` (réglée par Aurélien le 23/12/2026) : GitHub refuse la fusion sans
elles. Pour un même commit, GitHub ne lit que le passage le plus récent : `.github/bancs-decision.js` fait jouer celui-là. Une PR posée sur
une autre branche que `main` joue toujours les bancs, même si elle ne change que du texte. Encore un gros changement à faire après « prête » : repasser en brouillon, pour ne pas jouer les bancs à chaque push.
La nuit joue le banc complet à l'heure réelle ; le lundi, tout (`bancs-nuit.yml`). Test : `tests/unit/ci-bancs-workflows.test.js`.
