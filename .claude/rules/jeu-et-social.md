---
paths:
  - "v2/js/jeu.js"
  - "v2/js/social.js"
  - "v2/js/push.js"
  - "v2/js/video.js"
  - "functions/api/push.js"
  - "tests/unit/v2-jeu.test.js"
  - "tests/unit/v2-push.test.js"
  - "tests/unit/v2-social-activite-invitation.test.js"
  - "tests/unit/v2-video.test.js"
---

# Le jeu et le social

- **Le fil de semaines ne retombe jamais** (17/12/2026, décision d'Aurélien, JEU-V1 §2 amendé, décision 80) : UNE notion, `semaines.actives` (les semaines où une séance a commencé) ; une semaine vide met le fil en pause, il ne descend jamais, ne se dit pas, n'a plus ni gel, ni « meilleure série », ni « d'affilée » ; les paliers `serie-N` la lisent. Test : `tests/unit/v2-jeu.test.js`.
- **Découvrir et le choix de l'invité** (21/12/2026, décision d'Aurélien, social C) : `social_decouvrir` (v2_166) ne rend que le RÉSUMÉ des séances récentes des comptes publics non suivis (titre, légende, durée, nombre d'exercices) : jamais tonnage, record, niveau, série ni abonnés ; l'écran `rendreDecouvrir` (`/jeu/decouvrir`, onglet à côté de Fil) ne calcule rien. La page d'un lien d'invitation offre « Mutuel » / « Seulement suivre » / « Plus tard » (`invitation_utiliser(p_code, p_choix)`) ; « Mutuel » fait suivre l'invitant en retour quand il accepte (déclencheur `abonnements_apres_accord`, UNE fonction `suivre_en_retour`). Test : `tests/unit/v2-social-activite-invitation.test.js`.
- **La guilde ne publie pas l'assiduité sans l'avoir demandée** (02/12/2026, décision 112, SOCIAL §6.4 delta) : `seances` et `prevues` de `guilde_scores` ne partent que si le défi de la semaine est « Chacun fait ses séances prévues » ; sinon `0` et `0` (colonnes `NOT NULL`). UNE fonction, `Social.scoresPourLeDefi`, appelée aux deux publications d'`app.js` ; `faits.scoresDeGuilde` ne change pas.
- **Les notifications web du social** (23/12/2026, SOCIAL-V1 « Delta du 23/12/2026 », migration v2_174 après v2_175) : une file (`notifs_file`) alimentée par des déclencheurs additifs qui n'annulent jamais l'écriture d'origine ; relue à l'envoi (existence, blocage, `social_lecteur_voit_seance`) ; les types, défauts, libellés et phrases vivent dans `notifs_types` (jamais recopiés dans l'app ni le pont) ; le pont `functions/api/push.js` chiffre et signe, n'envoie qu'aux hôtes permis (`hotePermis`, même liste que `push_hote_permis`) ; l'app (`v2/js/push.js`, `groupeDesNotifications`) ne demande l'autorisation que sur le toucher et reste fermée tant que `THConfig.PUSH_VAPID_PUBLIQUE` est vide ; le service worker n'a que deux écouteurs de plus (`push`, `notificationclick`), `fetch` ne bouge pas. Secrets posés par Aurélien seul (`PUSH_VAPID_PRIVEE`, `PUSH_SECRET`), jamais dans un fil ni le dépôt. Test : `tests/unit/v2-push.test.js`.
- **La vidéo de séance** (23/12/2026, migration v2_177) : une par séance, sur la page de fin (« ＋ Vidéo »), 30 s au plus, sans le son, réduite SUR le téléphone (`v2/js/video.js`, `v2/vendor/mediabunny.js` chargé au premier usage, refait par `v2-atelier/outils/mediabunny.sh`). Même bucket `seances`, même table `seance_photos` (`genre = 'video'`, place 4) et même file `medias` que les photos : tout ce qui supprime une photo supprime une vidéo. Les plafonds (30 s, 6 Mo, 20 par personne) sont dans `THVideo.LIMITES` ; la base les tient aussi, `tests/unit/v2-video.test.js` compare les deux. Dans le fil : une ligne « ▶ Vidéo · 0:12 », rien n'est téléchargé avant le toucher. Au plafond, on propose d'en supprimer une ; rien ne s'efface seul.
