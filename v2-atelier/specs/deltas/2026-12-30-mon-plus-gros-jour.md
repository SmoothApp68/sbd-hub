# Mon sport principal : plus gros jour, temps maximum, sports de tout le corps, renfort (30/12/2026)

Complète : 2026-12-26-mon-sport-principal.md, MOTEUR-PROGRESSION-V2.md.

1. **« Mon plus gros jour »** (maquette validée par Aurélien le 26/12), facultatif, dès deux jours fixes : `cartes_semaine.autre_sport.gros_jour`, un des jours fixes. S'il est dit, seuls sa veille et son lendemain écartent la zone fatiguée, plus le jour même de tout sport ; sinon chaque jour de sport garde sa veille, comme avant.
   - Une seule liste de jours protégés, `pourquoiEviter(sport, jour)`, lue par la séance du jour, les jours conseillés, la phrase du programme et la place du renfort.
   - Une séance ne se décale qu'une fois, SAUF la veille et le jour du plus gros jour, où elle attend encore ; et un jour de sport ordinaire ne prend plus d'avance sur elle. Sans ça, l'autre jour de sport la poussait justement sur cette veille (trouvé par le contradicteur). Rejoué sur 13 890 semaines types, douze semaines chacune : séances de jambes la veille ou le jour du plus gros jour, 25 101 sans le dire, 4 587 en le disant ; autant de séances de jambes en tout. Avec cinq séances par semaine, quelques emplois du temps y perdent encore (420 sur 13 890).
   - Séances corps entier : le lendemain est un second choix, jamais dit « mal placé ».
   - La création d'un programme évite toujours tous les jours de sport, plus gros jour dit ou non.
   - Un seul jour ; un autre le remplace ; le retoucher l'enlève ; retiré des jours fixes, il tombe avant « Enregistrer ». Rangée absente si le sport ne fatigue rien.
   - Séances corps entier, ou jours déjà prévus : des jours conseillés, aucune promesse de décalage.
   - Rejoué : foot mardi, jeudi, dimanche, quatre séances le lundi, mercredi, vendredi et samedi. Passé les deux premières semaines, les jambes tombent mercredi et vendredi, le haut lundi et samedi, chaque semaine.
2. **« C'est mon maximum »** (`Moteur.disaitSonMaximumDeTemps`) et séance réglée plus longue que le plus grand de sa durée d'avant et du temps déclaré, à une minute près : une série en moins (3 vers 2) aux gros mouvements de jambes dont les reps viennent de changer, en partant de la fin. Jamais sous deux tiers des séries de jambes ; jamais un exercice suivi de séries plus légères. S'écrit au journal (`moins`), se rend avec la muscu. Vaut aussi pour les deux séances construites.
   Mesuré avec le vrai `app.js`, 185 programmes : 60 séances trop longues avant, 3 après (30 secondes de trop au plus), 66 séries retirées, 75 % des séries de jambes gardées au pire, tout se rend. Sans ce mot : réglages identiques.
3. **Judo, JJB, lutte, grappling : « tout le corps ».** La zone dite par la personne passe devant. Pour « tout », la page ne conseille plus de zone : les séances de jambes attendent, et sans jour fixe, « un jour sans ce sport ».
4. **CrossFit, reconnu par son nom (`dejaLourd`) : aucune séance réglée**, ni dans ses séances ni dans un programme neuf ; elles sont seulement placées, et la page dit pourquoi. Des séances déjà réglées se proposent d'être rendues. La zone « tout » (boxe, aviron) ne change pas.
5. **Volley, escrime : une jambe à la fois.** Quand un renfort manque, la page dit aussi qu'on peut l'ajouter soi-même.

Statut : 1 coachs (veille), convention (lendemain) ; 2 convention ; 3 coachs ; 4 un seul formateur, déduit ; 5 une source chacun, convention. Preuve mince sur 4 et 5.
Tests : `tests/unit/v2-autre-sport.test.js`, `tests/unit/v2-autre-sport-ecran.test.js`.
