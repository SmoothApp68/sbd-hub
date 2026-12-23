# « Format de la semaine » depuis le Profil

Complète : ECRAN-PROFIL-V1.md

Maquette « choisir son format de semaine », §3, validée le 23/12/2026.

- Profil › Mon programme › « Format de la semaine » : visible seulement si le programme construit par le coach existe et si le but et le
  nombre de séances ouvrent un choix (`Generateur.formatsDe`). La ligne ne dit pas de valeur : les séances du dossier peuvent venir d'un
  historique ou avoir été modifiées, elles n'ont pas forcément le format écrit au profil.
- Même feuille que dans l'aperçu (`rendreChoixDuFormat`), puis « Avant / après » : à gauche les séances du dossier, à droite celles que le
  coach construit. Rien n'est écrit avant « Remplacer mes séances » ; « Garder mon programme » ferme.
- Remplacer : les routines du dossier sont réécrites en place (même routine, donc les séances faites gardent leur lien), d'abord celle du
  même nom, puis dans l'ordre ; les séances en plus sont créées, les routines en trop supprimées ; l'ordre de la semaine est rangé ; le
  format s'écrit au profil (`format_semaine`, facultative). Le bloc en cours continue. Les jours prévus des routines réécrites restent.

Test : banc `retrouver`, contrôles « [R60] K ».
