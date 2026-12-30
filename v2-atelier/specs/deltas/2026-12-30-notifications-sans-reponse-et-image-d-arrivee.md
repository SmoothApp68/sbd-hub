# La question fermée sans répondre, et l'image de la page d'arrivée

Complète : ECRAN-PROFIL-V1.md

## Les notifications

« Bloquées. Autorise-les… dans les réglages du téléphone » s'affichait aussi quand la personne fermait la question du téléphone sans répondre. Rien n'est bloqué dans ce cas : il suffit
de retoucher l'interrupteur. `Push.pourquoiRate` dit pourquoi un abonnement n'a pas abouti, et les deux endroits qui le demandent le lisent (Réglages, carte « Mon film arrive »).

| Ce qui s'est passé | Réglages disent |
|---|---|
| La question est fermée sans réponse | « Éteintes sur cet appareil… », comme avant de toucher |
| Refusées dans le téléphone | « Bloquées. Autorise-les… » |
| Autre chose (réseau) | « Ça n'a pas pu se faire. Réessaie avec du réseau. » |

Laissé de côté : refaire tout seul un abonnement perdu. Aucun n'a jamais été perdu en base.

## L'image de la page d'arrivée

Demandée en priorité haute (`fetchPriority`, posé avant `src`). Essai sur une copie de l'app, 4G lente : 1,5 s au lieu de 7,4 s, les boutons 0,2 s plus tard ; 4G correcte : 0,4 s au lieu de
1,5 s. Le gain demande un serveur qui suit l'ordre du navigateur : Cloudflare dit le faire en HTTP/3, à mesurer en ligne. Un navigateur qui ne connaît pas l'attribut l'ignore.

Tests : `tests/unit/v2-push.test.js`, `tests/unit/v2-film-attendu.test.js`, `tests/unit/v2-premiere-ouverture.test.js`.
