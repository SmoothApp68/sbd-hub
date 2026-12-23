# « Sur ses traces » remplace « Se comparer sur la période »

Complète : SOCIAL-V1.md

**Décision d'Aurélien (23/12/2026)** : entre amis, le poids n'est pas ce qu'on compare ; on compare où chacun en est. La maquette « Sur ses traces » est validée le
même jour. L'écran `/a/<pseudo>/comparer` ne montre plus ni totaux (séances, tonnage, séries, reps), ni ordre « à poids de corps égal ».

## Ce que l'écran montre
1. **Deux carnets calés sur le même niveau, pas sur la même date.** « Tu es à 9 tractions. alizee y était en août. », puis la suite réelle de son carnet, semaine
   après semaine. Dans l'autre sens, « Sur les tiennes » : où en est l'ami, quand tu y étais, et ta suite. Un sens sans croisement est grisé.
2. **Vos échelles en commun** : la marche la plus haute de chacun ces 3 derniers mois.
3. **Depuis 3 mois, chacun face à son départ** : seulement quand les deux ont monté (n'en montrer qu'un dirait que l'autre n'a pas bougé).

## Les règles (`v2/js/traces.js`, une seule fonction pour les deux personnes)
- **Ce qui se compare** : barre, haltères, disques, kettlebells, poids du corps, échelles. Jamais une machine ni une poulie, jamais un étirement ou du cardio.
- **Le niveau d'aujourd'hui** : la meilleure série de travail des 3 derniers mois. À la barre et aux haltères, le max estimé range les séries (il n'est jamais affiché) ;
  au lest, le lest puis les reps ; à l'aide, moins d'aide d'abord, quel que soit le signe noté.
- **« Il y était »** : le premier jour où l'autre a fait AU MOINS cette charge ET AU MOINS ces reps, ou une marche plus haute. Déjà au-dessus à sa première séance notée :
  aucune date n'est inventée, l'exercice n'est pas proposé.
- **La suite** : ses premières fois au-dessus de ce niveau, pendant l'année qui suit (à défaut, la première d'après).
- **Les échelles** : deux exercices d'une même marche ne se comparent pas, chacun est nommé ; jamais des reps à des secondes ; deux élastiques sans kilos ne se rangent
  pas ; au muscle-up, tirer ne se compare pas à pousser.
- **Mots** : à la barre et aux haltères « même charge », jamais « même force ». Jamais qui est devant, un score, un rang, une absence, un conseil de faire pareil.

## Ce que la base rend (v2_190, `social_series_communes`)
Les séries de travail datées d'un mutuel, sur les exercices demandés. Les mêmes portes que `social_detail_seance` (séance terminée, jamais privée, jamais une série
hors calcul) et, comme elle, sans limite de date. Mon propre carnet (`faits.carnetPartage`) écarte aussi mes séances privées. `social_periode` reste en base pour les
versions de l'app encore en cache.
