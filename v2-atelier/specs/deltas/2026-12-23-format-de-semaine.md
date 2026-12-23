# Choisir son format de semaine

Complète : QUESTIONNAIRE-COACH-V2.md

Maquette validée par Aurélien le 23/12/2026 (audit-sortie/q33-formats). Décisions : termes anglais gardés, le niveau conseille et ne ferme rien, le choix
ne s'écrit que sur « Prendre ce format ».

- UNE table, `Generateur.FORMATS`, ouverte par la fiche du but (`programme.formats` : `muscle` pour Muscle et sans objectif, `forme` pour Forme à 2 et 3 séances).
  Force, Force et muscle, Calisthénie : la semaine reste construite comme avant. Le débutant garde son gabarit écrit à la main (pas de choix pour lui).
- Le premier format d'une ligne est le conseillé : il construit le programme de toujours et ne s'écrit pas (`profiles.format_semaine` = NULL, v2_191,
  facultative). Une clé qui ne va plus avec le but ou le nombre de séances est ignorée.
- Dans l'aperçu d'un programme construit (pas quand il reprend tes séances) : le format et « Changer de format ». La feuille montre, pour chaque format
  (`Construction.comparerLesFormats`, les vraies constructions), les séries par muscle contre le conseillé, les muscles sous 4 séries, ceux vus une fois
  (Forme : le haut et le bas du corps). Rien n'est écrit avant « Prendre ce format ».
- Reste : « Format de la semaine » depuis Profil › Mon programme (remplacer les séances d'un programme existant), pour la suite.

Test : `tests/unit/v2-format-de-semaine.test.js`.
