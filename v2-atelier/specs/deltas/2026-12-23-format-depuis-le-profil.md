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
