/** @jest-environment node */
//
// 25/12/2026 — APRÈS UNE GROSSE SÉRIE AU LEST, LES SÉRIES PLUS LÉGÈRES SE CALCULENT CORPS COMPRIS (specs/deltas/2026-12-25-les-series-plus-legeres-au-lest.md).
// 80 kg de corps, 40 kg de lest × 3 : 120 kg soulevés. L'app prenait 74 % du max calculé sur le lest SEUL : 32,5 kg, donc 112,5 kg pour 8 reps, là où une barre de 120 kg en donne 100.
process.env.TZ = 'Europe/Paris';
global.self = global;
['modele', 'palier', 'profil', 'periode'].forEach((f) => require('../../v2/js/' + f + '.js'));
const M = require('../../v2/js/moteur.js');
const S = require('../../v2/js/seance.js');
const T = require('../../v2/js/plan.js');

const sp = (t) => String(t || '').replace(/[\u00a0\u202f]/g, ' ');
const CORPS = 80;
const recul = (grosse, reps, marge, vise, corps, extra) => M.reculSurLeMaxDuJour(Object.assign({ grosse, grosseReps: reps, marge, reps: vise, correction: 0, cran: 2.5, corps }, extra || {}));

describe('la charge : la même qu’à la barre, une fois le corps ajouté', () => {
  test.each([[40, 3, 1, 8, 20], [40, 5, 2, 8, 30], [20, 5, 1, 8, 7.5], [60, 3, 1, 6, 42.5]])('⚠️ DISCRIMINANT — %s kg × %s avec %s en réserve, puis × %s : %s kg', (g, reps, marge, vise, attendu) => {
    expect(recul(g, reps, marge, vise, CORPS).charge).toBe(attendu);
    expect(recul(g + CORPS, reps, marge, vise, 0).charge).toBe(attendu + CORPS);
  });
  test('⚠️ le corps pèse déjà plus que la charge voulue : le plus petit lest, jamais 0 kg, et la part dite est la vraie', () => {
    const r = recul(10, 5, 1, 8, CORPS);
    expect([r.charge, r.petitLest, Math.round(r.pctDit)]).toEqual([2.5, true, 77]);
  });
  test('sans pesée, ou hors lest : rien ne bouge', () => {
    [undefined, null, 0].forEach((c) => expect(recul(40, 3, 1, 8, c)).toEqual(M.reculSurLeMaxDuJour({ grosse: 40, grosseReps: 3, marge: 1, reps: 8, correction: 0, cran: 2.5 })));
  });
  test('⚠️ après un recul raté, au plus 7,5 % de moins, corps compris : de 20 kg à 12,5 kg', () => {
    expect(recul(40, 3, 1, 8, CORPS, { maxMesure: 100, chargePrecedente: 20, visePrecedente: 8 }).charge).toBe(12.5);
  });
  test('⚠️ DISCRIMINANT — mêmes reps que la grosse série : 10 % de la charge réelle, 27,5 kg (l’ancien : 35)', () => {
    expect(M.reculDe({ grosse: 40, ecart: 0.1, cran: 2.5, reps: 5, corps: CORPS }).charge).toBe(27.5);
  });
});

const x = (kg, reps, res, type) => ({ charge_kg: kg, reps, ressenti: res || null, rpe: null, type_serie: type || 'travail' });
describe('ce que l’app apprend des séances passées, corps compris', () => {
  const seance = (kg, reps, res) => ({ cible: 8, series: [x(40, 3, 'reste_1'), x(kg, reps, res, 'recul')] });
  test('⚠️ DISCRIMINANT — 20 kg × 8 avec 2 en réserve est ce que la table prévoyait : aucune correction', () => {
    expect(M.correctionDeRecul([seance(20, 8, 'reste_2')], CORPS).valeur).toBe(0);
  });
  test('20 kg × 11 avec 2 en réserve : 2,5 % de plus ; × 6 pour 8 : 2,5 % de moins', () => {
    expect(M.correctionDeRecul([seance(20, 11, 'reste_2')], CORPS).valeur).toBe(0.025);
    expect(M.correctionDeRecul([seance(20, 6, 'reste_0')], CORPS).valeur).toBe(-0.025);
  });
  test('l’écart lu sur la dernière séance : 40 puis 27,5 kg, c’est 10 % et pas 20', () => {
    expect(M.ecartDeRecul({ series: [x(40, 5), x(27.5, 5, null, 'recul')] }, 5, null, { corps: CORPS }).reel).toBeCloseTo(0.105, 3);
  });
  test('⚠️ le repère d’une série longue : la même part qu’à la barre', () => {
    const longue = (corps) => [{ cible: 20, series: [x(40 - corps + 80, 5, 'reste_1'), x(5 - corps + 80, 20, 'reste_2', 'recul')] }];
    expect(M.repereDeSerieLongue(longue(80), 20, 80).part).toBeCloseTo(M.repereDeSerieLongue(longue(0), 20, 0).part, 6);
  });
});

