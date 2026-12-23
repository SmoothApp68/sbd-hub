# « Parler au coach » : une panne se dit

Complète : ECRAN-SAISIE-V1.md

Revue des écrans, point M73 (§3.10 quinquies) : fonction en panne ou trop lente, le chat répondait « Je ne sais pas encore faire ça. » avec une puce
vers le Profil. C'était faux : la même demande marchait une minute avant.

| Ce qui arrive | Ce que dit le coach | Puce |
|---|---|---|
| Panne (500, 503), délai dépassé, réseau perdu en route, accès refusé | « Je ne peux pas répondre pour l'instant, réessaie plus tard. » | aucune |
| Demande hors liste, clé inconnue | « Je ne sais pas encore faire ça. » | Ouvrir mon Profil |
| Limite du jour | inchangé | aucune |

Une fonction : `Parler.panne`. Test : `tests/unit/v2-parler.test.js`, banc `[PAC]`.
