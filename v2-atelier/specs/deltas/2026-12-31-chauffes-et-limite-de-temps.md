# Les chauffes et la limite de temps

Complète : MOTEUR-PROGRESSION-V2.md. Remplace la table « C'est mon maximum » du 18/12/2026 (Q40) et complète `2026-12-30-la-limite-de-temps-tient.md`.

**Décision d'Aurélien, 31/12/2026** : l'échauffement général et les étirements ne comptent pas dans la limite, les séries de chauffe comptent ; moins de chauffes en hypertrophie, mais on les garde en force.

## 1. Le défaut

Un programme construit pour tenir en 30, 45 ou 60 min tenait le jour de sa création, puis débordait dès que les charges étaient trouvées. La création comptait la montée la plus courte, la séance posait la montée entière.
« Moins de temps » et « Ça varie » construisaient avec la limite, mais posaient les chauffes d'un jour sans limite.

## 2. La règle

Programme du coach, limite déclarée (`Moteur.aUneLimiteDeTemps`). Les reps décident, jamais le nom du but.

| Reps visées | Premier exercice du muscle | Ensuite |
|---|---|---|
| 5 et moins | la montée d'un jour ordinaire | la même qu'un jour ordinaire |
| 6 à 8 | la moitié, arrondie au-dessus, dès trois chauffes ; la dernière ne bouge pas | « peu de temps » |
| 9 et plus, à la barre | une seule, la dernière de la montée (75 %) | aucune |
| 9 et plus, hors barre | une seule (règle de tous) | aucune |

Exemples : 150 kg × 4 : 20, 70, 110, 135. 150 kg × 6 : 90, 125 (au lieu de 20, 70, 100, 125). 150 kg × 10 : 110 (avant : 70, la plus légère de la montée).
Quand deux chauffes en remplacent plus, la première est à 25 points de la dernière, pour que le saut reste raisonnable.

Le seuil entre 5 et 6 reps est une convention : c'est celui où la dernière chauffe change déjà (`CHAUFFE_LOURDE_REPS`). Aucune étude trouvée ne le compare à un autre. Garder la dernière chauffe est l'avis de coachs lus.

## 3. Le compte à la création

Sans charge connue, `Moteur.chauffesSansCharge` compte la montée qui sera posée, à une charge de repère : 100 kg, et 130 kg pour une barre posée au sol. Avec une charge connue, la vraie.

## 4. Ce qui part d'abord

`Construction.resserrerLaSemaine`, dans cet ordre :

| Rang | Ce qui part |
|---|---|
| 0 | une série d'un exercice qui n'est pas une grande barre, une isolation, ou un mouvement de base dont un autre de la séance travaille les mêmes muscles |
| 1 | une série plus légère d'une grande barre |
| 2 | une série lourde du squat, du couché ou du soulevé, ou un mouvement de base entier |
| 3 | ce qui ferait passer les pectoraux, le dos, les quadriceps ou les ischios sous 4 séries par semaine |
| 4 | la troisième série lourde d'une barre qui revient un autre jour (deux jours courts plutôt qu'un jour en moins), ou le dernier exercice d'une priorité |
| 5 | un jour de barre que le but demande |

Si un grand muscle reste sous 4 séries après la coupe, un petit exercice de la même séance lui laisse sa place (Force et muscle, 2 séances de 45 min : le développé militaire part, le tirage passe de 2 à 4 séries).
Quand il reste des minutes, un grand muscle sous 4 séries passe devant (4 séries au plus par exercice), puis un mouvement de base parti en entier, une série lourde, une autre série, et en dernier un petit exercice.

**Avec une priorité**, deux passages : le premier la protège et s'arrête plutôt que de retirer un jour de barre ; le second lui prend une série, et rend ce que le premier avait retiré en trop. Une priorité ou un gros groupe qui a tout perdu reprend la place la moins utile de la semaine, une ou deux places, et les autres exercices de la séance cèdent une série si besoin : la séance ne s'allonge jamais pour le recevoir. Cette remise ne se fait qu'une fois, après le second passage. Les tractions se comptent comme les autres priorités (`THCibles.travaille` lit `Generateur.exemptsDesPriorites`) : avant, aucune coupe ne voyait leurs séries.

## 5. Corrigé au passage

Une ligne de chauffe posée dans une séance à la barre à 9 reps et plus restait sans charge : la proposition annonçait une chauffe, la ligne prenait la barre vide, puis rien.

## 6. La phrase à l'écran

Sous chaque choix de la durée (inscription, « Refaire mon programme », « Moins en ce moment », Profil) : « 30 min de musculation, séries de chauffe comprises. L’échauffement et les étirements s’ajoutent. » Rien de choisi encore : « Le temps de musculation, … ». Validée par Aurélien le 31/12/2026. Une seule source : `Profil.phraseDeLaDuree`.

## 7. Limites connues

- Force et muscle à 2 séances de 30 min : le couché et le soulevé lourds dans la même séance font 36 à 39 min, chacun n'ayant qu'un jour. En Force, 35 min au plus. Rien d'autre à retirer.
- 2 séances de 30 min et deux priorités, dont les abdos ou le développé militaire : l'une des deux peut partir (une minute de trop avec deux séries partout). L'aperçu le dit.
- Force et muscle à 30 min, 2 ou 4 séances : le dos, déjà à 3 séries par semaine, passe à 2.
- Force à 2 séances de 30 min : les quadriceps passent de 4,5 à 3,5 séries par semaine, les pectoraux de 3 à 2.
- Force, débutant, 2 séances de 30 min, tractions en priorité : aucune place à côté des trois barres. Elles partent, et l'aperçu le dit.
- Force, 3 séances de 30 min, 3 ans et plus, une priorité mollets ou abdos : un des quatre jours de squat et de couché lui laisse sa place, sinon elle disparaîtrait de la semaine.
- En Force à 30 min, plusieurs séances font 31 min.
- Une personne qui soulève beaucoup plus que les repères, sans charge connue à la création, déborde de 1 à 3 min.

Tests : `tests/unit/v2-chauffes-et-limite-de-temps.test.js`, `tests/unit/v2-limite-de-temps-tenue.test.js`, `tests/unit/v2-duree-phrase.test.js`. Mutations : `tests/banc/mutations-chauffes-et-limite-de-temps.json`.
