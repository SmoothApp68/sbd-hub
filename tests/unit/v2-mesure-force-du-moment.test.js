/** @jest-environment node */
//
// LA MESURE PART DE LA FORME DU MOMENT (26/12/2026, delta 2026-12-26-mesure-force-du-moment.md) — `Moteur.forceDuMoment` remplace le meilleur calcul
// de toute la vie pour la montée, les essais, la série de mesure et le pari. Personnes inventées.

process.env.TZ = 'Europe/Paris';
global.self = global;
const Modele = require('../../v2/js/modele.js');
require('../../v2/js/semaine.js');
require('../../v2/js/periode.js');
require('../../v2/js/bilan.js');
require('../../v2/js/palier.js');
require('../../v2/js/profil.js');
const M = require('../../v2/js/moteur.js');
require('../../v2/js/seance.js');
require('../../v2/js/plan.js');
require('../../v2/js/generateur.js');
const Faits = require('../../v2/js/faits.js');

const SLUG = Modele.BARRES[2];
const EXO = { slug: SLUG, nom: 'Soulevé de terre', equipement: 'barre', mesure: 'charge_reps', pas: 2.5, muscles_primaires: ['dos'], muscles_secondaires: [], muscles_stabilisateurs: [] };
const DEBUT = '2026-11-16';
const jour = (n) => new Date(2026, 10, 16 - n, 18).toISOString();
// [jours avant la semaine, [charge, reps, ressenti, plus]…]
const vie = (...s) => s.map(([n, ...l]) => ({ debut: jour(n), series: l.map(([c, r, q, plus]) => Object.assign({ exercise_slug: SLUG, type_serie: 'travail', charge_kg: c, reps: r, ressenti: q || null }, plus)) }));
const force = (v, exo) => M.forceDuMoment(v, new Date(2026, 10, 16), exo === undefined ? EXO : exo);
const kg = (v) => { const f = force(v); return f && Math.round(f.valeur * 10) / 10; };
const essai1 = (v) => M.testEssai(force(v).valeur, [], { famille: 'souleve', cran: 2.5 }).charge;

describe('la fenêtre : les six semaines qui finissent à la dernière séance de l’exercice', () => {
  test('⚠️ DISCRIMINANT : 180 × 5 il y a trois ans, 130 × 5 maintenant : 151,7 et un premier essai à 140, plus 192,5', () => {
    const v = vie([1100, [180, 5]], [20, [130, 5]], [6, [130, 5]]);
    expect(kg(v)).toBe(151.7);
    expect(essai1(v)).toBe(140);
  });
  test('42 jours avant la dernière séance comptent, 43 non', () => {
    expect(force(vie([48, [150, 5]], [6, [130, 5]]))).toMatchObject({ charge: 150 });
    expect(force(vie([49, [150, 5]], [6, [130, 5]]))).toMatchObject({ charge: 130 });
  });
  test('un retour de pause ne lit que le retour ; la fenêtre suit la dernière séance, pas aujourd’hui', () => {
    expect(force(vie([70, [180, 5]], [10, [120, 5]], [3, [125, 5]]))).toMatchObject({ charge: 125 });
    expect(force(vie([60, [140, 5]]))).toMatchObject({ charge: 140, reps: 5 });
  });
  test('une séance le premier jour de la semaine ou après ne compte pas', () => {
    expect(force(vie([-1, [200, 5]], [5, [130, 5]]))).toMatchObject({ charge: 130 });
    expect(force(vie([-1, [200, 5]]))).toBeNull();
  });
});

