# Ouvrir l'app de dehors : notification, raccourci, partage, écran verrouillé (23/12/2026)

Complète : ECRAN-SAISIE-V1.md

- **Une notification touchée, l'app déjà ouverte** : le service worker le dit à la page (`ouvrir`), qui change d'écran elle-même. La recharger
  coupait la montre et le repos. Sans réponse en 1,5 s, il recharge à la bonne adresse.
- **Le raccourci de l'icône** agit dès que l'app est affichée ; il n'attend plus la synchronisation. Un geste de la personne pendant la lecture
  des routines l'annule.
- **Un fichier partagé** s'ouvre tout de suite sur l'écran de l'import, qui dit qu'il attend, et se lit quand les séances sont à jour. Il ne
  s'oublie qu'une fois lu ou reconnu mauvais : sans réseau, il reste. Un second fichier n'écrase pas le premier. Une page d'un autre site ne
  dépose rien, et l'aperçu dit « Reçu d'une autre app ou d'un site. »
- **La carte de l'écran verrouillé** se redit quand la séance change (`sauverSeance`), et se retire quand l'app s'ouvre ou change de compte.
- **« Montrer quand je m'entraîne »** se règle même notifications éteintes sur cet appareil : le réglage vaut pour le compte.
- **Un nouveau mot de passe** éteint les notifications de tous les autres appareils (téléphone perdu).
- **Un widget déjà relié** ne change pas de lien sans le demander.

Tests : `v2-push`, `v2-raccourcis-icone`, `v2-fichier-recu`, `v2-repos-natif`, `v2-montre-native`, banc `partage.js`.
