# La carte du repos : un seul décompte (25/12/2026)

Complète : ECRAN-SAISIE-V1.md

Essai de la 1.3.1 sur un vrai téléphone (Honor) : le repos se voit, « Repos terminé » arrive. Trois retouches.

- **Un seul décompte.** La carte dessinée (`repos_replie.xml`) a le sien ; Android en écrivait un second à côté du nom de l'app. Il ne s'affiche plus que
  sur la carte ordinaire et sur celle tenue en haut de l'écran (Android 16), qui n'ont pas le nôtre.
- **« Montre suivie »**, au lieu de « Montre suivie pendant ta séance », coupé par le téléphone.
- **« Quitter » n'attend plus un service worker absent.** `Push.abonnementActuel` et `Push.desabonner` lisent `getRegistration()` ; `ready` n'aboutit jamais
  quand rien n'est installé. `Push.abonner` garde `ready` : il a besoin d'un service worker actif.

Les deux premières partent avec le prochain fichier déposé (1.3.2, `versionCode` 5) : aucun dépôt pour elles seules. L'enveloppe reste à 6, le contrat ne change pas.

Tests : `v2-push`, `v2-repos-natif`.
