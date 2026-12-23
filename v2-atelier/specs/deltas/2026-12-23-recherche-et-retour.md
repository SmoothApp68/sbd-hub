# La recherche, le retour après un raté et le constat : la seconde relecture du coach (23/12/2026)

Complète : MOTEUR-PROGRESSION-V2.md §9.14 ter, §9.21, §9.39 et ECRAN-SAISIE-V1.md §3.9

La relecture du 23/12 au soir a trouvé des défauts entre des règles écrites le même jour. Aucune règle neuve ici : une seule lecture à la place de deux.

- **D'où repart un débutant après « trop lourd »** : de `chargeDuRetourDe`, la source des autres profils. 80 kg tenus puis 100 kg × 1 : 80 kg (avant : 95). 50 kg ratés deux fois : 47,5 kg (avant : 50 encore). La phrase dit le retour (« 100 kg était trop lourd : je repars à 80 kg… »).
- **La charge ratée borne la recherche, par toutes les portes** : `bordDeLaRecherche`, lue par `chargeARechercher` et par `consigneNouvelleZone`. Toutes les charges ratées d'une séance comptent (`mesureDeLaSeance().echecs`), celle de la dernière séance aussi ; la plus légère au-dessus de la charge tenue fait la borne.
- **« 0 », « 1 » et « 2 » en réserve ont un bord** (`reponseBornee`) : le saut suit l'estimation. À reps égales, moins de réserve ne propose jamais plus lourd. Sans réponse, le saut de 25 % reste (décision du 22/12).
- **La charge reprise telle quelle vise une rep de plus que la dernière fois** (`viseeDeLaRecherche`), jamais le milieu de la zone d'un coup : 100 kg × 13 demande 14 (avant : 17).
- **La baisse lit ce qui a été tenu le jour du raté** (`apresLeRate`, lue par la séance et par la fois d'après, I322) : 100 kg ratés puis 2 × 90 kg tenus : 90 kg (avant : 87,5). Seules les séries faites APRÈS le raté comptent : une série de montée ne dit rien. Une charge tenue juste sous celle du raté s'arrête au premier palier de baisse.
- **La tolérance d'un gros cran est une tolérance d'installation** (`jugerLaCharge`, `tenueRecente`) : le plancher (4 reps en Mix) ne juge que la charge jamais tenue au bas de la zone. 40 kg × 8 sur une machine, puis 3, 3, 3 : 35 kg (avant : 40 kg × 3, la charge gardée).
- **Débutant, série ratée à fond** : la réaction au raté se tait chez lui (choix écrit, §9.39) ; la phrase « à fond » (§9.14 ter) garde donc la parole, comme avant #1175. UNE lecture dit qui se tait : `rateSeTait` (plan.js). Reste : le raté de loin du débutant, traité avec la règle du mauvais jour.
- **Il ne reste que la ligne de test** : elle garde sa charge (251, D2), donc ni « On finit à X » ni « Prendre X » (`resteQueLeTest`).
- **Le constat dit les séries vraiment faites** : « 16 kg : 8, 6 le 14 janv., puis 7, 8 aujourd'hui. », et seulement si le total de reps monte. 8, 6 puis 7, 7 n'est pas une hausse : la séance se dit sans la juger. La ligne de test garde sa phrase.
- **Séance vide** : le repos court après chaque série ; la fin d'une séance ne se lit que sur une séance venue d'une routine (`reposUtile`).
- **« Annuler » les séries plus légères rend les reps d'avant** (`cartes_semaine.reculs_<bloc>.avant`, aucune colonne) : 5 / 8 / 10 revient en 5 / 8 / 10 ; une série ajoutée depuis prend les reps de la première.

Tests : `tests/unit/v2-recherche-et-retour.test.js`, `v2-repos-recharge.test.js`. Mutations : `tests/banc/mutations-recherche-et-retour.json`.
