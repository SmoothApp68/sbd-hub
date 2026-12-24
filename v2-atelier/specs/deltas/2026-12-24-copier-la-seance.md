# « Copier la séance » (24/12/2026)

Complète : SOCIAL-V1.md

Maquette validée par Aurélien le 24/12/2026 (« Oui, code-le »).

1. Un seul bouton, « Copier la séance », sous le détail d'une séance chez un ami mutuel (il remplace « En faire une routine ») et sur une carte de Découvrir quand l'auteur montre ses exercices.
2. L'aperçu montre ses exercices et MES charges, lues sur le plan que cette séance donnerait (`planDeSeance`). Un exercice jamais fait dit « première fois ». Ses charges ne sont jamais copiées ni montrées ici.
3. Chez un mutuel : exercices, ordre, supersets, nombre de séries de travail. Dans Découvrir : la liste et l'ordre seulement (décision du 19/12) ; le nombre de séries est celui que le coach donne à un exercice ajouté.
4. Un exercice absent de ma salle est signalé, avec « Changer ». Un exercice que mon catalogue n'a pas (ou un nom porté par deux exercices) est dit et laissé de côté, jamais deviné.
5. « Dans ta semaine » : « À la place de X » ou « En plus », seulement si une séance suit et que des muscles se croisent (ceux qui comptent pour 1). Le coach conseille « à la place » quand la moitié au moins des séries de X travaille ces muscles, sinon « en plus ». Cette moitié est une convention à nous, aucune étude ne la teste.
6. « À la place de X » s'écrit avec la séance : geste `a_la_place` (`{ geste, routine }`, `sessions.gestes`). `Modele.routineTenue` est sa seule lecture : la prochaine séance avance, la semaine qui déraille ne la dit pas manquée, « Tes jours » ne la dit pas sautée. `routine_id` reste vide : les écarts, la zone et les statistiques de X ne bougent pas.
7. « Commencer » démarre une séance sans routine. « Garder en routine » crée une routine modifiable, hors du programme.
8. « Juste un carnet » : ni question, ni charge proposée.
9. Une séance privée ne se copie pas (la base ne rend pas sa structure). L'auteur n'est pas prévenu.
