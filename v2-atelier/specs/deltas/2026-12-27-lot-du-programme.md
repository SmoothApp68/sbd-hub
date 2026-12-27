# Le lot du programme : programme neuf, but Forme, fin de phase (27/12/2026)

Complète : MOTEUR-PROGRESSION-V2.md.

Aussi : CADRAGE-V2 (§3.1 bis), ECRAN-SAISIE (§7 septies.4 et §3 ter.5), et les deltas `2026-12-23-changer-de-but.md` et `2026-12-25-forme-memes-machines.md`.
Maquettes validées par Aurélien le 26/12 : cardio au but Forme, fin de phase, « avant / côté / arrière ».

## 1. Un programme neuf arrête les blocs en cours (§9.22)
- **Cause** : le bloc de l'ancien dossier continuait. Sa décharge et sa carte de fin tombaient sur le nouveau programme.
- Créer un programme arrête chaque bloc en cours, une fois toutes ses séances écrites. L'aperçu le dit avant : « Ta phase en cours s'arrête quand tu crées ce programme. » Un bloc déjà fini se range comme fini, sans phrase.
- Un programme pour un sport est une parenthèse : il n'arrête rien. « Garder mes séances » non plus (I37 reste vrai).
- À un changement de but, chaque bouton dit ce que devient le bloc : il se termine comme prévu si on garde, il s'arrête si on refait. Un programme de force dit « phase », comme sur ses autres écrans.

