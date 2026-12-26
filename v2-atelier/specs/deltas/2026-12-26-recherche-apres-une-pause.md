# La recherche de charge après une pause — 26/12/2026

Complète : MOTEUR-PROGRESSION-V2.md (« Delta du 23/12/2026 — la charge trouvée »)

**Le défaut.** 80 × 10, 90 × 2, 92,5 × 2, puis 30 jours sans l'exercice : la recherche rouverte d'un débutant proposait 105 kg. Deux causes : la pause n'était pas lue, et une charge
ratée ne bornait plus la montée au bout de 21 jours comptés depuis aujourd'hui.

**La règle, une seule pour les deux recherches** (`chargeARechercher`, `rechercheDepuisLeFait`) :
1. Au-delà de la coupure de la reprise (28 jours, `SEUIL_DE_LA_COUPURE`, la première ligne de `DOSES_DE_REPRISE` ; aucun seuil neuf), une charge « trop légère » se reprend telle quelle. La question
   de l'app rouvre le saut dès la première série (`verdictApresLaPause`).
2. L'âge d'une charge ratée se compte depuis la séance d'où l'on repart, jamais depuis aujourd'hui (`bordDeLaRecherche`).

**Mesure.** 16 000 consignes sur un passé figé, pauses de 2 à 80 jours : 190 départs baissent, aucun ne monte, rien d'autre ne bouge.

**Même PR, le « Pourquoi » d'une consigne qui n'a que sa ligne haute.** Quand toutes les séries se font à la charge haute, la consigne n'a pas de `ligne` : `ligneDeLaConsigne` plantait et la
feuille perdait ses paragraphes. Elle dit maintenant la charge demandée (« 112,5 kg × 7 »). Aucune charge ne change.

Test : `tests/unit/v2-recherche-apres-une-pause.test.js`.
