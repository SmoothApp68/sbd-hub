# « Pas de ligne » ne se croit que sous la session du compte (26/12/2026)

Complète : ECRAN-PROFIL-V1.md

**Vu** une fois au banc du profil (scénario 4, GitHub, 26/12) : une création de profil sous l'identifiant de A partait avec le jeton de B, refusée par la base (403).

**Cause.** `chargerProfil` vérifie le compte (`identifiantDuProfil`), puis lit la ligne ; le client Supabase, lui, prend son jeton au moment d'envoyer. Un autre onglet
change de compte entre les deux : la base répond « zéro ligne », parce que la RLS ne montre pas la ligne de A à B. L'app lisait « compte neuf » et essayait de créer
une ligne qui existe. Rien n'était écrit de faux (la base refuse), mais l'app gardait un faux savoir (`ligneACreer`).

**Règle.** « Zéro ligne » ne vaut que si le client est encore sur ce compte après la lecture. Sinon la lecture n'a rien appris : rien ne se crée, la session du client
entre et lit sa propre ligne. Une ligne reçue n'a pas besoin de cette vérification : la base ne rend que la sienne.

Test : `tests/unit/v2-profil-identifiant.test.js`.
