# Delta du 30/12/2026 : un contrôle anti-robot lent finit toujours

Complète : ECRAN-PROFIL-V1.md, et le delta 2026-12-30-liste-attente-anti-robot.md (dont il remplace la ligne « Il refuse, ou son jeton a expiré »).

- `THAuth.captcha.reinitialiser` ne relance le contrôle que si un jeton a servi ou si Cloudflare a refusé. Avant, un contrôle de plus de 10 s repartait de zéro à chaque essai. La règle vaut aussi pour la connexion, l'inscription et le mot de passe oublié.
- Sur la liste d'attente, deux phrases :

| Cas | À l'écran |
|---|---|
| Pas fini après 10 s (réseau lent, case pas cochée) | « La vérification anti-robot n’est pas finie. Si une case s’affiche au-dessus du bouton, coche-la. Sinon, attends un peu et réessaie. » |
| Refusé par Cloudflare (un navigateur intégré, par exemple) | « La vérification anti-robot n’a pas abouti. Tes réponses restent à l’écran : réessaie, ou ouvre trainbase.dev dans Chrome ou Safari. » |
