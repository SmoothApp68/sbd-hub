/** @jest-environment node */
//
// 16/12/2026 (décision d'Aurélien) — LE VOLUME DU DÉBUTANT N'EXPLOSE PAS À 6 SÉANCES : réglage « léger », 12 séries par muscle et par semaine au plus
// (convention [K]), 4 séries par exercice au plus à 2-3 séances, 3 à 4-6. Le confirmé ne change pas.
global.self = global;
['modele', 'semaine', 'palier', 'moteur', 'profil', 'routines', 'equilibres', 'generateur', 'construction', 'construction-par-cibles'].forEach((f) => require(`../../v2/js/${f}.js`));
const G = global.THGenerateur, C = global.THConstruction, Mo = global.THMoteur, M = global.THModele, Ci = global.THCibles;
const reel = M.indexerExercices(require('./fixtures/catalogue-reel-extrait.json'));
const structureDe = (rt) => Mo.structureDeRoutine(rt.exercices.map((l) => ({ exercise_slug: l.exercise_slug, groupe_superset: null, repos_cible_s: null, series: Array.from({ length: l.series + (l.reculs || 0) }, () => ({ type: 'travail' })) })), reel);
const construire = (anciennete, jours) => C.construireAvecFaits(reel, { jours, objectif: 'muscle', materiel: 'salle_complete', anciennete, plus65: null, faits: {}, priorites: [], ecartes: [], reglage: null },
  { cible: null, priorites: [], catalogue: reel, refusPaires: [], structureDe, Generateur: G, Moteur: Mo });
const total = (r) => r.routines.reduce((a, rt) => a + rt.exercices.reduce((b, l) => b + l.series, 0), 0);
const lignes = (r) => [].concat.apply([], r.routines.map((rt) => rt.exercices));
const parMuscle = (r) => { const d = {}; lignes(r).forEach((l) => { (reel[l.exercise_slug].muscles_primaires || []).forEach((m) => { d[m] = (d[m] || 0) + l.series; }); }); return d; };

describe('le débutant : un volume qui ne double pas avec les séances', () => {
  test('les cibles du débutant : léger, plafond 12 ; le confirmé garde les siennes', () => {
    const d = Ci.ciblesPour({ objectif: 'muscle', anciennete: 'moins_1_an' }), c = Ci.ciblesPour({ objectif: 'muscle', anciennete: '3_5_ans' });
    expect(d.reglage).toBe('leger');
    Object.keys(d.groupes).forEach((g) => expect(d.groupes[g].plafond).toBe(12));
    expect(c.reglage).toBe('standard');
    expect(c.groupes.pectoraux.plafond).toBe(20);
  });
  [2, 3, 4, 5, 6].forEach((jours) => test(`${jours} séances : aucun muscle au-delà de 12 séries directes`, () => {
    const d = parMuscle(construire('moins_1_an', jours));
    Object.keys(d).forEach((m) => expect(d[m]).toBeLessThanOrEqual(12));
  }));
  [2, 3].forEach((jours) => test(`${jours} séances : jamais plus de 4 séries sur une ligne`, () => {
    lignes(construire('moins_1_an', jours)).forEach((l) => expect(l.series).toBeLessThanOrEqual(4));
  }));
  [4, 5, 6].forEach((jours) => test(`${jours} séances : jamais plus de 3 séries sur une ligne`, () => {
    lignes(construire('moins_1_an', jours)).forEach((l) => expect(l.series).toBeLessThanOrEqual(3));
  }));
  test('des séances de plus en plus courtes : 6 exercices jusqu\'à 3 séances, 5 à 4, 5-4-5-4-5 à 5, 4 à 6', () => {
    const attendu = { 2: [6, 6], 3: [6, 6, 6], 4: [5, 5, 5, 5], 5: [5, 4, 5, 4, 5], 6: [4, 4, 4, 4, 4, 4] };
    // 23/12/2026 : à 4 et 5 séances, le développé d'épaules de 2 séries de Haut A sort (il revient dans Haut B) : la semaine poussait plus qu'elle ne tirait (`equilibrerLaSemaine`) ; les abdominaux prennent la place (`servirLeRepereBas`).
    Object.keys(attendu).forEach((j) => expect(construire('moins_1_an', Number(j)).routines.map((rt) => rt.exercices.length)).toEqual(attendu[j]));
  });
  test('le total de la semaine ne baisse jamais quand les séances montent', () => {
    const t = [2, 3, 4, 5, 6].map((j) => total(construire('moins_1_an', j)));
    for (let i = 1; i < t.length; i++) expect(t[i]).toBeGreaterThanOrEqual(t[i - 1]);
    expect(t[4]).toBeLessThan(2 * t[1]);
  });
  test('6 séances : le total ne dépasse pas le double de 3 séances (il était à 96 contre 67)', () => {
    expect(total(construire('moins_1_an', 6))).toBeLessThan(2 * total(construire('moins_1_an', 3)) * 0.75);
  });
  test('⚠️ DISCRIMINANT — le même profil à 3-5 ans garde son volume (> 85 séries à 6 séances)', () => {
    expect(total(construire('3_5_ans', 6))).toBeGreaterThan(85);
    expect(total(construire('moins_1_an', 6))).toBeLessThan(85);
  });
});
