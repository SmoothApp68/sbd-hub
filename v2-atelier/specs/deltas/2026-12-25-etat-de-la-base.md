# Un témoin de la base pour l'alerte de panne

Complète : CADRAGE-V2.md

Le 23/12/2026, la base est restée muette de 23 h 18 à 1 h, et l'état affiché par Supabase disait « sain ». Accord d'Aurélien (25/12) : un surveillant
extérieur ouvre l'app et `/api/etat` toutes les 5 minutes et prévient son téléphone.

| `/api/etat` répond | Quand |
|---|---|
| 200 `{ base: 'ok' }` | une vraie lecture de la base aboutit, au premier ou au second essai |
| 503 `{ base: 'panne' }` | deux essais de 8 secondes ratés |

GET et HEAD répondent pareil (une méthode oubliée recevrait la page d'accueil, donc 200 même en panne) ; toute autre méthode : 405. Le surveillant cherche le
mot `"base":"ok"`, pas seulement un code 200.

La lecture passe par `widget_lire`, déjà ouverte aux visiteurs, avec un jeton qui n'existe pas : rien n'est lu sur personne, rien n'est écrit, rien
de plus ne s'ouvre en base. Changer le nom ou le droit de `widget_lire` déclencherait l'alerte.

Code : `functions/api/etat.js`. Test : `tests/unit/v2-etat-de-la-base.test.js`.
