/** @jest-environment node */
//
// 19/12/2026 — « POURQUOI » DIT D'OÙ VIENT LE NOMBRE DE SÉRIES (décision d'Aurélien, MOTEUR « Delta du 19/12/2026 — d'où vient le
// nombre de séries »). Le nombre vient de la routine, jamais du coach : la ligne `pourquoi.series` le dit, hors routine aussi, et dit
// ce qui l'écarte (séries ajoutées, retirées, série de plus, série de moins, semaine allégée). Un fait, rédigé sous capture (I26).

process.env.TZ = 'Europe/Paris';
require('../../v2/js/modele.js');
require('../../v2/js/profil.js');
require('../../v2/js/palier.js');
require('../../v2/js/periode.js');
const M = require('../../v2/js/moteur.js');
const S = require('../../v2/js/seance.js');
const T = require('../../v2/js/plan.js');

let nn = 0;
const brute = (kg, reps) => ({ id: 'r' + (++nn), rang: nn, charge_kg: kg, reps, rpe: null, ressenti: null, type_serie: 'travail', exercise_slug: 'squat_barre' });
const OPT = { mesure: 'charge_reps', equipement: 'barre', intention: 'progresser', reglage: 'normal', edition: false };
const J = (m, d) => Date.UTC(2026, m, d, 17);
const histoire = [0, 1, 2, 3, 4, 5].map((w) => ({ seance: { id: 'H' + w, debut: new Date(J(8, 7 + w * 7)).toISOString() },
  series: [0, 1, 2, 3].map(() => brute(110 + 2.5 * w, 7)) }));

// Une séance à `lignes` séries de travail ; la routine en compte `routine` ; `deRoutine` : la ligne vient de la routine.
function seance(o) {
  let n = 0;
  const id = () => 's' + (++n);
  let se = S.creer({ id: 'S1', userId: 'u', idSerie: id });
  se = S.ajouterExercice(se, 'squat_barre', id, { series: o.lignes });
  se = Object.assign({}, se, { exercices: se.exercices.map((x) => Object.assign({}, x, { routine_exercise_id: o.deRoutine ? 're-1' : null })) });
  // 24/12/2026 : `legeres` séries plus légères, posées après la grosse série.
  if (o.legeres) se.exercices[0].series.forEach((x, i) => { if (i >= o.lignes - o.legeres) x.type_serie = 'recul'; });
  const debut = new Date(J(9, 22)).toISOString();
  const calc = M.consigneDExercice(histoire, undefined, debut, OPT);
  const e = { seance: { id: 'S1', debut, edition: false, exercices: se.exercices },
    consignes: { squat_barre: Object.assign({}, calc, { repli: null }) }, reglage: 'normal', paris: [], suites: {}, phase: 'maintien', catalogue: null,
    escalier: { cartes: [], compteurs: [], noms: { squat_barre: 'Squat (Barre)' }, seriesRoutine: { squat_barre: o.routine }, reculsRoutine: { squat_barre: o.reculsRoutine || 0 }, marches: [] },
    programme: { blocs: [], lignes: [] } };
  const p = T.planDeSeance(e);
  return { e, p, x: p.exercices[0] };
}

describe('la ligne « Séries » du « Pourquoi »', () => {
  test('la séance suit la routine : « Ta routine compte 4 séries pour cet exercice. »', () => {
    const { e, p, x } = seance({ lignes: 4, routine: 4, deRoutine: true });
    expect(x.pourquoi.series).toBe('Ta routine compte 4 séries pour cet exercice.');
    expect(x.phrases.some((f) => f.ou === 'pourquoi.series')).toBe(true);
    expect(T.verifierPlan(p, e).erreurs).toEqual([]);
  });
  test('une série ajoutée à la main est dite', () => {
    const { x } = seance({ lignes: 5, routine: 4, deRoutine: true });
    expect(x.pourquoi.series).toBe('Ta routine compte 4 séries pour cet exercice\u00a0; tu en as ajouté une dans la séance.');
  });
  test('une série retirée est dite', () => {
    const { x } = seance({ lignes: 3, routine: 4, deRoutine: true });
    expect(x.pourquoi.series).toBe('Ta routine compte 4 séries pour cet exercice\u00a0; tu en as retiré une dans la séance.');
  });
  test('hors routine : l\'exercice n\'est pas dans la routine', () => {
    const { e, p, x } = seance({ lignes: 3, routine: 3, deRoutine: false });
    expect(x.pourquoi.series).toBe('Cet exercice n\u2019est pas dans ta routine\u00a0: ta séance compte 3 séries de travail.');
    expect(T.verifierPlan(p, e).erreurs).toEqual([]);
  });
});

