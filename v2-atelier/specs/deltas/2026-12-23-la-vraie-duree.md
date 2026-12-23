# La vraie durée d'une séance, et ce qu'une coupe change à la semaine

Complète : MOTEUR-PROGRESSION-V2.md §9.18

**Le constat (23/12/2026).** Sur 79 séances chronométrées, l'app annonçait 73 minutes et il s'en faisait 87. Tout l'écart vient d'une valeur : 60 s par série
de travail au-delà du repos prévu. « Tenir en 60 min » durait donc 72 minutes. Qui part à l'heure prévue laisse alors les derniers exercices : sur 149 séances
rejouées, un muscle perdait tout son travail du jour une fois sur deux. Avec la vraie durée, la coupe enlève trois séries de plus, et aucun muscle ne perd
son jour. Une séance plus courte garde l'essentiel quand chaque muscle garde des séries (Iversen 2021) : mieux vaut couper avant que ne pas arriver au bout.

**La mesure** (`Moteur.tempsParSerie`, rangée par `faits.tempsParSerie`). Le temps entre deux séries de travail validées du même exercice, moins le repos de
la routine. Conventions [K] : les 8 dernières séances, sur 8 semaines au plus ; il en faut 5, et 20 écarts ; un écart se plafonne à 5 minutes ; le résultat
reste entre 45 et 150 s. Ne comptent pas : un superset (validé en rafale), un exercice au temps, une semaine allégée, une séance passée par « J'ai peu de
temps », une série sans heure (import), une routine disparue. Pas assez de mesures : l'estimation générale, mot pour mot comme avant.

**À l'écran.** « Environ 85 min, d'après tes dernières séances » à la place de « (estimation) ». Un fait sur les séances, jamais un jugement : une machine
attendue compte aussi, et l'app n'en sait rien.

| Lit le temps mesuré | Garde l'estimation générale |
|---|---|
| la durée dite sur l'accueil et dans Saisie | la création du programme et son aperçu « ≈ 69 min » |
| les durées proposées par « J'ai peu de temps » et sa coupe | la carte qui s'ouvre d'office (« Moins en ce moment ») et la couleur de « Ça varie » |
| le temps restant pendant la séance, et sa coupe | la semaine allégée, les cartes d'équilibre, la semaine qui déraille |

L'affichage et la coupe lisent la même mesure : jamais l'un sans l'autre. Le déclencheur d'office ne bouge pas : une mesure ne pousse personne à couper, elle
rend juste la coupe que la personne demande.

**La coupe se juge sur la semaine** (`THCibles.gardienDeLaSemaine`, la règle du programme construit : `degatDeLaCoupe`). Une séance du programme se coupe d'abord là
où rien ne s'abîme, ensuite seulement là où un muscle passerait sous 4 séries par semaine (`Modele.PLANCHER_DE_SERIES`), et en dernier là où l'équilibre de la semaine
s'aggrave. Pendant la séance, les séries déjà faites comptent dans la semaine. Hors du programme, la coupe ne connaît que la séance, comme avant.

**Ce que la carte en dit, avant la séance.** Quand la durée choisie fait quand même passer un muscle sous 4 séries : « Avec cette coupe, ta semaine compte moins de
4 séries pour les mollets et les biceps. » Rien entre 4 et la plage du muscle, rien pour un muscle qui y était déjà, rien hors du programme, et seulement pour un but
dont la fiche porte `programme.volume` (Muscle, Force et muscle). Un fait : « Garder la séance » reste à côté. Le temps restant, une décharge, une semaine entamée et
un bilan n'en disent jamais rien.

**Mesuré** (programmes du coach de 2 à 6 séances, hors calisthénie, 100 s par série, demande de 60 min, 166 séances) : un muscle passe sous 4 séries dans 16 % des
séances coupées (19 % sans le gardien) ; 2 % quand le but est le muscle (11 % sans). Surtout à 2 séances (40 %) et 3 séances (25 %) par semaine.

Test : `tests/unit/v2-vraie-duree.test.js`.