describe('les phrases : un pourcentage de baisse dit toujours que le corps compte', () => {
  const F = { corps: CORPS, reps: 8, max: 138, pct: 74 };
  test('la baisse bornée d’un recul à l’autre, et la charge corrigée', () => {
    expect(sp(M.pourquoiReculMesure(Object.assign({ chargeFaite: 20, repsFaites: 5, marge: 0, charge: 12.5, borne: true }, F)))).toContain('7,5 % d’une série à l’autre, ton poids de corps compris : 12,5 kg.');
    expect(sp(M.pourquoiReculMaxDuJour(Object.assign({ grosse: 40, grosseReps: 4, marge: 2, charge: 20, correction: -0.025, pas: [{ charge: 25, faites: 6, cible: 8, delta: -0.025 }] }, F))))
      .toContain('je te compte 2,5 % de moins, ton poids de corps compris, donc 20 kg.');
  });
  test('hors lest, les mêmes phrases sans le corps', () => {
    expect(sp(M.pourquoiReculMesure(Object.assign({}, F, { corps: 0, chargeFaite: 100, repsFaites: 5, marge: 0, charge: 92.5, borne: true })))).toContain('d’une série à l’autre : 92,5 kg.');
  });
});

describe('le vrai chemin : le plan', () => {
  const plan = (types, palier, corps, extra) => {
    let k = 0;
    const id = () => 's' + (++k);
    let se = S.creer({ id: 'S', userId: 'u', idSerie: id });
    se = S.ajouterExercice(se, 'dips', id, { series: types.length });
    se.exercices[0].series.forEach((s, i) => { s.type_serie = types[i][0]; s.reps_visees = types[i][1]; });
    const consigne = { etat: 'progression', zone: 'lourd', palier, n: 1, ligne: { charge: palier, vise: types[0][1] }, haut: null };
    const e = Object.assign({ seance: { id: 'S', debut: '2026-10-31T10:00:00Z', edition: false, exercices: se.exercices },
      consignes: { dips: { consigne, corps, pas: 2.5, contexte: { cran: palier + 2.5, haut: null } } }, reglage: 'franc', paris: [],
      catalogue: { dips: { equipement: 'aucun', charge: 'ajoutee', mesure: 'charge_reps' } } }, extra || {});
    const p = T.planDeSeance(e);
    expect(T.verifierPlan(p, e).erreurs).toEqual([]);
    expect(T.verifierPhrases(p)).toEqual([]);
    return p.exercices[0];
  };
  test('⚠️ DISCRIMINANT — 40 kg × 4 puis deux séries plus légères × 8 : la charge, la phrase et le « Pourquoi » disent le corps', () => {
    const R = plan([['travail', 4], ['recul', 8], ['recul', 8]], 40, CORPS).reculs;
    expect([R.mode, R.charge, R.max_du_jour]).toEqual(['max_du_jour', 25, 143]);
    expect(sp(R.phrase)).toBe('Série plus légère : 25 kg, 74 % de ton max aujourd’hui, ton poids de corps compris.');
    expect(sp(R.pourquoi)).toBe('Ta grosse série, 40 kg × 4 avec 2 en réserve, dit que ton max aujourd’hui est d’environ 143 kg, ton poids de corps compris. Pour 8 reps avec 2 en réserve, c’est 74 % : 25 kg.');
  });
  test('un petit lest : le « Pourquoi » dit que le corps pèse déjà plus', () => {
    const R = plan([['travail', 4], ['recul', 8]], 7.5, CORPS).reculs;
    expect(R.charge).toBe(2.5);
    expect(sp(R.pourquoi)).toContain('c’est 74 % de ce max, moins que ton poids de corps seul. Le plus petit lest : 2,5 kg.');
  });
  test('mêmes reps : « 10 % sous ta grosse série, ton poids de corps compris »', () => {
    const R = plan([['travail', 5], ['recul', 5]], 40, CORPS).reculs;
    expect(sp(R.phrase)).toContain('sous ta grosse série, ton poids de corps compris.');
    expect(sp(R.pourquoi)).toMatch(/^Tes séries plus légères suivent ta grosse série à 40 kg : [\d,]+ % de moins, ton poids de corps compris, arrondi au cran le plus proche de ton matériel, [\d,]+ kg\./);
    expect(R.charge).toBeLessThan(35);
  });
  test('§9.17 tient : le lest n’a toujours pas de dégressive', () => expect(plan([['travail', 8], ['degressive', 4]], 40, CORPS).degressive).toBeNull());
  test('sans pesée (`corps` nul) : le calcul d’avant, sans parler du corps', () => {
    const R = plan([['travail', 4], ['recul', 8]], 40, null).reculs;
    expect(R.charge).toBe(35);
    expect(sp(R.phrase + R.pourquoi)).not.toContain('poids de corps');
  });
  test('la consigne porte la part du corps, figée avec elle', () => {
    const j = (i) => new Date(Date.UTC(2026, 9, 1 + i * 4, 17)).toISOString();
    const h = [0, 1].map((i) => ({ seance: { id: 'H' + i, debut: j(i) }, series: [0, 1, 2].map((n) => Object.assign(x(40, 5, 'reste_2'), { id: i + '-' + n, session_id: 'H' + i, exercise_slug: 'dips', rang: n + 1, validee_a: j(i) })) }));
    const o = { slug: 'dips', mesure: 'charge_reps', equipement: 'lest', charge: 'ajoutee', reglage: 'franc', intention: 'progresser', edition: false, isolation: false, objectif: 'force', debutant: false };
    expect(M.consigneDExercice(h, {}, j(2), Object.assign({ corps: CORPS }, o)).corps).toBe(CORPS);
    [null, 0].forEach((c) => expect(M.consigneDExercice(h, {}, j(2), Object.assign({ corps: c }, o))).not.toHaveProperty('corps'));
  });
});
