/** @jest-environment node */
// 23/12/2026 (MOTEUR « Delta du 23/12/2026 — la charge trouvée ») — LA QUESTION D'EFFORT RESTE POSÉE APRÈS LA DERNIÈRE LIGNE du calage : c'est cette réponse qui dit si la charge est la bonne,
// et la séance suivante la lit. Aucune série n'est proposée en plus.
require('../../v2/js/modele.js');
require('../../v2/js/palier.js');
require('../../v2/js/profil.js');
require('../../v2/js/generateur.js');
require('../../v2/js/moteur.js');
const T = require('../../v2/js/plan.js');
const S = require('../../v2/js/seance.js');

const DEBUT = '2026-10-29T10:00:00+01:00';
const CAT = { rowing: { equipement: 'barre', muscles_primaires: ['dorsaux'] } };
const silenceC = { etat: 'silence', raison: 'premiere_fois', fondement: {} };
let n = 0;
const id = () => 'z' + (++n);
const seanceDe = () => S.ajouterExercice(S.creer({ id: 'S', userId: 'u', idSerie: id }), 'rowing', id, { series: 3, reps_visees: 8 });
const planDe = (se) => T.planDeSeance({ seance: { id: 'S', debut: DEBUT, edition: false, exercices: se.exercices }, consignes: { rowing: { consigne: silenceC, pas: 5 } },
  catalogue: CAT, paris: [], suites: {}, debutant: true, habituelles: se.habituelles }).exercices[0];
const valider = (se, j, charge, reps, ressenti) => {
  se = S.modifierSerie(se, 0, j, { charge_kg: charge, reps });
  if (ressenti) se = S.definirEffort(se, 0, j, { ressenti });
  return S.valider(se, 0, j, new Date('2026-10-29T10:10:00+01:00'));
};

describe('la question d’effort après la dernière ligne du calage', () => {
  test('⚠️ DISCRIMINANT — toutes les lignes validées, la dernière sans réponse : la question reste posée sur elle, aucune série n’est proposée', () => {
    let se = S.poserHabituelle(seanceDe(), 'rowing', 40);
    se = valider(se, 0, 40, 8, 'reste_3_5');
    se = valider(se, 1, 50, 8, 'reste_1');
    se = valider(se, 2, 55, 8);
    const x = planDe(se);
    expect(x.calage.suivante).toBeNull();
    expect(x.calage.question).toBe(2);
  });
  test('témoin — la dernière série a sa réponse : plus de question', () => {
    let se = S.poserHabituelle(seanceDe(), 'rowing', 40);
    se = valider(se, 0, 40, 8, 'reste_3_5');
    se = valider(se, 1, 50, 8, 'reste_1');
    se = valider(se, 2, 55, 8, 'reste_1');
    const x = planDe(se);
    expect(x.calage.suivante).toBeNull();
    expect(x.calage.question).toBeNull();
  });
});