describe('une série de 1 ou 2 reps passe devant le calcul, lue à sa réserve', () => {
  test('⚠️ DISCRIMINANT : 165 × 6, puis 172,5 × 1 à fond : 172,5 et un premier essai à 157,5, plus 182,5', () => {
    const v = vie([30, [165, 6]], [2, [172.5, 1, 'reste_0']]);
    expect(kg(v)).toBe(172.5);
    expect(essai1(v)).toBe(157.5);
  });
  test('avec 2 en réserve, le max est au-dessus de la charge ; « 3 ou + » ne dit rien', () => {
    expect(kg(vie([20, [100, 5]], [3, [105, 1, 'reste_2']]))).toBeGreaterThan(110);
    expect(force(vie([20, [100, 5]], [3, [105, 1, 'reste_3_plus']]))).toMatchObject({ reps: 5 });
  });
  test('sans effort noté : la plus lourde de la fenêtre compte, avec 1 en réserve ; une montée plus légère, non', () => {
    const f = force(vie([20, [100, 5]], [3, [105, 1]]));
    expect(f).toMatchObject({ charge: 105, reps: 1 });
    expect(f.valeur).toBeGreaterThan(105);
    expect(f.valeur).toBeLessThan(100 * (1 + 5 / 30));
    expect(force(vie([20, [130, 5]], [3, [120, 1]]))).toMatchObject({ charge: 130, reps: 5 });
  });
  test('elle ne tient plus quand une série du même jour ou d’après fait mieux à cette charge', () => {
    expect(force(vie([20, [100, 1, 'reste_0']], [3, [100, 5]]))).toMatchObject({ reps: 5 });
    expect(force(vie([3, [100, 1, 'reste_0'], [105, 4]]))).toMatchObject({ charge: 105, reps: 4 });
    expect(force(vie([20, [100, 5]], [3, [100, 1, 'reste_0']]))).toMatchObject({ reps: 1 });
  });
  test('deux séries lourdes : la plus récente ; le même jour, la plus haute', () => {
    expect(force(vie([20, [150, 1, 'reste_0']], [3, [140, 1, 'reste_0']]))).toMatchObject({ charge: 140 });
    expect(force(vie([3, [140, 1, 'reste_0'], [145, 1, 'reste_0']]))).toMatchObject({ charge: 145 });
  });
});

describe('une charge ratée borne le max', () => {
  test('100 × 5, puis 112,5 raté : jamais au-dessus de 112,5', () => {
    expect(kg(vie([20, [100, 5]], [3, [112.5, 0]]))).toBe(112.5);
  });
  test('un raté à une charge déjà tenue (fatigue, jour sans) ne borne rien', () => {
    expect(kg(vie([20, [100, 5]], [3, [100, 0]]))).toBe(116.7);
    expect(kg(vie([20, [100, 5]], [3, [60, 0]]))).toBe(116.7);
  });
});

describe('sans rien de récent, pas d’essai', () => {
  test('rien, des séries longues seulement, un échauffement, un élastique, un lest : `null`', () => {
    expect(force([])).toBeNull();
    expect(force(vie([3, [60, 15]]))).toBeNull();
    expect(force(vie([3, [60, 5, null, { type_serie: 'echauffement' }]]))).toBeNull();
    expect(force(vie([3, [60, 5, null, { elastique: 'rouge' }]]))).toBeNull();
    expect(force(vie([3, [20, 5]]), Object.assign({}, EXO, { equipement: 'aucun' }))).toBeNull();
    expect(M.testBarreTestable({ max: null, reprise: 'aucune' })).toEqual({ testable: false, raison: 'sans_max' });
  });
  test('un vieux record et des séries longues récentes : pas d’essai sur le vieux record', () => {
    expect(force(vie([900, [150, 5]], [3, [60, 15]]))).toBeNull();
  });
});

describe('les faits : le nombre et sa série viennent de la même lecture', () => {
  test('la semaine de mesure lit la force du moment, les chauffes gardent leur lecture', () => {
    const v = vie([1100, [180, 5]], [6, [130, 5]]);
    const seances = v.map((x, i) => ({ id: 's' + i, debut: x.debut, fin: null })).reverse();
    const par = {}; v.forEach((x, i) => { par['s' + i] = x.series.map((q, k) => Object.assign({ id: i + '-' + k, session_id: 's' + i, rang: k }, q)); });
    const c = { seances, series: Object.values(par).flat(), exercices: [EXO], seriesDe: (id) => par[id] || [], catalogue: () => ({ [SLUG]: EXO }), journal: [] };
    const f = Faits.creer();
    expect(f.maxDuMomentAvantLeTest(c, [SLUG], DEBUT)).toEqual({ [SLUG]: 151.7 });
    expect(f.seriesDuMaxDuMoment(c, [SLUG], DEBUT)).toEqual({ [SLUG]: { charge: 130, reps: 5, date: '2026-11-10' } });
    expect(f.maxEstimesAvantLeTest(c, [SLUG], DEBUT)).toEqual({ [SLUG]: 210 });
  });
});
