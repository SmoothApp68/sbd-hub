# L'écran de séance allégé (31/12/2026)

Complète : ECRAN-SAISIE-V1.md

**D'où ça vient.** Panel du 31/12 : trop de mots et de cadres autour du tableau des séries. Maquette « avant / après » validée par Aurélien le 31/12 (« Ok pour tout mais gainage et les exos comme ça doivent
tenir sur une ligne si possible »). Le tableau des séries ne change pas, un superset non plus.

## La question d'effort, une seule fois

- La barre de repos demande « 34 kg × 11. Il te restait combien de reps ? » : 0 · 1 · 2 · 3+ (en recherche de charge : 0 · 1 · 2 · 3-5 · 6-9 · 10+). Répondue, elle tient en une ligne : « 34 kg × 11 : il te
  restait 2 reps », et « Changer » la rouvre.
- « Dis-moi combien il t'en restait » se tait sous le nom de l'exercice pendant que la barre pose la question, et revient si le repos finit ou se passe sans réponse (`Rendu.majQuestionPosee`).
- En recherche de charge, l'étiquette dit « ESSAI 2 · SELON TA RÉPONSE » tant que la réponse peut changer la série.
- L'explication de trois lignes (18/12) va dans « Pourquoi ? » ; ce que veut dire « 0 » reste sous les boutons.
- « Son » quitte la barre pour le « ⋯ » de la séance (change ECRAN-SAISIE §3 bis.8). Coupé, « Son ✕ » reste dans la barre et le rétablit.

## Sous le grand chiffre

- L'étiquette de zone devient une phrase : « 9 à 12 reps, garde 1 en réserve ». Elle ouvre toujours la feuille de zone, sur 44 px. Exercice fini, sans grand chiffre, ou superset : la petite étiquette reste à
  côté du nom.
- Au poids du corps, elle dit aussi la réserve ; « À 12 reps…, je te propose plus dur » attend que la première série ait touché ce haut. En décharge : « 9 à 12 reps, décharge : 2 séries au lieu de 4. »
- Ce que le titre dit déjà ne se redit pas (`Moteur.sansRedite`) : « Tu restes à 34 kg × 12. » tombe, « Une rep de plus : 34 kg × 12. » devient « Une rep de plus. ». Égalité stricte : une phrase qui dit autre
  chose reste entière, et « Ta cible passe à… » reste (un changement du jour).
- La recherche de charge dit le court (« Je monte d'un cran. », « Même charge, une rep de plus. ») ; sa phrase entière est dans « Pourquoi ? ». Jamais « C'était facile » : les reps seules peuvent décider.

## Le chrono d'une tenue, dans sa ligne

- Gainage, planche, étirement (hors superset et routine) : le chrono est un bouton dans la ligne, à côté de la coche. Il tourne dans la même ligne : « Annuler », le temps, « visée 0:50 », « Stop ».
  Remplace la rangée sous la ligne (§3, chrono de tenue). Le mot « DURÉE » ne s'écrit plus deux fois.

## La fin d'un exercice, et un raté

- « 34 kg : 11, 11, 10 jeudi, puis 12, 11, 10 aujourd'hui. » se tait quand la ligne « Jeudi : 34 kg × 11, 11, 10 » est à l'écran et qu'une suite est dite (`Moteur.verdictDejaDit`). La suite passe en tête.
- « 7 au lieu de 11. Pour finir aujourd'hui : 32 kg, 9 à 11 reps, garde 1 en réserve. » remplace « On finit à 32 kg ». « On passe à » reste la nouvelle charge (I322). « Garde 1 en réserve » remplace partout
  « garde 1 rep sous le pied ».

## Le dessin

- Les phrases du coach : 15 px, au ton du texte. Rien sous 13 px, hors étiquettes en capitales.
- « + Série », « + Chauffe », −15, +15, « Passer », « Noter mon réglage », « Comment faire » : du texte, sans cadre, 44 px pour le doigt.
