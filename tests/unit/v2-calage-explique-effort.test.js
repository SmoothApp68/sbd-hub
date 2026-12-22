/** @jest-environment node */
// 18/12/2026 (MOTEUR « Delta du 18/12/2026 — la recherche de charge du débutant ») — la question d'effort s'explique aux 3 premières séries d'un débutant qui cherche sa charge,
// une seule fois par séance ; les mots viennent du moteur, le plan dit si on les montre (`x.calage.explique`).
require('../../v2/js/modele.js');
require('../../v2/js/palier.js');
require('../../v2/js/profil.js');
require('../../v2/js/generateur.js');
require('../../v2/js/periode.js');
require('../../v2/js/moteur.js');
const T = require('../../v2/js/plan.js');
const S = require('../../v2/js/seance.js');

const DEBUT = '2026-10-29T10:00:00+01:00';
const CAT = { rowing: { equipement: 'barre', muscles_primaires: ['dorsaux'] }, squat: { equipement: 'barre', muscles_primaires: ['quadriceps'] } };
const silenceC = { etat: 'silence', raison: 'premiere_fois', fondement: {} };
let n = 0;
const id = () => 'e' + (++n);
const seanceDe = () => {
  let se = S.ajouterExercice(S.creer({ id: 'S', userId: 'u', idSerie: id }), 'rowing', id, { series: 4, reps_visees: 10 });
  return S.ajouterExercice(se, 'squat', id, { series: 4, reps_visees: 10 });
};
const plan = (se, debutant) => T.planDeSeance({ seance: { id: 'S', debut: DEBUT, edition: false, exercices: se.exercices },
  consignes: { rowing: { consigne: silenceC, pas: 5 }, squat: { consigne: silenceC, pas: 5 } }, catalogue: CAT, paris: [], suites: {}, debutant, habituelles: se.habituelles }).exercices;
const faire = (se, i, j, charge, reps, ressenti) => {
  se = S.modifierSerie(se, i, j, { charge_kg: charge, reps });
  if (ressenti) se = S.definirEffort(se, i, j, { ressenti });
  return S.valider(se, i, j, new Date('2026-10-29T10:10:00+01:00'));
};

describe('l’explication de la question d’effort', () => {
  test('DISCRIMINANT — débutant, 1re série validée : la question s’explique ; un non-débutant : jamais', () => {
    const se = faire(seanceDe(), 0, 0, 20, 10);
    const xd = plan(se, true)[0];
    expect(xd.calage.recherche).toBe('large');
    expect(xd.calage.explique).toBe(true);
    expect(xd.calage.libelles.explication).toMatch(/Plus tu en fais au-dessus de la visée, plus je monte/);
    expect(xd.calage.libelles.zero).toMatch(/^0 = /);
    const xn = plan(se, false)[0];
    expect(xn.calage.explique).toBe(false);
  });
  test('au-delà de 3 séries : la question reste, sans explication', () => {
    let se = seanceDe();
    [[20, 'reste_3_plus'], [25, 'reste_3_plus'], [32.5, 'reste_3_plus'], [42.5, null]].forEach(([c, r], j) => { se = faire(se, 0, j, c, 10, r); });
    expect(plan(se, true)[0].calage.explique).toBe(false);
  });
  test('un exercice de la séance a déjà eu sa réponse : l’explication ne se redit pas sur le suivant', () => {
    let se = faire(seanceDe(), 0, 0, 20, 10, 'reste_3_plus');
    se = faire(se, 1, 0, 20, 10);
    expect(plan(se, true)[1].calage.explique).toBe(false);
  });
});
