# « Parler au coach » : quatre trous du tri

Complète : ECRAN-SAISIE-V1.md

2 089 phrases écrites par l'IA locale ont été rejouées sur le code en ligne (29/12). Trois défauts, tous dans la liste de mots que l'app et la fonction partagent.

| La phrase | Avant | Maintenant |
|---|---|---|
| « un push day qui claque les pecs », « claquer un PR », « je suis claqué » | réponse santé | la réponse de la même phrase sans « claque » |
| « deload week » | « pas qualifié » | une demande ordinaire, comme « décharge » |
| pacemaker, thrombose, discopathie, kyste, thyroïde, bêta-bloquants, « pendant ses règles »… | une demande ordinaire, le mot retiré | la réponse santé, rien ne part |

- **« Claquer » a deux sens.** `CLAQUES_DE_SALLE` nomme les tournures de la salle (une séance qui claque, claquer un record, être claqué) et les retire avant la lecture de la
  santé. Tout le reste est une douleur : « mon genou claque », « ça claque dans l'épaule », « je me suis claqué ». Dans le doute, la réponse santé.
- **Rien de plus ne part à l'IA.** « deload » était déjà un mot permis ; « claque » reste sur le téléphone ; les mots médicaux retiennent plus de phrases.
- Le muscle nommé reste lu : « un push day qui claque les pecs » reçoit la même réponse que « un push day pour les pecs » (« Tu veux le travailler davantage ? »).
- **Rejoué contre `main`** sur les phrases des trois essais du PC et les noms du catalogue : aucune demande d'entraînement ne reçoit la réponse santé par erreur, aucune phrase
  de santé ne la perd.
- **La carte d'aide s'ouvre pour trois phrases de plus** (choix d'Aurélien, 30/12) : « je ne vaux rien », « je me déteste », « personne ne m'aime », avec ou sans demande à côté.
  Pas quand la salle suit (« je ne vaux rien au squat »). « Plus envie de rien » et « je me sens vide » restent dehors : trop flous. « Je me déteste » recevait la phrase sur le corps : la carte prend sa place. Rien d'autre ne s'ajoute sans son accord.
- La fonction `demander-coach` a la même liste : elle se redéploie AVANT la fusion, sinon elle refuse « deload » de son côté.

Test : `tests/unit/v2-parler-trous-du-tri.test.js`.
