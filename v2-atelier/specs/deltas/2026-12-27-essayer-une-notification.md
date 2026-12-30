# Tester les notifications, et deux TrainBase sur un téléphone (27/12/2026)

Complète : SOCIAL-V1.md

**Le constat.** Deux envois acceptés par Google, rien sur le téléphone, et Réglages disait « Allumées ». Rejoué sur un téléphone simulé (app 1.3.2) :
le trajet marche, app fermée comprise. Il se perd en silence quand le téléphone bloque TrainBase, et quand TrainBase est installée DEUX fois : Chrome donne la
notification à celle qu'il a installée lui-même, jamais à celle du Play Store, et cette copie arrive sans autorisation. Google répond « accepté » à chaque fois.
La cause exacte sur le téléphone concerné n'est pas prouvée : l'essai est là pour la dire.

**La règle.**
1. Réglages, sous l'interrupteur allumé : « Tester les notifications » pose une vraie notification sur cet appareil. Rien ne passe par le serveur, rien ne part à personne d'autre.
2. Le navigateur ne dit jamais qu'elle s'est affichée : l'app non plus. Jetée, le téléphone retire l'autorisation ou l'abonnement dans la foulée (relu
   pendant quatre secondes) : l'app dit « Rien ne s'est affiché » et l'interrupteur s'éteint. Sinon, elle dit « Envoyée », et où regarder.
3. Deux TrainBase : dit seulement DANS l'app du Play Store (`deuxFoisInstallee`, lu par `related_applications` du manifeste). Dans Chrome ou sur iPhone, l'app
   installée est la seule, et la bonne. L'app ne désinstalle rien.
   Joué sur un téléphone simulé (Android 16, Chrome 133) : les deux partagent les données de Chrome, et désinstaller celle de Chrome, hors ligne, a laissé
   intacts le stockage, la base locale, le cache, l'abonnement et le compte, deux fois sur deux. La différence visible est l'appui long : seule celle du Play Store
   propose « Démarrer ma séance ». Ne jamais conseiller « Supprimer les données du site » dans Chrome : ce sont ces données-là. Une autorisation restée
   collée revient après un redémarrage, pas en fermant l'app.
4. L'icône de la barre d'état est une silhouette blanche sur fond vide (`icons/badge-96.png`) : une image en couleurs y devient un carré blanc.

**Ce que l'essai ne dit pas.** Il part de l'appareil : il prouve l'affichage, pas la réception depuis Google (un Chrome bridé par la batterie). S'il s'affiche
et que les vraies n'arrivent pas, la cause est là.

Test : `tests/unit/v2-push.test.js`.
