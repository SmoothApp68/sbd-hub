# Delta du 30/12/2026 : la liste d'attente vérifie qu'une personne est là

Complète : ECRAN-PROFIL-V1.md, et le delta 2026-12-26-liste-attente.md. Oui d’Aurélien le 30/12/2026.

- L'inscription et la correction de l'adresse passent par `POST /api/liste` (`functions/api/liste.js`). Le pont fait vérifier le jeton Turnstile, puis inscrit par `liste_attente_inscrire_verifiee` (v2_206). Le retrait reste direct : il demande la clé de l'écran.
- L'écran prépare la vérification à son ouverture (`THAuth.captcha`, le même outil que la connexion). Elle ne se montre que s'il faut un geste.
- Les plafonds de la base (500 par heure, 5 000 au total) restent, en second rideau.
- Secrets du projet Pages : `TURNSTILE_SECRET` (posé par Aurélien) et `PUSH_SECRET` (déjà là). S'il en manque un, personne n'est inscrit.
- Le secret des ponts sert aussi aux notifications : le changer se fait des deux côtés à la fois, `push_config.secret` dans la base et `PUSH_SECRET` dans Cloudflare. Sinon les notifications ET la liste s'arrêtent. Le pont ne le renvoie ni ne l'écrit jamais.
- Ordre : secret, v2_206, code, une inscription vue en ligne, puis v2_207 qui ferme l'ancien appel. Retour arrière : v2_207 d'abord (l'ancien appel remarche aussitôt), puis le code, puis v2_206.

## Ce que voit la personne

Dans tous les cas, ses réponses restent à l'écran.

| Cas | À l'écran |
|---|---|
| Tout va bien, 4G lente comprise | « Envoi… », puis « Tu es sur la liste. » |
| L'outil anti-robot ne se charge pas (10 s) | « La vérification anti-robot ne s’est pas chargée. Réessaie, ou ouvre trainbase.dev dans Chrome ou Safari. » |
| Il refuse, ou son jeton a expiré | « La vérification anti-robot n’a pas abouti. Tes réponses restent à l’écran : réessaie. » |
| Cloudflare ou la base en panne | « L’envoi n’a pas marché. Tes réponses restent à l’écran : réessaie. » |
| Page ouverte avant la mise en ligne, après v2_207 | la même phrase ; recharger la page suffit. v2_207 attend donc quelques heures |
