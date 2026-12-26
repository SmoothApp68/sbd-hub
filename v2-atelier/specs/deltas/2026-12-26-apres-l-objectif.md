# Après l'objectif : la suite quand il est atteint, et le coach qui assume sa date — 26/12/2026

Complète : MOTEUR-PROGRESSION-V2.md §9.25

**Décision d'Aurélien (26/12/2026, maquette validée).** La carte de la page de l'exercice s'appelle « Ton objectif ». Aucune charge, aucun pari et aucune colonne ne changent.

| Moment | Ce que dit la carte | Le bouton |
|---|---|---|
| atteint | « Atteint le 24 décembre. Tu partais de 90 kg × 5. » | « Objectif suivant » |
| date passée | « Le coach misait sur fin novembre 2026. Pas encore atteint. », puis « Au rythme d'aujourd'hui : fin janvier. » | « Changer l'objectif » |

- **Le départ** est `depart_kg`, le record « au moins N reps » de la pose. Inconnu, ou pas sous l'objectif : la phrase ne s'affiche pas.
- **« Objectif suivant »** ouvre la feuille habituelle, champs vides : le coach ne propose ni charge ni date, rien ne monte tout seul. Un objectif déjà atteint, retapé tel quel, se refuse avec
  « Déjà fait : … » (avant, la feuille se fermait sans rien dire).
- **La date est le pari du coach**, jamais un délai de la personne : passée, c'est lui qui la prend à son compte. L'app ne demande pas ce qui a gêné. « On verra s'il tombe juste » disparaît
  ce jour-là : on a vu.
- « Juste un carnet » : ni date ni pari, donc rien pour la date passée ; « Atteint » et la suite s'y montrent.

**D'où ça vient.** Montrer le chemin puis demander la suite est une pratique de coachs. Que regarder le chemin parcouru aide à continuer est *incertain* : une série d'expériences, effet mesuré à trois
jours, aucune réplication trouvée. Aucune étude trouvée sur ce qu'un pratiquant doit faire après un objectif de charge : ne rien en dire de prouvé.

**Écarté** : une charge suivante proposée d'office (remonter la barre aussitôt est le piège que les coachs citent) ; « Le garder » (la carte n'aurait rien à faire).

Test : `tests/unit/v2-apres-l-objectif.test.js`, `tests/unit/v2-objectif-date.test.js`.
