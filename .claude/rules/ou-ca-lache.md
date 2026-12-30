---
paths:
  - "v2/js/ou-ca-lache.js"
  - "tests/unit/v2-ou-ca-lache.test.js"
  - "v2-atelier/specs/deltas/2026-12-26-ou-ca-lache-et-la-suite.md"
---

# « Où ça lâche ? » et sa suite

**UN module décide** (26/12/2026, `v2-atelier/specs/deltas/2026-12-26-ou-ca-lache-et-la-suite.md`) : `v2/js/ou-ca-lache.js` (pur) porte la table, l'échange, le compte des semaines, le bilan et les
mots ; `app.js` lui passe les faits et écrit.
- La question vient APRÈS les premiers essais du coach (deux tours de l'escalier), une fois par barre, et seulement si CHAQUE réponse mène quelque part (`issue`, `seDemande`).
- « En cours » se LIT (la routine porte la variante, la barre est au programme) : aucun drapeau à tenir à jour. Tout ce qui change un exercice tout seul saute celui d'un essai (`avecLesEssais`).
- L'échange est un « oui » du journal unique (`journal-seances.js`, `piste:<barre>`) : jamais une façon à soi de rendre l'ancien exercice.
- Un soulevé de plus ne prend que la place d'un exercice du même geste (le roumain), jamais le jour du squat ; une variante du squat ou du couché reste dans la séance de sa barre.
- Une réponse ajoutée à la table se rejoue sur les programmes que l'app crée, pas seulement sur une routine de test.
- Aucune étude ne prouve ces échanges : ne jamais les dire prouvés, ni « grâce à ».

Test : `tests/unit/v2-ou-ca-lache.test.js`.
