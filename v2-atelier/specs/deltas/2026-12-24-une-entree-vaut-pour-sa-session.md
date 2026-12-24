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

La montre ne reste plus reliée derrière l'écran de connexion dans ce cas : c'est l'entrée morte qui la redemandait.

Test : `tests/unit/v2-reentree.test.js` (R44-1).
