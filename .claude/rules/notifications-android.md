---
paths:
  - "v2/js/push.js"
  - "v2/js/push-natif.js"
  - "functions/api/push.js"
  - "android/app/src/main/java/app/trainbase/Notifs.java"
  - "android/app/src/main/java/app/trainbase/NotifsTravail.java"
  - "android/app/src/main/java/app/trainbase/OuvrirNotification.java"
  - "android/app/src/main/java/app/trainbase/ReceptionNotifs.java"
  - "tests/unit/v2-push.test.js"
  - "tests/unit/v2-push-natif.test.js"
---

# Les notifications dans l'app Android

- **Un appareil, un chemin** (01/01/2027, delta « notifications sans Chrome ») : enveloppe 8 et plus, Google joint l'app (`THPushNatif`, adresse `android:<jeton>`) ; partout ailleurs, le navigateur. `push.js` choisit (`natif(env)`), `app.js` ne sait pas lequel. Ranger une adresse passe par `rangerCetAppareil`, jamais par `poserAppareilPush` seul : sinon les deux chemins restent, et la personne reçoit tout en double.
- **Jamais zéro chemin** : le nouveau se range, l'ancien se retire ensuite (`Push.apresRangement`). Aucun jeton avant que la personne allume ; il porte son compte (`pour`) et meurt avec lui. « Quitter » touché dans Chrome : l'app l'oublie à sa prochaine ouverture (`oublierLAppareilSansCompte`).
- **Page rendue sans l'app** (`loin`) : Android a coupé l'app en arrière-plan. Jamais « éteintes », jamais un abonnement du navigateur à la place : l'icône rouvre la conversation (`LauncherActivity`, `singleTask`, `Canal.lancee`).
- **Trois noms partagés** entre `functions/api/push.js` et le Java (canal `social`, action `app.trainbase.OUVRIR`, clé `ouvre`), et une liste d'adresses partagée avec la base (`push_hote_permis`) : des tests les comparent. Postgres refuse une répétition au-delà de 255 dans une expression.
- **Google lit le texte** : rien de personnel de plus dans une phrase de notification sans revoir la page Confidentialité. Un appareil ne se retire que sur `UNREGISTERED`.
