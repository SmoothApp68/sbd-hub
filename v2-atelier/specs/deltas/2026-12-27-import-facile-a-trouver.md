# L'import, facile à trouver

Complète : ECRAN-PROFIL-V1.md

27/12/2026, maquette validée par Aurélien (https://claude.ai/artifact/17JrCzwTuDpAFWNRbz17K4). L'import de Hevy ou Strong était au bas de « Mon compte », et « Juste un carnet » ne le voyait jamais à l'inscription.
Trois endroits, le même import derrière, les mêmes mots (`Modele.IMPORTER_MES_SEANCES`).

1. **S'entraîner, avant la toute première séance.** « Importer mes séances de Hevy ou Strong › » prend la place de « Aucune séance cette semaine. », sur la semaine en cours seulement (`poserLaLigneDImport`).
   Elle part dès la première séance, faite ou importée.
   - Elle se tait tant que la carte « Ton film arrive » est montrée, et sous une réponse qu'on vient de noter : jamais deux invitations, jamais une relance juste après « Non ».
   - Elle se tait aussi pendant une séance, et tant que tout n'est pas lu : « aucune séance » n'est alors pas encore un fait.
   - Ce n'est pas une carte de l'accueil : elle n'a ni jour, ni « Plus tard ».
2. **À l'inscription, « Juste un carnet ».** L'écran « Toi », le dernier, porte la case facultative de l'ancienneté, jamais cochée d'avance. Cochée, le bouton dit « Continuer » et ouvre l'import, puis l'accueil.
   Un seul lecteur de « cet écran se quitte-t-il par l'import ? » : `Questionnaire.versLImport`.
3. **Réglages, première page.** Un groupe « Mes données » : importer, exporter. Le widget rejoint « L'app ». « Supprimer mon compte » reste dans « Mon compte ». Les pages publiques citent le nouveau chemin de l'export.

La feuille « … chez Hevy, c'est… » dit « chez Strong » quand le fichier vient de Strong.

À surveiller avec les premiers testeurs : qui essaie d'abord une séance perd la ligne de S'entraîner ; l'import reste dans Réglages.

Test : `tests/unit/v2-import-facile-a-trouver.test.js`, bancs `inscription-ecran.js` (scénario C) et la section de l'import du banc de séance.
