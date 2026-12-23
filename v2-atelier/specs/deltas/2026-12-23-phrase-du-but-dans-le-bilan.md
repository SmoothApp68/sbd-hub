# La phrase d'ouverture du bilan suit le but

Complète : BILANS-V1.md (« L'ouverture », « L'équivalence »)

**Le constat (23/12/2026).** Le bilan disait « Ton année sous la barre. » à presque tout le monde. Maquette validée par Aurélien le 23/12/2026.

**La règle.** Une phrase par but, écrite dans la fiche de spécialité (`annee` : la suite de « Ton année », et si elle nomme la barre).

| But | Ouverture | À la salle |
|---|---|---|
| Force, Les deux | Ton année sous la barre. | ≈ 11 jours entiers sous la barre. |
| Muscle, sans but | Ton année, série après série. | ≈ 11 jours entiers, série après série. |
| Calisthénie | Ton année au poids du corps. | ≈ 11 jours entiers au poids du corps. |
| Forme | Ton année en mouvement. | ≈ 11 jours entiers en mouvement. |

- Une phrase qui nomme la barre ne se dit qu'à qui a fait au moins une série de travail à la barre dans l'année (`bilan.aLaBarre`, le matériel de
  l'exercice, pas seulement les quatre grandes barres). Sinon : la phrase de Muscle.
- UNE source, `Modele.suiteDeLAnnee(objectif, aLaBarre)`, lue par l'ouverture (2D, 3D et image partagée), l'écran des heures et la carte
  « Ton année » de Progression.
- L'ouverture en 3D ne montrait que « 2026 » gravé : la phrase s'y lit désormais sous la plaque.

Test : `tests/unit/v2-phrase-du-but-dans-le-bilan.test.js`.
