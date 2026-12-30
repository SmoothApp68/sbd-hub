# Delta du 30/12/2026 : un côté après l'autre : on note les deux ensemble

Complète : MOTEUR-PROGRESSION-V2.md (§10.1, matériel et charge notée). **Remplace** la règle du 16/11/2026 (« à un bras, la charge notée est l'haltère tenu ») et la partie du 14/12/2026 qui dit « une pile » pour un tirage fait à un bras.

Décision d'Aurélien, 30/12/2026, puis son accord sur la maquette. Un exercice fait un bras après l'autre, ou une jambe après l'autre, se note comme son double : **le poids des deux côtés, les reps d'un seul**. 32 kg sur la pile, 11 reps de chaque bras : 64 kg × 11.

| Ce que la personne fait | Ce qui se note | Ce que l'écran dit |
|---|---|---|
| Poulie, un bras, 32 kg | 64 | « Soit 32 kg × 11 par bras. » |
| Machine, une jambe, 40 kg | 80 | « Soit 40 kg × 10 par jambe. » |
| Un haltère de 30, un bras puis l'autre | 60 | « kg, les deux bras » |
| Un seul haltère tenu à deux mains (goblet, pull-over) | l'haltère | rien ne change |
| Deux haltères, une jambe (fente, bulgare) | la paire | rien ne change |

## Une seule source

- La liste : `Modele.EXERCICES_D_UN_COTE` (slug → `bras` ou `jambe`). Le nom d'un exercice n'est jamais lu.
- La seule division par deux : `Modele.chargeDUnCote`. La seule façon de savoir si la charge compte les deux côtés : `Modele.coteDouble(exo, reglage)`.
- Comment la PERSONNE note : `THUnCote` (`un-cote.js`), rangé dans `profiles.cartes_semaine.un_cote`. Aucune migration.

## Trois états, jamais une supposition

| État | Quand | Effet |
|---|---|---|
| Les deux | aucune séance d'avant, ou elle l'a dit (« J'ai changé en route » compris, même pour un exercice pas refait depuis la date) | « Soit … par bras », crans doublés, aide « les deux bras » |
| Un seul | elle l'a dit | rien n'est divisé, aide « un seul bras » |
| Inconnu | des séances d'avant, pas encore de réponse, ou « Passer » | comme avant ce delta, la question se pose une fois |

**Aucune série passée n'est réécrite, ni doublée à la lecture.** Beaucoup notaient avant les reps des DEUX bras (27 kg × 20) : doubler inventerait des records. Qui répond « J'ai changé en route » donne une date ; le moteur ne lit alors que les séances d'après cette date pour cet exercice, l'historique reste entier. Aucune séance depuis la date : il cherche la charge, comme pour un exercice neuf.

## L'oubli de doubler

Avant l'écriture, si la charge tapée est la moitié de celle demandée (à un cran près) et que les reps sont à 3 près celles demandées : « 32 kg, c'est pour un seul bras ? », « Oui, noter 64 » (écrit et valide, un seul geste) ou « Non, garder 32 ». Jamais sur une chauffe, une série plus légère, ni une charge déjà validée ce jour-là. Elle passe avant la question de la baisse, qui dirait la même chose. À la toute première séance, aucune référence n'existe : l'app dit ce qu'elle a compris (« 16 kg notés, soit 8 par bras. »).

## Les crans

Un cran de chaque côté en fait deux sur la charge notée : matériels `poulie_un_cote` et `machine_un_cote`, dérivés de `REPLI_MATERIEL` (jamais recopiés). Les autres exercices gardent les leurs. La chauffe dit aussi chaque côté : « 50 kg × 5 (25 par bras) » (I26 : source `chauffe.cote`).

## Limites connues

- Une charge écrite dans une routine AVANT la réponse reste dans l'ancienne unité.
- Cinq variantes « un bras » aux haltères (développés, élévation latérale, extension triceps, Kroc) passent de l'haltère tenu à la paire. Aucune série n'existait en base le 30/12/2026 : rien n'est relu autrement. Qui note un seul haltère le dit dans « Ton matériel ».
- Après « J'ai changé en route », les records de l'historique mêlent les deux façons de noter : rien n'y est retouché.
- La pile d'une machine, dans les films, monte à la charge notée (les deux côtés).
- `THUnCote.DEPUIS` est le lendemain de la mise en ligne (31/12/2026) : au-delà, l'aide sous la case dit déjà « les deux », la question ne porte plus sur ces séances.

Tests : `tests/unit/v2-un-cote.test.js`, banc `tests/banc/un-cote.js`, mutations `tests/banc/mutations-un-cote.json`.
