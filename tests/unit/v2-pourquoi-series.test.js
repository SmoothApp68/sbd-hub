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
require('../../v2/js/routines.js');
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
  // `legeres` : les dernières lignes de la séance sont des séries plus légères ; `legeresRoutine` : celles de la routine, figées à part.
  const legere = (i) => i >= o.lignes - (o.legeres || 0);
  se = Object.assign({}, se, { exercices: se.exercices.map((x) => Object.assign({}, x, { routine_exercise_id: o.deRoutine ? 're-1' : null,
    series: x.series.map((q, i) => (legere(i) ? Object.assign({}, q, { type_serie: 'recul' }) : q)) })) });
  if (o.geste) se = o.geste(se);
  const debut = new Date(J(9, 22)).toISOString();
  const calc = M.consigneDExercice(histoire, undefined, debut, OPT);
  const e = { seance: { id: 'S1', debut, edition: false, exercices: se.exercices },
    consignes: { squat_barre: Object.assign({}, calc, { repli: null }) }, reglage: 'normal', paris: [], suites: {}, phase: 'maintien', catalogue: null,
    escalier: { cartes: [], compteurs: [], noms: { squat_barre: 'Squat (Barre)' }, seriesRoutine: { squat_barre: o.routine },
      reculsRoutine: { squat_barre: o.legeresRoutine || 0 }, marches: [] },
    raccourci: o.raccourci || null, programme: { blocs: [], lignes: [] } };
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

// 24/12/2026 — une grosse série puis trois plus légères se lisaient « Ta routine compte 1 série » : la personne en voyait quatre.
describe('la ligne « Séries » et les séries plus légères', () => {
  const dit = (o) => { const r = seance(o); expect(T.verifierPlan(r.p, r.e).erreurs).toEqual([]); return r.x.pourquoi.series; };
  test('une grosse série, puis trois plus légères : quatre, et la part plus légère est dite', () => {
    expect(dit({ lignes: 4, legeres: 3, routine: 1, legeresRoutine: 3, deRoutine: true })).toBe('Ta routine compte 4 séries pour cet exercice, dont 3 plus légères.');
  });
  test('une seule plus légère : « dont une »', () => {
    expect(dit({ lignes: 3, legeres: 1, routine: 2, legeresRoutine: 1, deRoutine: true })).toBe('Ta routine compte 3 séries pour cet exercice, dont une plus légère.');
  });
  test('une série plus légère retirée dans la séance est dite', () => {
    expect(dit({ lignes: 3, legeres: 2, routine: 1, legeresRoutine: 3, deRoutine: true }))
      .toBe('Ta routine compte 4 séries pour cet exercice, dont 3 plus légères\u00a0; tu en as retiré une dans la séance.');
  });
  test('des séries passées en plus légères dans la séance : aucune n\'est dite retirée', () => {
    expect(dit({ lignes: 4, legeres: 3, routine: 4, deRoutine: true })).toBe('Ta routine compte 4 séries pour cet exercice.');
  });
  test('revenue à des séries égales dans la séance : le même nombre, sans « plus légères »', () => {
    expect(dit({ lignes: 4, legeres: 0, routine: 1, legeresRoutine: 3, deRoutine: true })).toBe('Ta routine compte 4 séries pour cet exercice.');
  });
  test('une tentative manquée, notée 0 rep, est une série de la séance : personne ne l\'a retirée', () => {
    const manquer = (se) => S.valider(S.modifierSerie(S.marquerManquee(S.modifierSerie(se, 0, 2, { charge_kg: 110 }), 0, 2), 0, 2, { reps: 0 }), 0, 2, new Date(J(9, 22)));
    expect(seance({ lignes: 3, routine: 3, deRoutine: true, geste: manquer }).x.pourquoi.series).toBe('Ta routine compte 3 séries pour cet exercice.');
  });
  test('hors routine : celles de la séance', () => {
    expect(dit({ lignes: 4, legeres: 3, routine: 1, legeresRoutine: 3, deRoutine: false }))
      .toBe('Cet exercice n\u2019est pas dans ta routine\u00a0: ta séance compte 4 séries de travail, dont 3 plus légères.');
  });
});

