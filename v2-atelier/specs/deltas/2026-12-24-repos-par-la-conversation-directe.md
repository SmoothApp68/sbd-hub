# Le repos passe par la conversation directe (24/12/2026)

Complète : ECRAN-SAISIE-V1.md · précise `2026-12-23-ecran-verrouille-et-partage.md`

**Le constat.** Version 1.3.0, sur un vrai téléphone : toutes les autorisations d'Android sont là, la carte de la montre se voit, celle du repos jamais.
La montre parle à l'app directement ; le repos passait par une notification du SITE, que Chrome peut refuser de son côté sans que la personne puisse le
voir ni le régler simplement. Cause probable, pas prouvée sur ce téléphone. La version tient donc aussi dans l'autre cas, celui d'un service refusé.

**La règle.**
1. À partir de l'enveloppe 6, le repos et la série à faire passent par la conversation directe (`Canal.java`), comme la montre. Une seule autorisation
   compte, celle d'Android. La notification du site reste le chemin des enveloppes 2 à 5. Jamais les deux à la fois.
2. L'app répond à chaque ordre. Sans réponse en 3 secondes, la page sait que l'app n'entend plus et sonne elle-même (ou repasse par le site s'il l'a).
3. La carte s'affiche d'abord, le service démarre ensuite. Refusé, il ne cache plus le repos.
4. Après avoir posé la carte, l'app relit ce qu'Android affiche vraiment. La carte dessinée manque : une carte simple. Elle manque encore : elle le dit.
5. La page dit pourquoi (`POURQUOI`, une phrase par raison), sous l'en-tête de la séance, seulement quand un repos court et une seule fois par séance, avec
   « Régler » et « Fermer » ; la même ligne se retrouve dans Profil, avec les notifications. Tout va bien : rien ne s'affiche.
6. Un toucher sur la carte ramène l'app sans la relancer.

**Ce qui diffère encore entre les deux services.** La montre se déclare « appareil connecté », le repos « usage spécial » : Android n'a pas de type pour un
minuteur, c'est le bon. La vraie différence était l'ordre (point 3).

Tests : `v2-repos-natif`, `android-enveloppe`, banc `pouls.js` (`?enveloppe=6`, site refusé).
