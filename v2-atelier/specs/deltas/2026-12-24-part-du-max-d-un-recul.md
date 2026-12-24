# La part du max dite sous une série plus légère

Complète : MOTEUR-PROGRESSION-V2.md (§9.29, le recul sur le max du jour).

« Recul : 85 kg, 79 % de ton max aujourd'hui », avec un max d'environ 115 kg : 85 sur 115 fait 74 %. Le pourcentage était celui de la table,
la charge celle d'après la correction personnelle (5 % de moins). La charge est juste et ne change pas ; seuls les mots changent.

- En tête, la part est celle de la charge montrée dès que la correction (ou le plafond d'un recul de moins de reps) l'écarte de la table :
  `pctDit`, calculé par `reculSurLeMaxDuJour`. Sans correction, rien ne change.
- Dans « Pourquoi », la charge se dit après la correction : « … c'est 79 %. Ta dernière série à 90 kg a fait 5 reps pour une cible de 8 :
  je te compte 5 % de moins, donc 85 kg. »

Test : `tests/unit/v2-recul-max-plan.test.js`, `tests/unit/v2-recul-max-du-jour.test.js`.