describe('la ligne « Séries » dit ce qui a retiré les séries', () => {
  const coupe = (tr, rec) => ({ cible: 40, retires: [], complet: [{ slug: 'curl', tr: 3 }, { slug: 'squat_barre', tr: 1, rec: 3 }], raccourcie: [{ slug: 'curl', tr: 1 }, { slug: 'squat_barre', tr, rec }] });
  const o = { routine: 1, legeresRoutine: 3, deRoutine: true };
  const DIT = 'Ta routine compte 4 séries pour cet exercice, dont 3 plus légères';
  test('« J\'ai peu de temps » : pas « tu en as retiré »', () => {
    expect(seance(Object.assign({ lignes: 2, legeres: 1, raccourci: coupe(1, 1) }, o)).x.pourquoi.series).toBe(DIT + '\u00a0; tu as peu de temps\u00a0: cette séance en garde 2.');
  });
  test('peu de temps, puis une série de moins à la main : c\'est la personne', () => {
    expect(seance(Object.assign({ lignes: 1, legeres: 0, raccourci: coupe(1, 1) }, o)).x.pourquoi.series).toBe(DIT + '\u00a0; tu en as retiré 3 dans la séance.');
  });
  test('peu de temps a pris toutes les plus légères : la routine les a toujours', () => {
    expect(seance(Object.assign({ lignes: 1, legeres: 0, raccourci: coupe(1, 0) }, o)).x.pourquoi.series).toBe(DIT + '\u00a0; tu as peu de temps\u00a0: cette séance en garde 1.');
  });
  // La coupe en pleine séance (« Temps restant ») : elle ne laisse aucune structure au départ, seulement ce que l'exercice garde.
  const enSeance = (tr, rec) => (se) => { const reste = S.resteAFaire(se);
    return S.appliquerLeRaccourci(se, reste, M.appliquerRaccourci(reste, { exercices: [{ ch: 0, tr, deg: 0, rec }], journal: [] })); };
  test('la coupe en pleine séance se dit pareil', () => {
    expect(seance(Object.assign({ lignes: 4, legeres: 3, geste: enSeance(1, 1) }, o)).x.pourquoi.series).toBe(DIT + '\u00a0; tu as peu de temps\u00a0: cette séance en garde 2.');
  });
  test('coupée au départ puis en pleine séance : le dernier compte', () => {
    expect(seance(Object.assign({ lignes: 3, legeres: 2, raccourci: coupe(1, 2), geste: enSeance(1, 0) }, o)).x.pourquoi.series).toBe(DIT + '\u00a0; tu as peu de temps\u00a0: cette séance en garde 1.');
  });
  test('peu de temps, mais cet exercice garde tout : une série retirée l\'a été à la main', () => {
    expect(seance(Object.assign({ lignes: 3, legeres: 2, raccourci: coupe(1, 3) }, o)).x.pourquoi.series).toBe(DIT + '\u00a0; tu en as retiré une dans la séance.');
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
  test('la série de moins acceptée sur cet exercice', () => {
    expect(M.pourquoiSeries({ deRoutine: true, routine: 3, seance: 2, allege: true }))
      .toBe('Ta routine compte 3 séries pour cet exercice\u00a0; la série de moins que tu as acceptée en laisse 2.');
  });
  test('plusieurs ajoutées, aucune donnée : rien de deviné', () => {
    expect(M.pourquoiSeries(Object.assign({}, base, { seance: 5 }))).toBe('Ta routine compte 2 séries pour cet exercice\u00a0; tu en as ajouté 3 dans la séance.');
    expect(M.pourquoiSeries({ deRoutine: true, routine: null, seance: 3 })).toBeNull();
    expect(M.pourquoiSeries({ deRoutine: true, routine: 3, seance: 0 })).toBeNull();
  });
});
