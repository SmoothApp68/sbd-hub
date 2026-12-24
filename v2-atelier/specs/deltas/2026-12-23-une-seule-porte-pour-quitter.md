# Une seule porte pour quitter un compte

Complète : ECRAN-PROFIL-V1.md, ECRAN-SAISIE-V1.md

Chaque nouveauté (photos, vidéos, notifications, discussion de groupe) devait penser seule à ce que devient sa part quand la personne quitte. Quatre l'avaient oublié : une photo pas encore envoyée partait avec « Quitter », une fenêtre restée en lecture effaçait la séance de l'autre, le compte suivant lisait le message non envoyé du précédent et recevait ses notifications.

## Quitter un compte

- **Une porte** : `viderEtatDuCompte` (`quitter`, `changement`, `session`, `memoire`). Elle seule vide la mémoire, le disque, et retire le téléphone des notifications (`quitterLesNotifications` : la base est prévenue si elle répond, l'abonnement du navigateur tombe dans tous les cas).
- **« Quitter » n'efface jamais ce qui attend**, même quand la fenêtre n'avait rien à dire : toujours `Cache.changerDeCompte`. Seul « Tout effacer » vide le téléphone.
- **La fenêtre compte tout ce qui n'est que sur le téléphone** : la file, le profil, les messages du groupe, et maintenant les photos et les vidéos de séance (« 1 photo pas encore envoyée. ») et une séance passée corrigée sans « Enregistrer » (« Des modifications pas encore enregistrées. »). Les photos sont d'abord envoyées, dans la même course de 15 s. Celles d'un autre compte ne l'ouvrent pas ; ouverte, elle les dit, « Tout effacer » les emporterait.
- **La séance ouverte est gardée avec le compte**, en cours comme en correction, et se rouvre à son retour (2026-12-24-ce-qui-attend-encore.md).
- **Une fenêtre qui n'a pas la main ne quitte rien** : « Quitter » et « Supprimer mon compte » proposent « Utiliser ici » (`demanderLaMain`). Cocher une série, terminer, abandonner et enregistrer une correction aussi.
- **Un refus du téléphone se dit** : il ne peut pas garder, on ne quitte pas ; il ne peut pas effacer, l'écran de connexion le dit.

## En séance

- **Une correction ne vaut que pour une série validée.** Décochée, la série garde dans sa case ce qui était tapé, et la correction retenue s'oublie : gardée, elle revenait à « Terminer » par-dessus la charge retapée.
- La correction tapée part avec le brouillon : l'app fermée par le téléphone la retrouve, toujours en attente de sa question (2026-12-24-ce-qui-attend-encore.md).
- Une création de séance déjà partie, puis abandonnée : sa suppression part aussi.
- Une photo, une vidéo de fin de séance porte sa séance : elle ne part qu'avec elle, et rouvrir « Terminer » la retrouve.
- « Séance enregistrée » ne se dit que si le téléphone l'a écrite.
- « Annuler » un essai garde le superset d'aujourd'hui. Supprimer une séance ouverte en correction la ferme. Une série validée pendant une synchronisation ne disparaît plus de l'accueil.

Test : `tests/unit/v2-une-porte-pour-quitter.test.js`.
