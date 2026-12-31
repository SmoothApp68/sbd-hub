# La charge demandée juge la séance

Complète : MOTEUR-PROGRESSION-V2.md §7.5 §7.6 §9.42 bis §10.2 (et les deltas `2026-12-23-seance-jugee-sur-la-demande.md`, `2026-12-24-seance-ratee-jamais-ignoree.md`)

**Racine.** Le coach oubliait ce qu'il avait demandé. La charge de travail devenait la charge répétée de la séance (100 kg × 1, puis deux fois 60 × 15 : 60 kg) ; un 0 rep suivi de replis ratés rendait la séance neutre (100 kg redemandé, une rep de plus) ; l'histoire rejouée ne savait pas quelles séances étaient suivies (95 kg redemandé sans fin).

- **La règle.** Sous consigne, la charge demandée, si elle a été essayée, juge la séance avec la table du 23/12, 0 rep compris (`seanceALaDemande`, posée par `sansPalierRetenues`). Une série plus légère ne remplace ce résultat que si elle a tenu PLUS LOURD que ce que le raté fait proposer : la plus lourde des deux. Soulever plus ne fait donc jamais baisser la charge proposée.
- **Le 0 rep** se lit à la charge demandée, jamais à la plus légère essayée ensuite (REMPLACE le « Reste » du 24/12).
- **L'histoire rejouée** porte `sousConsigne` sur chaque séance suivie : la consigne relue est celle que l'écran a écrite.
- **Le retour à la charge de travail** demande que la séance plus légère ait été faite à la charge proposée, (`procheDeLaDemande`). Une charge estimée (« ≈ 95 kg ») n'existe peut-être pas dans la salle : la plus proche compte, pas plus loin sous elle qu'elle ne l'est sous la charge de travail (95 pour 100 : dès 90). 60 kg réussis ne prouvent rien sur 100.
- **Le cran d'une machine** (`chargesQuiFontLeCran`) : une charge n'apprend un cran que si elle n'en a sauté aucun. Un repli ou un recul, plus léger que la charge de travail de SA séance, est descendu exprès ; une recherche de charge saute deux crans ou plus (17,5 puis 27,5 kg : l'app disait « Ta machine ne permet pas un plus petit cran » et restait à 17,5 pendant six semaines ; elle propose maintenant ≈ 22,5). Un essai fait hors recherche, et une recherche qui monte d'un seul cran, restent des charges de la machine.
- **Ne change pas** : séance importée, « Sans coach cette fois », décharge, série que la personne a déclarée de test, de recul, dégressive ou « Non, ne compte pas » (elle ne juge rien, même à la charge demandée), charge demandée jamais touchée (s'alléger par choix), retour à sa charge d'avant après un essai plus lourd. Une charge prise au-dessus de la demande et abandonnée : séance neutre, la charge d'avant reste.
- **Écarté.** Un seuil « repli proche » (soulever plus baissait la consigne) ; 95 × 3 au lieu de 95 × 5 (rien ne départage quand 100 × 4 a été tenu deux fois).
- **Preuves.** Même charge au premier raté puis environ 5 % de moins : Starting Strength. Aucune source trouvée sur la série légère de fin : convention [K], relue trois fois par un contradicteur (la règle) ; la tolérance du retour et le cran des machines relus sur la PR.
- **Une aide** (machine assistée, kilos négatifs) garde la lecture d'avant : le coach suit l'aide choisie.
- **Limite.** Sur une pile à grands crans que la personne n'a jamais montrés autrement que par un repli (50 puis 40 kg), le coach propose « ≈ 45 kg » : la charge la plus proche que la salle permet compte.
- **Restes.** Un débutant dont la recherche est finie, 40 × 2 puis 20 × 15 : la recherche repart de 20 (autre lecteur, `mesureDeLaSeance`). Après quinze semaines, 97,5 proposés, 100 pris et ratés : 100 redemandé.
- Test : `tests/unit/v2-charge-demandee-juge.test.js` ; mutations : `tests/banc/mutations-charge-demandee-juge.json`.
