# Une case illisible, le retour sous une feuille, « 1 rep » (23/12/2026)

Complète : ECRAN-SAISIE-V1.md, VOIX-DU-COACH-V1.md

Seconde relecture du 23/12/2026 au soir (SWK-2, SWK-3, CHA-10).

- **Une valeur illisible se refuse dans TOUTES les cases qui se tapent** : charge, reps, distance, dénivelé, étages, pente. « 5,,2 » n'est
  ni 5,2 ni une case vide : la ligne le dit, et le chiffre gris de la dernière fois ne prend pas sa place au ✓. Une valeur négative aussi,
  sauf une aide. Sur une série déjà validée, la valeur enregistrée ne bouge pas (`faits.refusDeSaisie`, `surChamp`).
- **Le retour du téléphone ferme d'abord ce qui s'est ouvert en dernier** (`Routeur.premiereGardeBloquante` lit les gardes de la dernière à la
  première) : « Me peser » sur le récap se ferme avant le récap. Aucune garde ne regarde elle-même si une feuille est ouverte.
- **« 1 rep », jamais « 1 reps »** dans les phrases du moteur : un nombre qui varie passe par `repsCitees`.

Tests : `v2-gestes-de-seance`, `v2-routeur`, `v2-mesures-affichees`, `v2-questionnaire-ecran`.

Aperçu du programme : l'effet de « À fond » (`Construction.phraseDuReglage`) reste devant, une phrase à la fois, après une priorité sans effet et un
muscle sous 4 séries ; il ne se range pas sous « Comment il est construit ».
