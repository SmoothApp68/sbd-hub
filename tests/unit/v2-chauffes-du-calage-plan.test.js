/** @jest-environment node */
// 15/12/2026 — la FIN du calage dans le plan : `x.calage.chauffesProposees` (la famille `calage` de la file), le refus (`chauffes_calage_refus`) et le retypage la font disparaître.
process.env.TZ = 'Europe/Paris';
global.self = global;
require('../../v2/js/modele.js');
require('../../v2/js/palier.js');
require('../../v2/js/profil.js');
require('../../v2/js/periode.js');
require('../../v2/js/generateur.js');
require('../../v2/js/moteur.js');
const T = require('../../v2/js/plan.js');
const S = require('../../v2/js/seance.js');

const DEBUT = '2026-10-29T10:00:00+01:00';
const CAT = { rowing: { equipement: 'barre', muscles_primaires: ['dorsaux'] } };
const silenceC = { etat: 'silence', raison: 'premiere_fois', fondement: {} };
let n = 0;
const id = () => 'q' + (++n);
const seanceDe = (series, visees) => S.poserHabituelle(S.ajouterExercice(S.creer({ id: 'S', userId: 'u', idSerie: id }), 'rowing', id, visees === null ? { series } : { series, reps_visees: 10 }), 'rowing', 40);
const planDe = (se) => T.planDeSeance({ seance: { id: 'S', debut: DEBUT, edition: false, exercices: se.exercices, gestes: se.gestes },
  consignes: { rowing: { consigne: silenceC, pas: 5 } }, catalogue: CAT, paris: [], suites: {}, debutant: false, habituelles: se.habituelles }).exercices[0];
const valider = (se, j, charge, reps) => S.valider(S.modifierSerie(se, 0, j, { charge_kg: charge, reps }), 0, j, new Date('2026-10-29T10:10:00+01:00'));
const fait = (liste, visees) => liste.reduce((se, [c, r], j) => valider(se, j, c, r), seanceDe(liste.length, visees));

describe('les chauffes du calage dans le plan', () => {
  test('DISCRIMINANT — 40, 50, 60 × 10, 70 × 8, 75 × 6 : les séries 1 et 2 sont proposées, la carte est celle du calage', () => {
    const x = planDe(fait([[40, 10], [50, 10], [60, 10], [70, 8], [75, 6]]));
    expect(x.calage.chauffesProposees.indices).toEqual([0, 1]);
    expect(x.calage.chauffesProposees.charge).toBe(70);
    expect(x.file.carte).toBe('calage');
  });
  test('DISCRIMINANT — une ligne SANS reps visées (exercice ajouté en séance) : la cible est celle du calage (10), la proposition vient quand même', () => {
    const x = planDe(fait([[20, 10], [22, 10], [26, 7]], null));
    expect(x.calage.chauffesProposees.indices).toEqual([0, 1]);
  });
  test('en cours de calage (une ligne reste à faire) : rien n\'est proposé', () => {
    let se = seanceDe(5);
    [[40, 10], [50, 10], [60, 10], [70, 8]].forEach(([c, r], j) => { se = valider(se, j, c, r); });
    const x = planDe(se);
    expect(x.calage.chauffesProposees).toBeUndefined();
  });
  test('cible tenue partout : rien', () => {
    expect(planDe(fait([[40, 10], [50, 10], [60, 10], [70, 10]])).calage.chauffesProposees).toBeUndefined();
  });
  test('« Non, tout du travail » : la proposition ne revient pas', () => {
    let se = fait([[40, 10], [50, 10], [60, 10], [70, 8], [75, 6]]);
    se = S.noterGeste(se, { geste: 'chauffes_calage_refus', slug: 'rowing' });
    expect(planDe(se).calage.chauffesProposees).toBeUndefined();
  });
  test('« Oui » : les séries retypées en chauffe ne sont plus proposées', () => {
    let se = fait([[40, 10], [50, 10], [60, 10], [70, 8], [75, 6]]);
    se = S.changerType(S.changerType(se, 0, 0, 'echauffement'), 0, 1, 'echauffement');
    expect(planDe(se).calage.chauffesProposees).toBeUndefined();
  });

  test('DISCRIMINANT — après « Oui » : la ligne « rangées en chauffe » (famille calage) ; « Annuler » (retypage + refus) la fait disparaître sans nouvelle proposition', () => {
    let se = fait([[40, 10], [50, 10], [60, 10], [70, 8], [75, 6]]);
    [0, 1].forEach((j) => { se = S.changerType(se, 0, j, 'echauffement'); });
    se = S.noterGeste(se, { geste: 'chauffes_calage_rangees', slug: 'rowing', indices: [0, 1] });
    let x = planDe(se);
    expect(x.calage.chauffesRangees.indices).toEqual([0, 1]);
    expect(x.calage.chauffesProposees).toBeUndefined();
    expect(x.file.carte).toBe('calage');
    // « La série 2 était du travail » : seule la 1 reste rangée.
    let se2 = S.noterGeste(S.changerType(se, 0, 1, 'travail'), { geste: 'chauffes_calage_refus', slug: 'rowing' });
    x = planDe(se2);
    expect(x.calage.chauffesRangees.indices).toEqual([0]);
    expect(x.calage.chauffesProposees).toBeUndefined();
    // « Annuler » : tout redevient du travail, rien n'est reproposé.
    let se3 = S.noterGeste(S.changerType(se2, 0, 0, 'travail'), { geste: 'chauffes_calage_refus', slug: 'rowing' });
    x = planDe(se3);
    expect(x.calage.chauffesRangees).toBeUndefined();
    expect(x.calage.chauffesProposees).toBeUndefined();
  });

  test('DISCRIMINANT — des chauffes déjà posées en tête : les rangs dits sont ceux du TRAVAIL (1 et 2), pas les positions de ligne (3 et 4)', () => {
    let se = fait([[20, 5], [25, 5], [27.5, 10], [30, 10], [45, 6]]);
    [0, 1].forEach((j) => { se = S.changerType(se, 0, j, 'echauffement'); });
    let x = planDe(se);
    expect(x.calage.chauffesProposees.indices).toEqual([2, 3]);
    expect(x.calage.chauffesProposees.rangs).toEqual([1, 2]);
    [2, 3].forEach((j) => { se = S.changerType(se, 0, j, 'echauffement'); });
    se = S.noterGeste(se, { geste: 'chauffes_calage_rangees', slug: 'rowing', indices: [2, 3] });
    x = planDe(se);
    expect(x.calage.chauffesRangees.rangs).toEqual([1, 2]);
  });
});
