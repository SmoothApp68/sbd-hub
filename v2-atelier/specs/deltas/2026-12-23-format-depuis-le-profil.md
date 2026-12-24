# « Format de la semaine » depuis le Profil

Complète : ECRAN-PROFIL-V1.md

Maquette « choisir son format de semaine », §3, validée le 23/12/2026.

- Profil › Mon programme › « Format de la semaine » : visible seulement si le programme construit par le coach existe et si le but et le
  nombre de séances ouvrent un choix (`Generateur.formatsDe`). La ligne ne dit pas de valeur : les séances du dossier peuvent venir d'un
  historique ou avoir été modifiées, elles n'ont pas forcément le format écrit au profil.
- Même feuille que dans l'aperçu (`rendreChoixDuFormat`), puis « Avant / après » : à gauche les séances du dossier, à droite celles que le
  coach construit. Rien n'est écrit avant « Remplacer mes séances » ; « Garder mon programme » ferme.
- Remplacer : rien n'est jamais supprimé. Chaque séance qui va changer est d'abord copiée dans le dossier « Anciennes séances ». Les
  routines au même nom, puis celles dont le nom a été posé par le coach (`Generateur.estNomDuCoach`), sont réécrites en place (les séances
  faites gardent leur lien). Une séance au nom de la personne n'est jamais réécrite ; elle et les séances en trop sont déplacées entières
  dans « Anciennes séances », et l'écran les nomme avant d'agir. Les séances en plus sont créées ; l'ordre est rangé ; le format s'écrit au
  profil (`format_semaine`, facultative). Le bloc en cours continue. Les jours prévus des routines réécrites restent.
- Sur un exercice présent avant et après, suivent : la note, le repos, les charges écrites, les échauffements de la personne, les séries plus
  légères et les dégressives, et le superset quand tous ses exercices sont dans la même séance (`Routines.lignesAReprendre`,
  `Routines.reprendreLesReglages`). La structure (séries, reps) est celle du format choisi.
- « Anciennes séances » ne se propose jamais comme prochaine séance (`Routines.routineSuivante`).
- Après un envoi coupé, le bouton dit « Fermer » (plus « Garder mon programme ») et l'écran dit que le changement n'est pas fini.

Test : banc `retrouver`, contrôles « [R60] K » ; `tests/unit/v2-format-garde-les-reglages.test.js`.

## Un changement coupé, une réponse perdue, les jours prévus (24/12)

- Une séance rangée dans « Anciennes séances » ne se propose plus et ne compte plus dans la semaine : UNE lecture, `Routines.enService`.
- Les jours prévus d'une séance qui quitte le programme passent à la neuve qui n'a pas de paire. Un nom du coach se reconnaît sans son préfixe de jour.
- Tant que le changement n'est pas fini, les séances d'avant, leurs copies et les séances créées restent notées sur le téléphone (`th-v2-format-inacheve`,
  effacée avec le compte) : un nouvel essai, app relancée comprise, ne perd aucun réglage et ne double rien.

## Ce qui est écrit entre-temps reste (24/12, relecture R35)

Un changement repris plus tard ne lit une séance gardée sur le téléphone que si la base porte encore exactement ce que l'essai y a écrit
(`Routines.signatureDeRoutine`, notée avant chaque envoi). Sinon la base fait foi : jamais partie, retouchée ici ou sur un autre appareil,
elle se lit telle qu'elle est et reçoit une copie neuve ; supprimée, elle n'est plus reprise. Un programme dont aucune séance gardée n'existe
plus oublie le changement. Quitter le compte pendant un envoi arrête les envois et n'écrit plus rien sur le téléphone.
Les séances sont relues à chaque « Remplacer mes séances » : ce qu'un autre appareil a écrit entre-temps n'est pas perdu.

- « Après » annonce le nom qui sera écrit, y compris après une coupure : la séance réécrite libère le nom qu’elle porte aujourd’hui.