## 2. Des séances qui tournent (carnet importé)
- A et B faites trois fois par semaine remplissent trois jours. L'aperçu ne dit plus qu'il en manque : « Tu alternes 2 séances. Je t'en construis 3 différentes. » Le programme neuf d'abord, les siennes à un toucher (choix d'Aurélien, 26/12).
- La première séance proposée après l'import est celle qui suit d'habitude la dernière faite (`Routines.suiteHabituelle`), seulement si chaque séance du dossier a été faite au moins quatre fois.

## 3. Forme : les épaules, et un muscle à zéro
- La poussée au-dessus de la tête entre à la séance B (15 séries au lieu de 13) et à celle qui a le moins de séries dans les autres formats. Six mouvements deviennent sept (§9.36). *Pratique de coachs*, pas une règle prouvée.
- C'est une place facultative (`Generateur.PLACES_FACULTATIVES`) : elle part entière quand la séance dépasse la durée choisie, avant toute coupe ailleurs.
- « Ma semaine » ne reproche plus un muscle que le coach laisse lui-même à zéro : elle dit que le programme n'en prévoit pas, et propose de corriger seulement si le programme refait corrige.
- Les muscles de l'épaule s'écrivent « avant », « côté », « arrière de l'épaule », une seule source (`Semaine.LIBELLES_MUSCLE`).
- « Les deux » à six séances : le troisième jour de jambes n'a plus ni seconde presse ni hip thrust (25 séries de fessiers sans que la personne les ait choisis).
- Une troisième élévation latérale prend la machine avant l'élastique.
- Les jours : le nombre dit est celui du bouton. « Sur tes 8 dernières semaines d'entraînement, c'était plutôt 2. »

## 4. Forme : 10 min de cardio facultatives (§9.36, §9.38)
| Question | Règle |
|---|---|
| Combien | la fiche du but le porte (`programme.cardio`) : 10 min |
| Quel appareil | vélo, puis rameur, parmi ce qu'elle a ; rien à la maison. Même ordre pour les 15 min de l'entretien (remplace rameur puis vélo) |
| Où | à la fin de chaque séance où il tient dans la durée choisie, chauffes comprises ; partout sans durée. Il ne retire jamais un exercice, les épaules facultatives comprises |
| Pour qui | ni sport principal, ni « Juste un carnet », ni 60 min de cardio par semaine notées à côté de la musculation sur quatre semaines, ni séances gardées qui portent déjà du cardio |
| Programme déjà là | jamais changé seul : un lien dans « Ma semaine », qui nomme la séance et montre l'avant / après |

- À 60 min, avec 2 ou 3 séances, la réponse à « Mon temps » décide. « J'ai de la marge » ou pas de réponse : toutes les séances (la B seule à 65 ans et plus). « C'est mon maximum », « J'ai moins de temps », « Ça varie » : aucune, le programme de musculation remplit déjà l'heure. La maquette du 26/12 disait « une seule séance a la place » : elle ne comptait pas que rien ne lui cède sa place. Jamais à 30 min ; à 45 min, seulement avec 4 séances ; à partir de 75 min, partout.
- Laissé de côté (« Pas maintenant » dans la feuille, ou enlevé de toutes les séances avant « Créer ») : ni lien ni ligne pendant le silence des cartes (4, 8 ou 12 semaines selon le réglage, le double au second refus). `cartes_semaine.cardio_facultatif`. Quatre refus de suite : plus proposé, comme les autres cartes (`2026-12-26-ce-que-le-coach-a-retenu.md`) ; la page du Profil l'écrit « Ajouter du cardio à mes séances » et l'efface.
- Le cardio fait **dans** les séances de musculation ne compte pas dans les 60 min : sinon refaire son programme enlèverait le vélo qu'on fait déjà.
- En séance : « Si tu veux : 10 min, à une allure où tu peux parler. » Seulement la ligne que le coach pose (appareil et durée, `Generateur.estLeCardioDuCoach`) ; 30 min de rameur mises par la personne gardent « Durée · Distance ».
- Il ne compte pas dans « 0 sur 13 séries ». Une séance finie sans lui : aucun mot.
- Au but Forme, le cardio se compte en minutes : aucune distance n'est jamais réclamée, ni en fin de séance ni dans « Ce qui manque ».
- « Il te reste 140 min cette semaine » devient « Marcher d'un bon pas, pédaler, nager : tout compte. »
- 65 ans et plus : l'exercice d'équilibre reste quand le temps manque, à la construction, dans « J'ai peu de temps » et en séance. Une seule liste (`gardesQuandLeTempsManque`).

*Statuts.* 150 min par semaine : recommandation (OMS 2020). 10 min en fin de séance pour commencer : manuels de coachs. Vélo avant rameur, 60 min à côté : convention.

## 5. Fin de phase : une barre qui n'a pas monté (§9.22, §9.32)
**Quand.** Squat, couché, soulevé, militaire. Deux phases finies qui se suivent, au moins deux séances chacune, même zone de reps, aucune en montée, et aucune séance n'a dépassé ni la première des deux phases, ni la première de sa propre phase (kilos, ou reps à kilos égaux). Une phase qui repart plus bas puis retrouve l'ancienne charge montre « 97,5 → 100 » : on n'y ajoute pas « pas monté ». La ligne écrit « 100 kg × 4 depuis deux phases » si la valeur est la même.

**Ce qui fait taire la phrase**
- La barre a monté dans une autre de ses zones.
- Elle a levé plus, sans perdre de reps, hors des séances comparées : pendant une décharge passée, entre deux phases, ou après la fin tant que la carte est ouverte. Un essai à une rep n'est pas une montée.
- Plus de 28 jours sans la barre (`SEUIL_DE_LA_COUPURE`, la même coupure que le point des 8 semaines).

**Où ça mène**
| La carte | Ce qu'elle propose |
|---|---|
| propose la semaine de mesure (2ᵉ, 4ᵉ, 6ᵉ phase) | la mesure, bouton jaune sous sa phrase ; « Commencer une phase » passe en contour |
| ne la propose pas | « En faire ma priorité › » sous la première barre concernée |

- Le lien ouvre l'avant / après de « Ma priorité » et n'écrit qu'au « Changer ces séances ». Il n'existe que si l'avant / après changerait vraiment une séance : pas pour un débutant, en sèche, séance pleine, une barre ou une figure déjà choisie, « Où ça lâche ? » ou un essai du coach en cours sur cette barre.
- À partir de la 4ᵉ phase, la phrase dit « Deux phases de plus sont faites » : la ligne au-dessus peut dire « depuis quatre phases ».
- « Le coach n'avait fait aucun pari » ne s'écrit plus.

*Statuts.* Attendre une tendance, un changement à la fois, une série de plus sur la barre : pratique de coachs. « Deux phases » : convention.

## Ce qui reste, noté
- La carte d'un bloc ne lit pas la semaine de décharge passée (« Continuer ») dans ses lignes : « 100 kg × 4, inchangé » peut rester à côté de 105 kg × 4 faits cette semaine-là.
- Les séries ajoutées quand on garde ses séances qui tournent : l'app compte chaque séance une seule fois par semaine. Pas changé ici.
