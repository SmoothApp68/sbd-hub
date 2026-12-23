# « À fond » quand le programme ne peut pas suivre

Complète : QUESTIONNAIRE-COACH-V2.md

But Muscle, « Comment veux-tu travailler tes muscles ? » = « À fond ». Mesuré le 23/12/2026 sur le vrai catalogue : en 3 × 60, 3 × 75, 4 × 45 et 5 × 45 min, le
programme a le même nombre de séries qu'avec « Un bon rythme » ; en 4 × 60 min, 6 de plus, toutes en bas du corps. L'aperçu ne disait rien.

L'aperçu le dit maintenant, quand au moins la moitié des muscles restent sous la plage demandée sans une série de plus : « En 4 × 60 min, « À fond » donne seulement
6 séries de plus par semaine que « Un bon rythme ». Avec une séance de plus, tu en as 18 de plus. » Le nombre et le remède viennent de la même construction, refaite
(`Construction.reglageSansEffet`, `phraseDuReglage`) : 15 min de plus par séance d'abord (jamais à qui a dit « C'est mon maximum »), sinon une séance de plus, sinon
aucun remède. Le programme ne change pas. Une phrase à la fois dans l'aperçu : une priorité sans effet, puis un muscle sous 4 séries, passent avant.

Test : `tests/unit/v2-a-fond-qui-ne-tient-pas.test.js`.
