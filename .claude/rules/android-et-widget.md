---
paths:
  - "v2/js/widget.js"
  - "v2/js/repos-natif.js"
  - "android/**"
  - "functions/api/widget.js"
  - "tests/unit/android-enveloppe.test.js"
  - "tests/unit/v2-raccourcis-icone.test.js"
  - "tests/unit/v2-repos-natif.test.js"
  - "tests/unit/v2-widget.test.js"
---

# Widget, raccourcis et repos Android

- **Le widget d'accueil lit un aperçu, jamais l'app** (17/12/2026, ECRAN-PROFIL delta « widget d'écran d'accueil ») : l'aperçu de la prochaine séance (`widget_apercu.payload`) est le plan de `planDeSeance` sur `laSeanceDAujourdhui`, calculé dans l'état isolé du rejeu (`calculerLApercuDuWidget`), mis en mots par `THWidget.apercu` (la mesure de l'exercice décide : jamais « 0 kg »). L'app l'écrit à « Terminer » et à l'ouverture au-delà de 6 h, SEULEMENT si un lien existe (un `update`). Le lien est un jeton de 32 octets dont seule l'empreinte SHA-256 est stockée, affiché une fois ; le pont est `functions/api/widget.js` (racine du dépôt, pas `v2/`). Test : `tests/unit/v2-widget.test.js`.
- **Les raccourcis de l'icône Android** (23/12/2026, fil « Choisir les fonctions Android à ajouter », android/LISEZ-MOI.md) : `android/…/res/xml/shortcuts.xml` ne porte que des ADRESSES ; le geste est dans l'app (`Routeur.LANCEMENTS` : `?lancer=demarrer` = la séance d'aujourd'hui par `laSeanceDAujourdhui` et `demarrerRoutineParId`, comme le bouton de l'accueil ; `?lancer=pesee` = la feuille de pesée ; « Choisir une séance » = `/saisie`), lu une fois par `appliquerLeLancement` puis retiré de l'adresse. Un changement de `android/` demande un nouveau `.aab` signé (`versionCode` + 1). Test : `tests/unit/v2-raccourcis-icone.test.js`.
- **Le repos sur l'écran verrouillé** (23/12/2026, ECRAN-SAISIE « Delta du 23/12/2026 — le repos sur l'écran verrouillé ») : app Android seulement ; la page (`v2/js/repos-natif.js`, UN lecteur de l'état : `rendreChrono`) confie l'heure de fin à l'enveloppe par la conversation directe (enveloppe 6, `.claude/rules/ecran-verrouille.md`), sinon par une notification web (étiquette `repos` / `repos-muet`), `android/…/Repos.java` tient le compte à rebours et sonne. UNE sonnerie : page visible, la page ; page cachée, Android. Hors de l'enveloppe (`enveloppe=2` dans l'adresse), rien ne change. Le contrat (étiquettes, ordre des boutons, pas, vibration) est comparé par `tests/unit/v2-repos-natif.test.js` ; les permissions par `android-enveloppe.test.js` et `android.yml`.
- **Le widget natif Android** (23/12/2026, ECRAN-PROFIL « Delta du 23/12/2026 — le widget natif », android/LISEZ-MOI.md) : il LIT l'aperçu, il ne décide rien ; l'aperçu porte la séance d'aujourd'hui et `suite`, les jours jusqu'à lundi où la séance CHANGE (`laSeanceDuJour(date)`, la même règle que `laSeanceDAujourdhui`) ; ses textes (`dit`, `seriesDites`, `resume`) viennent des formateurs de `Modele`, jamais du Java. L'aperçu ne s'écrit que routines LUES (`routinesDuWidgetLues`). Le lien arrive par `Widget.versAndroid` (`intent://…;package=app.trainbase`), seulement si l'enveloppe annonce 3 ou plus. Tests : `tests/unit/v2-widget.test.js`, `ApercuTest.java`, `android-enveloppe.test.js`.
