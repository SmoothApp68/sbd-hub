# Les pages légales disent ce que l'app fait

Complète : ECRAN-PROFIL-V1.md · SOCIAL-V1.md §1

- **Les chemins** (M68) : tout chemin de menu cité par `mentions.js` part de « Profil › Réglages (la roue) ». Il s'écrit une fois
  (`REGLAGES`, `EXPORTER`, `SUPPRIMER`) ; le test vérifie que chaque groupe cité existe dans les Réglages.
- **Les photos de progression** (M69) : la page dit qu'elles restent sur le téléphone, avec ce qui les efface.
- **Qui voit tes séances** (M70) : deux blocs, « Qui voit tes séances » et « Découvrir et la recherche ». Les phrases du réglage « Compte
  privé » vivent dans `Profil.COMPTE_PRIVE_DIT`, les niveaux dans `Profil.APERCUS_INCONNUS` ; l'écran Amis et la page les lisent tous deux.
  Changer l'une de ces phrases demande de relancer `node v2-atelier/outils/pages-publiques.js`.
- **Des adresses qui se touchent** (L43) : `THMentions.morceaux(bloc)` coupe un texte en morceaux, avec ou sans lien ; la feuille de l'app et
  les pages publiques lisent la même fonction. « Tes droits » passe avant les blocs Garmin, qui restent.
- **Pas touché, pour le juriste** (M71) : conditions d'utilisation, adresses des hébergeurs, base légale et durées, « Nous », âge.

Test : `tests/unit/v2-pages-legales-justes.test.js`.
