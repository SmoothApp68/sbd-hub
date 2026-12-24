# Une entrée ne vaut que pour la session qui l'a ouverte

Complète : ECRAN-PROFIL-V1.md

Relecture R44-1. L'app se rouvrait sur une séance en cours, le jeton était refusé pendant que l'entrée lisait le disque : la session finissait
(`sessionTerminee`), puis l'entrée, toujours en vol, se notait « faite ». Le même compte se reconnectait : l'app le croyait déjà entré et restait
sur l'écran de connexion, sans un mot, jusqu'à un rechargement.

1. **`viderEtatDuCompte` compte les fins de session** (`finsDeSession`), et elle seule. L'entrée et la ré-entrée relèvent ce compte au départ ;
   s'il a bougé après une attente, elles s'arrêtent : rien n'est dessiné, rien n'est envoyé, et ce que le disque venait de poser en mémoire est
   oublié (le disque le garde).
2. **Une entrée dont la session a fini n'absorbe plus personne** (`entrer`) : la connexion suivante, même du même compte, attend son tour puis
   entre pour de vrai.
3. **Une réparation de l'entrée s'arrête aussi** (`reparerIdentifiantsManquants`, R58-1) : la session finie pendant l'écriture de la séance laissait
   « L'app n'a pas pu démarrer » devant l'écran de connexion.

Tests : `tests/unit/v2-reentree.test.js` (R44-1), `tests/unit/v2-perte-de-seance-locale.test.js` (R58-1).