describe('les séries plus légères comptent dans le nombre dit (24/12/2026)', () => {
  const dit = (o) => { const { e, p, x } = seance(o); expect(T.verifierPlan(p, e).erreurs).toEqual([]); return x.pourquoi.series; };
  test('une grosse série et trois plus légères : « 4 séries, dont 3 plus légères », jamais « 1 série »', () => {
    expect(dit({ lignes: 4, legeres: 3, routine: 1, reculsRoutine: 3, deRoutine: true }))
      .toBe('Ta routine compte 4 séries pour cet exercice, dont 3 plus légères.');
  });
  test('une série plus légère retirée est dite', () => {
    expect(dit({ lignes: 3, legeres: 2, routine: 1, reculsRoutine: 3, deRoutine: true }))
      .toBe('Ta routine compte 4 séries pour cet exercice, dont 3 plus légères\u00a0; tu en as retiré une dans la séance.');
  });
  test('revenue à des séries égales dans la séance : le même nombre, sans « plus légères »', () => {
    expect(dit({ lignes: 4, legeres: 0, routine: 1, reculsRoutine: 3, deRoutine: true })).toBe('Ta routine compte 4 séries pour cet exercice.');
  });
  test('hors routine : le compte de la séance', () => {
    expect(dit({ lignes: 2, legeres: 1, routine: 0, deRoutine: false }))
      .toBe('Cet exercice n\u2019est pas dans ta routine\u00a0: ta séance compte 2 séries, dont une plus légère.');
  });
});

describe('la ligne « Superset » du « Pourquoi » (23/12/2026)', () => {
  const avecGroupe = (g) => {
    const r = seance({ lignes: 4, routine: 4, deRoutine: true });
    const autre = Object.assign({}, r.e.seance.exercices[0], { exercise_slug: 'leg_curl', groupe_superset: g, series: [] });
    const e = Object.assign({}, r.e, { seance: Object.assign({}, r.e.seance, {
      exercices: [Object.assign({}, r.e.seance.exercices[0], { groupe_superset: 1 }), autre] }) });
    e.escalier = Object.assign({}, e.escalier, { noms: { squat_barre: 'Squat (Barre)', leg_curl: 'Leg Curl' } });
    return { e, p: T.planDeSeance(e) };
  };
  test('dans un groupe : l\'autre exercice est nommé, la source est citée, le plan reste vérifié', () => {
    const { e, p } = avecGroupe(1), x = p.exercices[0];
    expect(x.pourquoi.superset).toContain('avec Leg Curl');
    expect(x.pourquoi.sources.some((s) => /Zhang/.test(s.texte || s))).toBe(true);
    expect(T.verifierPlan(p, e).erreurs).toEqual([]);
  });
  test('un groupe à un seul exercice : rien', () => {
    expect(avecGroupe(2).p.exercices[0].pourquoi.superset).toBeUndefined();
  });
});

describe('Moteur.pourquoiSeries : les causes de l\'écart', () => {
  const base = { deRoutine: true, routine: 2, seance: 3 };
  test('la série de plus acceptée', () => {
    expect(M.pourquoiSeries(Object.assign({}, base, { plus: true }))).toBe('Ta routine compte 2 séries pour cet exercice\u00a0; la série de plus que tu as acceptée en fait 3.');
  });
  test('la série de moins en sèche', () => {
    expect(M.pourquoiSeries({ deRoutine: true, routine: 4, seance: 3, moins: true }))
      .toBe('Ta routine compte 4 séries pour cet exercice\u00a0; tu as choisi une série de moins jusqu\u2019à la fin de ta sèche\u00a0: 3.');
  });
  test('la semaine allégée', () => {
    expect(M.pourquoiSeries({ deRoutine: true, routine: 5, seance: 3, allegee: true })).toBe('Ta routine compte 5 séries pour cet exercice\u00a0; la semaine allégée en garde 3.');
  });
  test('plusieurs ajoutées, aucune donnée : rien de deviné', () => {
    expect(M.pourquoiSeries(Object.assign({}, base, { seance: 5 }))).toBe('Ta routine compte 2 séries pour cet exercice\u00a0; tu en as ajouté 3 dans la séance.');
    expect(M.pourquoiSeries({ deRoutine: true, routine: null, seance: 3 })).toBeNull();
    expect(M.pourquoiSeries({ deRoutine: true, routine: 3, seance: 0 })).toBeNull();
  });
});
