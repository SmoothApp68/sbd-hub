---
paths:
  - "v2/js/annee.js"
  - "v2/js/bilan3d.js"
  - "v2/js/bilans.js"
  - "v2/js/bilan-mensurations.js"
  - "v2/js/corps.js"
  - "v2/annee/**"
  - "tests/banc/bilan-annee.js"
  - "tests/unit/v2-bilan-annee-3d.test.js"
  - "tests/unit/v2-bilan-juste.test.js"
  - "tests/unit/v2-bilan-video.test.js"
  - "tests/unit/v2-carnet-bilan-corps.test.js"
  - "tests/unit/v2-winter-arc.test.js"
---

# Les bilans

- **Winter Arc, un contrat facultatif** (12/12/2026, BILANS-V2 delta § 4 bis) : `profiles.winter_arc` (jsonb NULL, facultative ; NULL = pas de défi) s'écrit par `poserProfil` seulement ; UNE fonction de fenêtre, `faits.meilleureSerieDeTravail`, lue par le départ (mois d'avant `debut`, sinon la première séance du mouvement depuis `debut`) et par l'arrivée (`debut` au 20 mars qui suit, `faits.finDeWinterArc`, 27/12/2026) ; la carte de « Bilans » et l'écran `winter` de « Ton année » (l'année où il finit, avant la plaque, seulement si un mouvement a monté) LISENT, des faits sans reproche ni assiduité ; « Abandonner » = `null`. Test : `tests/unit/v2-winter-arc.test.js`.
- **« Ton corps » dans le bilan** (17/12/2026, décision d'Aurélien, ECRAN-PROFIL delta du 17/12) : facultatif, rien par défaut. Le réglage est `profiles.bilan_corps` (`Profil.bilanCorpsDe`, jamais lu ailleurs) ; UNE fonction de faits, `faits.corpsDeLAnnee` ; deux écrans seulement si choisis ET s'il y a de quoi dire (poids : courbe des moyennes mensuelles, ≥ 2 mois ; mensurations : silhouette, zones mesurées ≥ 2 fois), `annee.js` (`ecransDuCorps`) écrit les mots, aucun jugement ni couleur de gain, jamais de photo. Test : `tests/unit/v2-carnet-bilan-corps.test.js`.
- **Ton année en 3D** (11/12/2026, BILANS-V1 delta « séquence servie », BILANS-V2 §8 et §9) : `annee.js` assemble `ecran.donnees` (rien ne se calcule dans un écran), `bilan3d.js` les monte en `iframe.srcdoc` (scripts et feuilles externes, CSP sans `unsafe-inline`), chargé à la demande ; `faits.medaillesDeLAnnee` CHOISIT seulement les trois médailles du premier plan sur `medaillesDeLaListe` (aucun second calcul) ; la photo par écran passe par `Annee.partager`. **La photo et la vidéo montrent l'écran tel qu'on le voit** (17/12/2026, retour d'Aurélien) : l'écran rend LUI-MÊME son texte (`THBilanEcran.texteEnImage` : son DOM, ses feuilles et la police embarquée, par un SVG `foreignObject`, animations coupées) et son canevas 3D fondu comme à l'écran (`masque`) ; l'hôte les pose sur le fond, l'écran entier visible, sans jamais refaire un texte (texte illisible : le 3D seul). **La vidéo** (un clip par écran, jamais tout le bilan) : sous « Partager », Image / Vidéo ; elle dure la durée propre de l'écran plus 1,2 s (12 s au plus), l'écran répond à `cadre` (un `ImageBitmap` transféré) et, tant que `texteDebut` n'est pas suivi de `texteFin`, renvoie son texte rafraîchi (`texte`, 6 par seconde au plus) ; l'hôte (`bilan3d.js`) enregistre (MediaRecorder, 720 × 1280, MP4 sinon WebM) ; ni l'ouverture, ni un écran sans 3D, ni le mouvement réduit. Test : `tests/unit/v2-bilan-video.test.js`. Le service worker et `SHELL` ne bougent pas ; le lecteur 2D reste le repli. Test : `tests/unit/v2-bilan-annee-3d.test.js`. **Le vrai chiffre, partout** (23/12/2026, BIL-1 à BIL-12, BILANS-V1 delta) : UN fait de tête, `Bilans.faitDeTete` (`bilan.tete` : reps enchaînées, tonnage ou rien, jamais « 0 t »), lu par le mois, l'année 2D, l'année 3D et les plaques ; UNE charge de barre et UNE pile de machine pour les scènes (`THRendu.planCharge`, `THRendu.pile`, `THRendu.cadence`), durées = fin des gestes + `THRendu.FIN`, une scène en panne écrit son texte final ; UN partage (`Annee.envoyerLeFichier`, `porteurDePartage`) : un fichier prêt hors d'un toucher attend le toucher suivant (« Vidéo prête : envoyer »), seul `AbortError` est une annulation. Tests : `tests/unit/v2-bilan-juste.test.js`, `tests/banc/bilan-annee.js` (joué par `tout.js`).
